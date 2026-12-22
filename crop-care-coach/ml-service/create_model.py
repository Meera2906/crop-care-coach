"""
DEVELOPMENT / ARCHITECTURE-ONLY SCRIPT — DO NOT USE FOR PRODUCTION.

Creates an UNTRAINED MobileNetV2 TFLite stub for architecture smoke-testing only.
Safety guards:
- Outputs to `models/dev_untrained_architecture_only.tflite` (never touches
  `models/plant_disease.tflite`).
- Refuses to overwrite any existing file unless `--force` is passed.
- Uses the same `Rescaling(2.0, -1.0)` layer as `training/train.py`.
"""

import argparse
import json
import sys
from pathlib import Path

ML_ROOT = Path(__file__).resolve().parent
DEFAULT_OUT = ML_ROOT / "models" / "dev_untrained_architecture_only.tflite"
PROTECTED_MODEL = (ML_ROOT / "models" / "plant_disease.tflite").resolve()


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Generate an UNTRAINED architecture-only TFLite stub (never overwrites production model)."
    )
    parser.add_argument("--output", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--force", action="store_true", help="Allow overwriting an existing dev stub.")
    args = parser.parse_args()

    out_path = args.output.resolve()
    if out_path == PROTECTED_MODEL:
        print(
            "ERROR: Refusing to overwrite protected production model models/plant_disease.tflite.",
            file=sys.stderr,
        )
        sys.exit(1)

    if out_path.exists() and not args.force:
        print(
            f"ERROR: Output file already exists: {out_path.name}. Pass --force to overwrite.",
            file=sys.stderr,
        )
        sys.exit(1)

    import tensorflow as tf

    labels_file = ML_ROOT / "app" / "labels.json"
    labels = json.loads(labels_file.read_text(encoding="utf-8"))
    num_classes = len(labels)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    print(f"Creating UNTRAINED architecture-only TFLite stub for {num_classes} classes...")

    base_model = tf.keras.applications.MobileNetV2(
        input_shape=(224, 224, 3),
        include_top=False,
        weights="imagenet",
    )
    base_model.trainable = False

    model = tf.keras.Sequential([
        tf.keras.layers.Input(shape=(224, 224, 3)),
        tf.keras.layers.Rescaling(scale=2.0, offset=-1.0),
        base_model,
        tf.keras.layers.GlobalAveragePooling2D(),
        tf.keras.layers.Dense(128, activation="relu"),
        tf.keras.layers.Dropout(0.2),
        tf.keras.layers.Dense(num_classes, activation="softmax"),
    ])

    converter = tf.lite.TFLiteConverter.from_keras_model(model)
    tflite_model = converter.convert()
    out_path.write_bytes(tflite_model)
    print(f"Saved UNTRAINED dev stub to {out_path.name} ({len(tflite_model)} bytes).")


if __name__ == "__main__":
    main()
