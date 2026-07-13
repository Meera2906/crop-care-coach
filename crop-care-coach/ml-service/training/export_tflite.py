import tensorflow as tf
from pathlib import Path

def main():
    training_dir = Path(__file__).parent.resolve()
    model_keras_path = training_dir / "model.keras"
    
    tflite_dir = training_dir.parent / "models"
    tflite_dir.mkdir(exist_ok=True)
    tflite_path = tflite_dir / "plant_disease.tflite"

    print(f"Loading Keras model from {model_keras_path}...")
    if not model_keras_path.exists():
        raise FileNotFoundError(f"Keras model not found at {model_keras_path}. Please run train.py first.")
        
    model = tf.keras.models.load_model(model_keras_path)

    print("Converting model to TFLite (with dynamic range quantization)...")
    converter = tf.lite.TFLiteConverter.from_keras_model(model)
    converter.optimizations = [tf.lite.Optimize.DEFAULT]
    tflite_model = converter.convert()

    print(f"Saving TFLite model to {tflite_path}...")
    with open(tflite_path, "wb") as f:
        f.write(tflite_model)
    print("Conversion complete and TFLite model saved successfully!")

if __name__ == "__main__":
    main()
