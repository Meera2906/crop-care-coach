import tensorflow as tf
from pathlib import Path
import json

def main():
    # Define paths relative to this script
    training_dir = Path(__file__).parent.resolve()
    dataset_dir = training_dir / "dataset" / "PlantVillage"
    app_dir = training_dir.parent / "app"
    labels_file = app_dir / "labels.json"
    model_save_path = training_dir / "model.keras"

    print(f"Dataset directory: {dataset_dir}")
    print(f"Labels file: {labels_file}")
    print(f"Model will be saved to: {model_save_path}")

    # Parameters
    batch_size = 32
    image_size = (224, 224)

    # 1. Load the dataset (training and validation splits)
    print("Loading datasets...")
    train_ds = tf.keras.utils.image_dataset_from_directory(
        dataset_dir,
        validation_split=0.2,
        subset="training",
        seed=123,
        image_size=image_size,
        batch_size=batch_size,
        label_mode="int"
    )

    val_ds = tf.keras.utils.image_dataset_from_directory(
        dataset_dir,
        validation_split=0.2,
        subset="validation",
        seed=123,
        image_size=image_size,
        batch_size=batch_size,
        label_mode="int"
    )

    class_names = train_ds.class_names
    num_classes = len(class_names)
    print(f"Discovered {num_classes} classes: {class_names}")

    # 2. Update app/labels.json
    print("Updating labels.json...")
    with open(labels_file, "w") as f:
        json.dump(class_names, f, indent=2)
    print("labels.json updated successfully.")

    # Normalize the datasets to [0, 1] range since image_dataset_from_directory returns [0, 255]
    print("Normalizing datasets to [0, 1] range...")
    train_ds = train_ds.map(lambda x, y: (x / 255.0, y), num_parallel_calls=tf.data.AUTOTUNE)
    val_ds = val_ds.map(lambda x, y: (x / 255.0, y), num_parallel_calls=tf.data.AUTOTUNE)

    # Prefetching for performance
    AUTOTUNE = tf.data.AUTOTUNE
    train_ds = train_ds.prefetch(buffer_size=AUTOTUNE)
    val_ds = val_ds.prefetch(buffer_size=AUTOTUNE)

    # 3. Build model (MobileNetV2 base)
    print("Building model...")
    base_model = tf.keras.applications.MobileNetV2(
        input_shape=(224, 224, 3),
        include_top=False,
        weights="imagenet"
    )
    base_model.trainable = False

    # The inputs in the FastAPI server are scaled to [0, 1] by dividing by 255.0.
    # MobileNetV2 expects [-1, 1], so we rescale from [0, 1] to [-1, 1] using Rescaling layer:
    # scale = 2.0 (mapping [0,1] to [0,2]) and offset = -1.0 (mapping [0,2] to [-1,1]).
    model = tf.keras.Sequential([
        tf.keras.layers.Input(shape=(224, 224, 3)),
        tf.keras.layers.Rescaling(scale=2.0, offset=-1.0),
        base_model,
        tf.keras.layers.GlobalAveragePooling2D(),
        tf.keras.layers.Dense(128, activation="relu"),
        tf.keras.layers.Dropout(0.2),
        tf.keras.layers.Dense(num_classes, activation="softmax")
    ])

    model.compile(
        optimizer="adam",
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"]
    )

    model.summary()

    # 4. Train the model
    epochs = 5
    print(f"Training for {epochs} epochs...")
    model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=epochs
    )

    # 5. Save the trained model
    print("Saving trained Keras model...")
    model.save(model_save_path)
    print("Model saved successfully as model.keras!")

if __name__ == "__main__":
    main()
