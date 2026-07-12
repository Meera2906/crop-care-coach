import tensorflow as tf
from pathlib import Path
import json

APP_DIR = Path("app")
MODEL_PATH = Path("models")
MODEL_PATH.mkdir(exist_ok=True)
MODEL_FILE = MODEL_PATH / "plant_disease.tflite"
LABELS_FILE = APP_DIR / "labels.json"

labels = json.loads(LABELS_FILE.read_text())
num_classes = len(labels)

print(f"Creating a model for {num_classes} classes...")

# Create a simple MobileNetV2-based model
base_model = tf.keras.applications.MobileNetV2(
    input_shape=(224, 224, 3),
    include_top=False,
    weights='imagenet'
)
base_model.trainable = False

model = tf.keras.Sequential([
    base_model,
    tf.keras.layers.GlobalAveragePooling2D(),
    tf.keras.layers.Dense(128, activation='relu'),
    tf.keras.layers.Dense(num_classes, activation='softmax')
])

# Build the model
model.predict(tf.zeros((1, 224, 224, 3)))

# Convert to TFLite
converter = tf.lite.TFLiteConverter.from_keras_model(model)
tflite_model = converter.convert()

with open(MODEL_FILE, 'wb') as f:
    f.write(tflite_model)

print(f"Successfully saved TFLite model to {MODEL_FILE}!")
print("The backend will now use the real TFLite inference engine.")
