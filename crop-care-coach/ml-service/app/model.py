"""
Model wrapper for the PlantVillage quantized TFLite classifier.

Safety guarantees:
- NEVER silently falls back to random/mock predictions when the model is missing
  or fails to load.
- Mock mode is opt-in ONLY via ALLOW_MOCK_MODEL=true (never in production).
- Uses an explicit mapping for all 15 PlantVillage classes so healthy classes
  (including Pepper__bell___healthy) are always parsed accurately.
"""

import json
import logging
import os
import re
from pathlib import Path

import numpy as np

logger = logging.getLogger("ccc.model")

APP_DIR = Path(__file__).parent
MODEL_PATH = APP_DIR / "models" if (APP_DIR / "models").exists() else APP_DIR.parent / "models"
MODEL_FILE = MODEL_PATH / "plant_disease.tflite"
LABELS_FILE = APP_DIR / "labels.json"

# Explicit mapping for all 15 PlantVillage classes
LABEL_MAP: dict[str, tuple[str, str]] = {
    "Pepper__bell___Bacterial_spot": ("Bell Pepper", "Bacterial spot"),
    "Pepper__bell___healthy": ("Bell Pepper", "Healthy"),
    "Potato___Early_blight": ("Potato", "Early blight"),
    "Potato___Late_blight": ("Potato", "Late blight"),
    "Potato___healthy": ("Potato", "Healthy"),
    "Tomato_Bacterial_spot": ("Tomato", "Bacterial spot"),
    "Tomato_Early_blight": ("Tomato", "Early blight"),
    "Tomato_Late_blight": ("Tomato", "Late blight"),
    "Tomato_Leaf_Mold": ("Tomato", "Leaf Mold"),
    "Tomato_Septoria_leaf_spot": ("Tomato", "Septoria leaf spot"),
    "Tomato_Spider_mites_Two_spotted_spider_mite": ("Tomato", "Two-spotted spider mite"),
    "Tomato__Target_Spot": ("Tomato", "Target Spot"),
    "Tomato__Tomato_YellowLeaf__Curl_Virus": ("Tomato", "Yellow Leaf Curl Virus"),
    "Tomato__Tomato_mosaic_virus": ("Tomato", "Mosaic virus"),
    "Tomato_healthy": ("Tomato", "Healthy"),
}


def _env_truthy(name: str) -> bool:
    return os.getenv(name, "").strip().lower() in ("1", "true", "yes")


class ModelUnavailableError(RuntimeError):
    """Raised when the trained model is missing/unreadable and mock mode is disabled."""


class DiseaseClassifier:
    def __init__(self, model_file: Path | None = None, labels_file: Path | None = None) -> None:
        self.model_file = model_file or MODEL_FILE
        self.labels_file = labels_file or LABELS_FILE
        self.labels: list[str] = json.loads(self.labels_file.read_text(encoding="utf-8"))
        self.interpreter = None
        self.input_details = None
        self.output_details = None
        self.load_error: str | None = None
        is_prod = os.getenv("ENV", os.getenv("APP_ENV", "")).strip().lower() == "production"
        self.mock_mode: bool = (not is_prod) and _env_truthy("ALLOW_MOCK_MODEL")
        self._load_model()

    def _load_model(self) -> None:
        if not self.model_file.exists():
            self.load_error = f"Model file not found at {self.model_file.name}"
            if self.mock_mode:
                logger.warning(
                    "ALLOW_MOCK_MODEL=true and no model found at %s — mock predictions explicitly enabled.",
                    self.model_file,
                )
            else:
                logger.error(
                    "Model file missing at %s and ALLOW_MOCK_MODEL is not enabled. "
                    "/predict will return 503 until a real model is provided.",
                    self.model_file,
                )
            return

        try:
            try:
                import tflite_runtime.interpreter as tflite  # type: ignore

                self.interpreter = tflite.Interpreter(model_path=str(self.model_file))
            except ImportError:
                import tensorflow as tf

                self.interpreter = tf.lite.Interpreter(model_path=str(self.model_file))

            self.interpreter.allocate_tensors()
            self.input_details = self.interpreter.get_input_details()
            self.output_details = self.interpreter.get_output_details()
            self.mock_mode = False
            self.load_error = None
            logger.info("Loaded model from %s", self.model_file)
        except Exception as exc:
            self.interpreter = None
            self.load_error = f"Failed to load model: {exc}"
            if self.mock_mode:
                logger.warning("ALLOW_MOCK_MODEL=true; falling back to mock mode after error: %s", exc)
            else:
                logger.error("Failed to load model from %s: %s", self.model_file, exc)

    @property
    def is_loaded(self) -> bool:
        return self.interpreter is not None

    @property
    def is_mock_active(self) -> bool:
        return self.interpreter is None and self.mock_mode

    def predict(self, image_array: np.ndarray, top_k: int = 3) -> tuple[list[tuple[str, float]], bool]:
        """Returns ([(label, confidence), ...], is_mock) sorted descending, length top_k."""
        if self.interpreter is None:
            if not self.mock_mode:
                raise ModelUnavailableError(
                    self.load_error or "Trained model is unavailable and mock mode is disabled."
                )
            return self._mock_predict(top_k), True

        in_dtype = self.input_details[0]["dtype"]
        self.interpreter.set_tensor(self.input_details[0]["index"], image_array.astype(in_dtype))
        self.interpreter.invoke()
        output = self.interpreter.get_tensor(self.output_details[0]["index"])[0]

        top_indices = np.argsort(output)[::-1][:top_k]
        return [(self.labels[i], float(output[i])) for i in top_indices], False

    def _mock_predict(self, top_k: int) -> list[tuple[str, float]]:
        """Explicit opt-in placeholder ONLY when ALLOW_MOCK_MODEL=true."""
        rng = np.random.default_rng(seed=42)
        scores = rng.dirichlet(np.ones(len(self.labels)))
        top_indices = np.argsort(scores)[::-1][:top_k]
        return [(self.labels[i], float(scores[i])) for i in top_indices]


# Singleton instance imported by main.py
classifier = DiseaseClassifier()


def parse_label(label: str) -> tuple[str, str]:
    """
    Convert a raw model label into (crop, condition).
    Uses explicit mapping for all 15 PlantVillage classes with a safe fallback
    for unknown/malformed inputs.
    """
    if not isinstance(label, str) or not label.strip():
        return ("Unknown", "Unknown")

    cleaned = label.strip()
    if cleaned in LABEL_MAP:
        return LABEL_MAP[cleaned]

    # Safe fallback for unexpected labels (e.g. future classes)
    if "___" in cleaned:
        crop, condition = cleaned.split("___", 1)
    elif "_" in cleaned:
        crop, condition = cleaned.split("_", 1)
    else:
        return (re.sub(r"\s+", " ", cleaned), "Unknown")

    crop_clean = re.sub(r"[_\s]+", " ", crop).strip() or "Unknown"
    cond_clean = re.sub(r"[_\s]+", " ", condition).strip() or "Unknown"
    if cond_clean.lower() == "healthy":
        cond_clean = "Healthy"
    return (crop_clean, cond_clean)
