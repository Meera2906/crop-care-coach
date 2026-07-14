"""
Model wrapper.

Designed for a quantized TFLite MobileNetV2/EfficientNet-Lite classifier
(small enough to deploy cheaply and, later, run on-device). Falls back to a
deterministic mock predictor when no .tflite file is present yet, so the rest
of the stack (backend, frontend, call flow) can be built and demoed before
training finishes.

Swap in your real model by dropping a .tflite file at MODEL_PATH — no other
code changes needed.
"""

import json
import logging
from pathlib import Path

import numpy as np

logger = logging.getLogger("ccc.model")

APP_DIR = Path(__file__).parent
MODEL_PATH = APP_DIR / "models" if (APP_DIR / "models").exists() else APP_DIR.parent / "models"
MODEL_FILE = MODEL_PATH / "plant_disease.tflite"
LABELS_FILE = APP_DIR / "labels.json"


class DiseaseClassifier:
    def __init__(self) -> None:
        self.labels: list[str] = json.loads(LABELS_FILE.read_text())
        self.interpreter = None
        self.input_details = None
        self.output_details = None
        self._load_model()

    def _load_model(self) -> None:
        if not MODEL_FILE.exists():
            logger.warning(
                "No model file found at %s — serving mock predictions. "
                "Train a model and drop it there to go live.",
                MODEL_FILE,
            )
            return
        try:
            import tflite_runtime.interpreter as tflite  # type: ignore

            self.interpreter = tflite.Interpreter(model_path=str(MODEL_FILE))
        except ImportError:
            # Fallback for local dev boxes without tflite_runtime installed
            import tensorflow as tf

            self.interpreter = tf.lite.Interpreter(model_path=str(MODEL_FILE))

        self.interpreter.allocate_tensors()
        self.input_details = self.interpreter.get_input_details()
        self.output_details = self.interpreter.get_output_details()
        logger.info("Loaded model from %s", MODEL_FILE)

    @property
    def is_loaded(self) -> bool:
        return self.interpreter is not None

    def predict(self, image_array: np.ndarray, top_k: int = 3) -> list[tuple[str, float]]:
        """Returns [(label, confidence), ...] sorted descending, length top_k."""
        if self.interpreter is None:
            return self._mock_predict(top_k)

        self.interpreter.set_tensor(self.input_details[0]["index"], image_array.astype(np.float32))
        self.interpreter.invoke()
        output = self.interpreter.get_tensor(self.output_details[0]["index"])[0]

        top_indices = np.argsort(output)[::-1][:top_k]
        return [(self.labels[i], float(output[i])) for i in top_indices]

    def _mock_predict(self, top_k: int) -> list[tuple[str, float]]:
        """Deterministic-ish placeholder so /predict is testable end-to-end pre-training."""
        rng = np.random.default_rng(seed=42)
        scores = rng.dirichlet(np.ones(len(self.labels)))
        top_indices = np.argsort(scores)[::-1][:top_k]
        return [(self.labels[i], float(scores[i])) for i in top_indices]


# Singleton instance imported by main.py
classifier = DiseaseClassifier()


import re

def parse_label(label: str) -> tuple[str, str]:
    """'Tomato___Late_blight' or 'Tomato_Bacterial_spot' -> ('Tomato', 'Late blight')"""
    parts = re.split(r'_+', label, maxsplit=1)
    if len(parts) == 2:
        crop, condition = parts
    else:
        crop, condition = label, "unknown"
    return crop.replace("_", " "), condition.replace("_", " ")
