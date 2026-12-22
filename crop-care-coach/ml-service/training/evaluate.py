"""
Reproducible baseline evaluation script for Crop Care Coach ML models.

Evaluates BOTH the trained Keras model (training/model.keras) and the exported
quantized TFLite model (models/plant_disease.tflite) on the reconstructed
validation split from training/train.py.

IMPORTANT:
- Results are explicitly labeled as VALIDATION performance (from the original
  80/20 split with seed=123), NOT an independent untouched test set.
- This script NEVER falls back to mock predictions. If a required model,
  labels file, or dataset directory is missing or fails to load, it exits
  with a clear error.
- Output reports use safe relative paths only (no absolute user directories).

Usage (from ml-service/):
    .\\.venv\\Scripts\\python.exe training/evaluate.py
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import sys
import time
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import tensorflow as tf
from PIL import Image, UnidentifiedImageError
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    precision_recall_fscore_support,
)

# Make ml-service root importable for app.utils.image_processing
TRAINING_DIR = Path(__file__).resolve().parent
ML_ROOT = TRAINING_DIR.parent
if str(ML_ROOT) not in sys.path:
    sys.path.insert(0, str(ML_ROOT))

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".gif"}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Evaluate Crop Care Coach Keras & TFLite models")
    parser.add_argument(
        "--dataset-dir",
        type=Path,
        default=TRAINING_DIR / "dataset" / "PlantVillage",
        help="Path to PlantVillage class folders",
    )
    parser.add_argument(
        "--labels-file",
        type=Path,
        default=ML_ROOT / "app" / "labels.json",
        help="Path to labels.json",
    )
    parser.add_argument(
        "--keras-model",
        type=Path,
        default=TRAINING_DIR / "model.keras",
        help="Path to trained Keras model (.keras)",
    )
    parser.add_argument(
        "--tflite-model",
        type=Path,
        default=ML_ROOT / "models" / "plant_disease.tflite",
        help="Path to exported TFLite model (.tflite)",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=ML_ROOT / "evaluation",
        help="Directory to write evaluation artifacts",
    )
    parser.add_argument("--image-size", type=int, default=224, help="Square image input size")
    parser.add_argument("--batch-size", type=int, default=32, help="Keras inference batch size")
    parser.add_argument("--seed", type=int, default=123, help="Validation split seed (matches train.py)")
    parser.add_argument("--val-split", type=float, default=0.2, help="Validation split (matches train.py)")
    parser.add_argument(
        "--low-conf-threshold",
        type=float,
        default=0.55,
        help="Low-confidence routing threshold (matches app/main.py)",
    )
    parser.add_argument(
        "--resize-compare-limit",
        type=int,
        default=300,
        help="Number of validation images used to compare TF vs Pillow bilinear resize",
    )
    return parser.parse_args()


def require_exists(path: Path, label: str) -> None:
    if not path.exists():
        print(f"ERROR: Required {label} not found: {path.name} ({path})", file=sys.stderr)
        sys.exit(1)


def audit_dataset(dataset_dir: Path, labels: list[str]) -> dict:
    """Read-only dataset integrity audit."""
    print("Auditing dataset integrity (read-only)...")
    class_dirs = sorted((p for p in dataset_dir.iterdir() if p.is_dir()), key=lambda p: p.name)
    class_names = [p.name for p in class_dirs]

    counts: dict[str, int] = {}
    extensions: Counter[str] = Counter()
    invalid_files: list[dict] = []
    md5_map: dict[str, list[str]] = {}

    for cls_dir in class_dirs:
        files = sorted(p for p in cls_dir.iterdir() if p.is_file())
        counts[cls_dir.name] = len(files)
        for p in files:
            rel = p.relative_to(dataset_dir).as_posix()
            extensions[p.suffix.lower()] += 1
            raw = p.read_bytes()
            if len(raw) == 0:
                invalid_files.append({"path": rel, "reason": "zero_byte_file"})
                continue
            if p.suffix.lower() not in IMAGE_EXTS:
                invalid_files.append({"path": rel, "reason": f"unexpected_extension:{p.suffix}"})
            try:
                with Image.open(p) as img:
                    img.verify()
            except (UnidentifiedImageError, OSError) as exc:
                invalid_files.append({"path": rel, "reason": f"unreadable:{exc.__class__.__name__}"})
                continue
            digest = hashlib.md5(raw).hexdigest()
            md5_map.setdefault(digest, []).append(rel)

    dup_groups = [paths for paths in md5_map.values() if len(paths) > 1]
    cross_class_dups = [g for g in dup_groups if len({x.split("/")[0] for x in g}) > 1]
    same_class_dups = len(dup_groups) - len(cross_class_dups)

    min_count = min(counts.values()) if counts else 0
    max_count = max(counts.values()) if counts else 0
    imbalance_ratio = round(max_count / min_count, 2) if min_count > 0 else None

    return {
        "total_files": sum(counts.values()),
        "num_classes": len(counts),
        "labels_match_sorted_dirs": class_names == labels,
        "labels_in_json_not_dataset": sorted(set(labels) - set(class_names)),
        "dirs_in_dataset_not_labels": sorted(set(class_names) - set(labels)),
        "class_counts": counts,
        "min_class_count": min_count,
        "max_class_count": max_count,
        "imbalance_ratio_max_over_min": imbalance_ratio,
        "file_extensions": dict(extensions),
        "invalid_or_unreadable_count": len(invalid_files),
        "invalid_or_unreadable_files": invalid_files,
        "exact_duplicate_group_count": len(dup_groups),
        "same_class_duplicate_groups": same_class_dups,
        "cross_class_duplicate_groups": len(cross_class_dups),
        "duplicate_groups": dup_groups,
    }


def load_val_file_list(
    dataset_dir: Path, image_size: int, batch_size: int, val_split: float, seed: int
) -> tuple[list[Path], list[str]]:
    """
    Reconstruct the EXACT validation file list produced by train.py's
    tf.keras.utils.image_dataset_from_directory call.
    """
    print(f"Reconstructing validation split (val_split={val_split}, seed={seed})...")
    val_ds = tf.keras.utils.image_dataset_from_directory(
        dataset_dir,
        validation_split=val_split,
        subset="validation",
        seed=seed,
        image_size=(image_size, image_size),
        batch_size=batch_size,
        label_mode="int",
        shuffle=True,
    )
    return [Path(p) for p in val_ds.file_paths], list(val_ds.class_names)


def preprocess_tf_image(path: Path, image_size: int) -> np.ndarray:
    """Matches train.py: TF decode RGB + bilinear resize + scale [0, 1]."""
    raw = tf.io.read_file(str(path))
    img = tf.image.decode_image(raw, channels=3, expand_animations=False)
    img = tf.image.resize(img, [image_size, image_size], method="bilinear")
    return (img.numpy().astype(np.float32)) / 255.0


def preprocess_pillow_image(path: Path, image_size: int) -> np.ndarray:
    """Matches app/utils/image_processing.py: Pillow RGB + bilinear resize + scale [0, 1]."""
    with Image.open(path) as img:
        rgb = img.convert("RGB")
        resized = rgb.resize((image_size, image_size), resample=Image.BILINEAR)
        return np.asarray(resized, dtype=np.float32) / 255.0


def compute_metrics(
    y_true: np.ndarray,
    probs: np.ndarray,
    labels: list[str],
    low_conf_threshold: float,
) -> dict:
    y_pred = np.argmax(probs, axis=1)
    confs = np.max(probs, axis=1)
    correct_mask = y_pred == y_true

    acc = float(accuracy_score(y_true, y_pred))
    p_mac, r_mac, f_mac, _ = precision_recall_fscore_support(
        y_true, y_pred, average="macro", zero_division=0
    )
    p_wt, r_wt, f_wt, _ = precision_recall_fscore_support(
        y_true, y_pred, average="weighted", zero_division=0
    )

    low_conf_mask = confs < low_conf_threshold
    low_conf_count = int(np.sum(low_conf_mask))
    low_conf_incorrect = int(np.sum(low_conf_mask & ~correct_mask))

    return {
        "sample_count": int(len(y_true)),
        "correct_count": int(np.sum(correct_mask)),
        "incorrect_count": int(np.sum(~correct_mask)),
        "accuracy": round(acc, 6),
        "accuracy_pct": round(acc * 100, 2),
        "macro_precision": round(float(p_mac), 6),
        "macro_recall": round(float(r_mac), 6),
        "macro_f1": round(float(f_mac), 6),
        "weighted_precision": round(float(p_wt), 6),
        "weighted_recall": round(float(r_wt), 6),
        "weighted_f1": round(float(f_wt), 6),
        "low_confidence_threshold": low_conf_threshold,
        "low_confidence_count": low_conf_count,
        "low_confidence_pct": round(low_conf_count / len(y_true) * 100, 2),
        "low_confidence_incorrect_count": low_conf_incorrect,
        "mean_confidence_all": round(float(np.mean(confs)), 6),
        "mean_confidence_correct": round(float(np.mean(confs[correct_mask])), 6)
        if np.any(correct_mask)
        else None,
        "mean_confidence_incorrect": round(float(np.mean(confs[~correct_mask])), 6)
        if np.any(~correct_mask)
        else None,
        "median_confidence_correct": round(float(np.median(confs[correct_mask])), 6)
        if np.any(correct_mask)
        else None,
        "median_confidence_incorrect": round(float(np.median(confs[~correct_mask])), 6)
        if np.any(~correct_mask)
        else None,
    }


def tensor_info(detail: dict) -> dict:
    return {
        "name": str(detail["name"]),
        "shape": [int(x) for x in detail["shape"]],
        "dtype": str(np.dtype(detail["dtype"])),
        "quantization": [float(detail["quantization"][0]), int(detail["quantization"][1])],
    }


def run_tflite(
    interpreter: tf.lite.Interpreter, images: np.ndarray
) -> tuple[np.ndarray, list[float]]:
    input_details = interpreter.get_input_details()
    output_details = interpreter.get_output_details()
    in_idx = input_details[0]["index"]
    out_idx = output_details[0]["index"]
    in_dtype = input_details[0]["dtype"]

    # Warm-up (excluded from latency stats)
    interpreter.set_tensor(in_idx, images[0:1].astype(in_dtype))
    interpreter.invoke()

    probs_list = []
    latencies_ms: list[float] = []
    for i in range(len(images)):
        sample = images[i : i + 1].astype(in_dtype)
        t0 = time.perf_counter()
        interpreter.set_tensor(in_idx, sample)
        interpreter.invoke()
        out = interpreter.get_tensor(out_idx)[0]
        t1 = time.perf_counter()
        probs_list.append(out.astype(np.float32))
        latencies_ms.append((t1 - t0) * 1000.0)

    return np.stack(probs_list, axis=0), latencies_ms


def summarize_latencies(latencies_ms: list[float]) -> dict:
    arr = np.asarray(latencies_ms, dtype=np.float64)
    return {
        "mean_ms": round(float(np.mean(arr)), 3),
        "median_ms": round(float(np.median(arr)), 3),
        "p95_ms": round(float(np.percentile(arr, 95)), 3),
        "min_ms": round(float(np.min(arr)), 3),
        "max_ms": round(float(np.max(arr)), 3),
        "total_s": round(float(np.sum(arr) / 1000.0), 3),
    }


def plot_confusion_matrix(cm: np.ndarray, labels: list[str], out_path: Path) -> None:
    short = [l.replace("Pepper__bell___", "Pepper: ").replace("Potato___", "Potato: ").replace("Tomato__", "Tomato: ").replace("Tomato_", "Tomato: ").replace("_", " ") for l in labels]
    fig, ax = plt.subplots(figsize=(13, 11))
    im = ax.imshow(cm, interpolation="nearest", cmap=plt.cm.Greens)
    ax.figure.colorbar(im, ax=ax, fraction=0.046, pad=0.04)
    ax.set(
        xticks=np.arange(len(short)),
        yticks=np.arange(len(short)),
        xticklabels=short,
        yticklabels=short,
        title="PlantVillage Validation Confusion Matrix (TFLite Model — VALIDATION ONLY)",
        ylabel="True Label",
        xlabel="Predicted Label",
    )
    plt.setp(ax.get_xticklabels(), rotation=45, ha="right", rotation_mode="anchor", fontsize=8)
    plt.setp(ax.get_yticklabels(), fontsize=8)

    thresh = cm.max() / 2.0
    for i in range(cm.shape[0]):
        for j in range(cm.shape[1]):
            ax.text(
                j,
                i,
                f"{cm[i, j]}",
                ha="center",
                va="center",
                fontsize=7,
                color="white" if cm[i, j] > thresh else "black",
            )
    fig.tight_layout()
    fig.savefig(out_path, dpi=150)
    plt.close(fig)


def plot_confidence_distribution(
    y_true: np.ndarray, probs: np.ndarray, threshold: float, out_path: Path
) -> None:
    y_pred = np.argmax(probs, axis=1)
    confs = np.max(probs, axis=1)
    correct = confs[y_pred == y_true]
    incorrect = confs[y_pred != y_true]

    fig, ax = plt.subplots(figsize=(9, 5))
    bins = np.linspace(0, 1, 21)
    ax.hist(correct, bins=bins, alpha=0.65, label=f"Correct (n={len(correct)})", color="#2f5233")
    ax.hist(incorrect, bins=bins, alpha=0.8, label=f"Incorrect (n={len(incorrect)})", color="#b5502d")
    ax.axvline(threshold, color="#d97706", linestyle="--", linewidth=2, label=f"Low-conf threshold ({threshold})")
    ax.set_xlabel("Top-1 Softmax Confidence")
    ax.set_ylabel("Number of Validation Samples")
    ax.set_title("Prediction Confidence Distribution (TFLite — VALIDATION ONLY)")
    ax.legend()
    ax.grid(alpha=0.2)
    fig.tight_layout()
    fig.savefig(out_path, dpi=150)
    plt.close(fig)


def save_misclassified_grid(
    misclassified: list[dict], dataset_dir: Path, out_dir: Path, max_items: int = 16
) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    if not misclassified:
        return
    # Sort highest-confidence mistakes first (most interesting failure cases!)
    sample = sorted(misclassified, key=lambda r: r["confidence"], reverse=True)[:max_items]

    cols = 4
    rows = (len(sample) + cols - 1) // cols
    fig, axes = plt.subplots(rows, cols, figsize=(14, 3.6 * rows))
    axes_flat = np.array(axes).reshape(-1) if isinstance(axes, np.ndarray) else np.array([axes])

    for ax in axes_flat:
        ax.axis("off")

    for idx, item in enumerate(sample):
        ax = axes_flat[idx]
        img_path = dataset_dir / item["relative_path"]
        with Image.open(img_path) as img:
            ax.imshow(img.convert("RGB"))
        ax.set_title(
            f"True: {item['actual_class']}\nPred: {item['predicted_class']}\nConf: {item['confidence']:.2f}",
            fontsize=7.5,
            color="#7f1d1d",
        )
        # Save individual thumbnail
        thumb_name = f"{idx+1:02d}_{Path(item['relative_path']).name}"
        with Image.open(img_path) as img:
            img.convert("RGB").resize((224, 224), Image.BILINEAR).save(out_dir / thumb_name)

    fig.suptitle("Highest-Confidence Misclassifications (TFLite — VALIDATION ONLY)", fontsize=12)
    fig.tight_layout(rect=[0, 0, 1, 0.96])
    fig.savefig(out_dir / "misclassified_grid.png", dpi=140)
    plt.close(fig)


def main() -> None:
    args = parse_args()
    require_exists(args.dataset_dir, "dataset directory")
    require_exists(args.labels_file, "labels file")
    require_exists(args.keras_model, "Keras model")
    require_exists(args.tflite_model, "TFLite model")

    out_dir: Path = args.output_dir
    mis_dir = out_dir / "misclassified_examples"
    out_dir.mkdir(parents=True, exist_ok=True)
    mis_dir.mkdir(parents=True, exist_ok=True)

    labels: list[str] = json.loads(args.labels_file.read_text(encoding="utf-8"))
    label_to_idx = {name: i for i, name in enumerate(labels)}

    # 1. Dataset integrity audit
    integrity = audit_dataset(args.dataset_dir, labels)
    (out_dir / "dataset_integrity.json").write_text(
        json.dumps(integrity, indent=2), encoding="utf-8"
    )
    print(
        f"Dataset: {integrity['total_files']} files, {integrity['num_classes']} classes, "
        f"imbalance={integrity['imbalance_ratio_max_over_min']}x, "
        f"invalid={integrity['invalid_or_unreadable_count']}, "
        f"dup_groups={integrity['exact_duplicate_group_count']}"
    )

    if not integrity["labels_match_sorted_dirs"]:
        print("ERROR: labels.json does not match sorted dataset directory names!", file=sys.stderr)
        sys.exit(1)

    # 2. Reconstruct exact validation split from train.py
    val_paths, val_class_names = load_val_file_list(
        args.dataset_dir, args.image_size, args.batch_size, args.val_split, args.seed
    )
    if val_class_names != labels:
        print("ERROR: validation class_names do not match labels.json!", file=sys.stderr)
        sys.exit(1)

    # Filter out any unreadable/zero-byte files ONLY for inference, recording them explicitly
    skipped_val: list[dict] = []
    valid_paths: list[Path] = []
    y_true_list: list[int] = []
    tf_images: list[np.ndarray] = []

    print(f"Loading and preprocessing {len(val_paths)} validation images (TF bilinear, [0, 1])...")
    for p in val_paths:
        rel = p.relative_to(args.dataset_dir).as_posix()
        try:
            if p.stat().st_size == 0:
                skipped_val.append({"relative_path": rel, "reason": "zero_byte"})
                continue
            arr = preprocess_tf_image(p, args.image_size)
            tf_images.append(arr)
            valid_paths.append(p)
            y_true_list.append(label_to_idx[p.parent.name])
        except Exception as exc:
            skipped_val.append({"relative_path": rel, "reason": str(exc)})

    X_val = np.stack(tf_images, axis=0)
    y_true = np.asarray(y_true_list, dtype=np.int64)
    print(f"Loaded {len(X_val)} valid validation images (skipped {len(skipped_val)}).")

    # 3. Load & evaluate Keras model (fail loudly if missing/corrupt)
    print(f"Loading Keras model: {args.keras_model.name}...")
    keras_model = tf.keras.models.load_model(args.keras_model)
    keras_size = args.keras_model.stat().st_size

    # Warm-up
    _ = keras_model.predict(X_val[0:1], verbose=0)
    t0 = time.perf_counter()
    keras_probs = keras_model.predict(X_val, batch_size=args.batch_size, verbose=0)
    keras_total_s = time.perf_counter() - t0
    keras_ms_per_img = (keras_total_s * 1000.0) / len(X_val)
    keras_metrics = compute_metrics(y_true, keras_probs, labels, args.low_conf_threshold)

    # 4. Load & evaluate TFLite model (fail loudly if missing/corrupt)
    print(f"Loading TFLite model: {args.tflite_model.name}...")
    interpreter = tf.lite.Interpreter(model_path=str(args.tflite_model))
    interpreter.allocate_tensors()
    tflite_size = args.tflite_model.stat().st_size
    in_details = [tensor_info(d) for d in interpreter.get_input_details()]
    out_details = [tensor_info(d) for d in interpreter.get_output_details()]

    print(f"Running TFLite inference on {len(X_val)} validation images...")
    tflite_probs, tflite_latencies = run_tflite(interpreter, X_val)
    tflite_latency_stats = summarize_latencies(tflite_latencies)
    tflite_metrics = compute_metrics(y_true, tflite_probs, labels, args.low_conf_threshold)

    # 5. Keras vs TFLite comparison (+ Pillow vs TF resize check on subset)
    abs_diff = np.abs(keras_probs - tflite_probs)
    keras_pred = np.argmax(keras_probs, axis=1)
    tflite_pred = np.argmax(tflite_probs, axis=1)
    agreement = float(np.mean(keras_pred == tflite_pred))

    n_cmp = min(args.resize_compare_limit, len(valid_paths))
    pillow_imgs = np.stack(
        [preprocess_pillow_image(p, args.image_size) for p in valid_paths[:n_cmp]], axis=0
    )
    tflite_pillow_probs, _ = run_tflite(interpreter, pillow_imgs)
    pillow_pred = np.argmax(tflite_pillow_probs, axis=1)
    tf_sub_pred = tflite_pred[:n_cmp]
    resize_diff = np.abs(tflite_probs[:n_cmp] - tflite_pillow_probs)

    comparison = {
        "evaluation_type": "VALIDATION_ONLY_NOT_INDEPENDENT_TEST",
        "keras_model_bytes": keras_size,
        "keras_model_mib": round(keras_size / (1024 * 1024), 2),
        "tflite_model_bytes": tflite_size,
        "tflite_model_mib": round(tflite_size / (1024 * 1024), 2),
        "size_reduction_factor": round(keras_size / tflite_size, 2),
        "tflite_input_details": in_details,
        "tflite_output_details": out_details,
        "input_normalization": "float32 in [0, 1] externally; internal Rescaling(2.0, -1.0) maps to [-1, 1]",
        "keras_accuracy": keras_metrics["accuracy"],
        "tflite_accuracy": tflite_metrics["accuracy"],
        "accuracy_diff_keras_minus_tflite": round(
            keras_metrics["accuracy"] - tflite_metrics["accuracy"], 6
        ),
        "prediction_agreement_rate": round(agreement, 6),
        "prediction_agreement_pct": round(agreement * 100, 2),
        "max_abs_prob_diff": round(float(np.max(abs_diff)), 6),
        "mean_abs_prob_diff": round(float(np.mean(abs_diff)), 6),
        "keras_avg_ms_per_image_batched": round(keras_ms_per_img, 3),
        "tflite_avg_ms_per_image_single": tflite_latency_stats["mean_ms"],
        "tf_vs_pillow_resize_check": {
            "sample_count": n_cmp,
            "prediction_agreement_rate": round(float(np.mean(pillow_pred == tf_sub_pred)), 6),
            "prediction_agreement_pct": round(float(np.mean(pillow_pred == tf_sub_pred)) * 100, 2),
            "mean_abs_prob_diff": round(float(np.mean(resize_diff)), 6),
            "max_abs_prob_diff": round(float(np.max(resize_diff)), 6),
        },
    }
    (out_dir / "keras_tflite_comparison.json").write_text(
        json.dumps(comparison, indent=2), encoding="utf-8"
    )

    # 6. Per-class report & confusion matrix (TFLite = deployed model)
    cls_report_text = classification_report(
        y_true, tflite_pred, target_names=labels, digits=4, zero_division=0
    )
    (out_dir / "classification_report.txt").write_text(cls_report_text, encoding="utf-8")

    p_c, r_c, f_c, s_c = precision_recall_fscore_support(
        y_true, tflite_pred, labels=list(range(len(labels))), zero_division=0
    )
    per_class_rows = [
        {
            "class_index": i,
            "class_name": labels[i],
            "precision": round(float(p_c[i]), 4),
            "recall": round(float(r_c[i]), 4),
            "f1_score": round(float(f_c[i]), 4),
            "support": int(s_c[i]),
        }
        for i in range(len(labels))
    ]
    pd.DataFrame(per_class_rows).to_csv(out_dir / "per_class_metrics.csv", index=False)

    cm = confusion_matrix(y_true, tflite_pred, labels=list(range(len(labels))))
    plot_confusion_matrix(cm, labels, out_dir / "confusion_matrix.png")
    plot_confidence_distribution(
        y_true, tflite_probs, args.low_conf_threshold, out_dir / "confidence_distribution.png"
    )

    # 7. Misclassification CSV & visual grid
    misclassified: list[dict] = []
    for i, p in enumerate(valid_paths):
        if tflite_pred[i] != y_true[i]:
            misclassified.append(
                {
                    "relative_path": p.relative_to(args.dataset_dir).as_posix(),
                    "actual_class": labels[y_true[i]],
                    "predicted_class": labels[tflite_pred[i]],
                    "confidence": round(float(np.max(tflite_probs[i])), 6),
                    "true_class_prob": round(float(tflite_probs[i, y_true[i]]), 6),
                }
            )
    with (out_dir / "misclassified_samples.csv").open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(
            f,
            fieldnames=[
                "relative_path",
                "actual_class",
                "predicted_class",
                "confidence",
                "true_class_prob",
            ],
        )
        writer.writeheader()
        writer.writerows(sorted(misclassified, key=lambda r: r["confidence"], reverse=True))

    save_misclassified_grid(misclassified, args.dataset_dir, mis_dir, max_items=16)

    # 8. Save latency & master metrics JSON
    latency_report = {
        "evaluation_type": "VALIDATION_ONLY_NOT_INDEPENDENT_TEST",
        "keras_batched_inference": {
            "batch_size": args.batch_size,
            "total_seconds": round(keras_total_s, 3),
            "avg_ms_per_image": round(keras_ms_per_img, 3),
        },
        "tflite_single_image_inference": tflite_latency_stats,
        "device": "CPU (local Windows)",
    }
    (out_dir / "latency_report.json").write_text(
        json.dumps(latency_report, indent=2), encoding="utf-8"
    )

    master_metrics = {
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "evaluation_type": "VALIDATION_ONLY_NOT_INDEPENDENT_TEST",
        "split_config": {
            "method": "tf.keras.utils.image_dataset_from_directory",
            "val_split": args.val_split,
            "seed": args.seed,
            "image_size": [args.image_size, args.image_size],
            "note": "Reconstructed original 80/20 validation split from training/train.py. NOT an untouched test set.",
        },
        "skipped_validation_files": skipped_val,
        "training_history_available": False,
        "training_history_note": "Original training/train.py did not save epoch history (loss/accuracy curves).",
        "tensorflow_version": tf.__version__,
        "keras": keras_metrics,
        "tflite": tflite_metrics,
    }
    (out_dir / "metrics.json").write_text(json.dumps(master_metrics, indent=2), encoding="utf-8")

    # 9. Summary markdown
    weakest = sorted(per_class_rows, key=lambda r: r["f1_score"])[:3]
    strongest = sorted(per_class_rows, key=lambda r: r["f1_score"], reverse=True)[:3]
    summary_lines = [
        "# Crop Care Coach — Baseline Model Evaluation Summary",
        "",
        "> **IMPORTANT:** These metrics are **VALIDATION** results on the reconstructed 80/20 split (`seed=123`) from `training/train.py`. They are **NOT** independent untouched test-set results.",
        "",
        "## Headline Metrics",
        "",
        "| Metric | Keras (`model.keras`) | TFLite (`plant_disease.tflite`) |",
        "| --- | ---: | ---: |",
        f"| Model Size | {comparison['keras_model_mib']} MiB | {comparison['tflite_model_mib']} MiB |",
        f"| Validation Samples | {keras_metrics['sample_count']} | {tflite_metrics['sample_count']} |",
        f"| Accuracy | {keras_metrics['accuracy_pct']}% | {tflite_metrics['accuracy_pct']}% |",
        f"| Macro Precision | {keras_metrics['macro_precision']:.4f} | {tflite_metrics['macro_precision']:.4f} |",
        f"| Macro Recall | {keras_metrics['macro_recall']:.4f} | {tflite_metrics['macro_recall']:.4f} |",
        f"| Macro F1 | {keras_metrics['macro_f1']:.4f} | {tflite_metrics['macro_f1']:.4f} |",
        f"| Weighted F1 | {keras_metrics['weighted_f1']:.4f} | {tflite_metrics['weighted_f1']:.4f} |",
        f"| Low-Confidence (`<{args.low_conf_threshold}`) | {keras_metrics['low_confidence_count']} ({keras_metrics['low_confidence_pct']}%) | {tflite_metrics['low_confidence_count']} ({tflite_metrics['low_confidence_pct']}%) |",
        f"| Mean Conf (Correct / Incorrect) | {keras_metrics['mean_confidence_correct']} / {keras_metrics['mean_confidence_incorrect']} | {tflite_metrics['mean_confidence_correct']} / {tflite_metrics['mean_confidence_incorrect']} |",
        "",
        "## Keras vs TFLite Parity",
        "",
        f"- Prediction agreement: **{comparison['prediction_agreement_pct']}%**",
        f"- Accuracy difference (Keras − TFLite): **{comparison['accuracy_diff_keras_minus_tflite']:+.6f}**",
        f"- Mean / Max abs probability diff: **{comparison['mean_abs_prob_diff']} / {comparison['max_abs_prob_diff']}**",
        f"- TFLite single-image latency (mean / p95): **{tflite_latency_stats['mean_ms']} ms / {tflite_latency_stats['p95_ms']} ms**",
        f"- TF vs Pillow bilinear resize agreement (n={n_cmp}): **{comparison['tf_vs_pillow_resize_check']['prediction_agreement_pct']}%**",
        "",
        "## Weakest Classes (TFLite F1)",
        "",
        *[f"- `{r['class_name']}`: F1={r['f1_score']:.4f} (P={r['precision']:.4f}, R={r['recall']:.4f}, support={r['support']})" for r in weakest],
        "",
        "## Strongest Classes (TFLite F1)",
        "",
        *[f"- `{r['class_name']}`: F1={r['f1_score']:.4f} (P={r['precision']:.4f}, R={r['recall']:.4f}, support={r['support']})" for r in strongest],
        "",
        "## Dataset Integrity & Limitations",
        "",
        f"- Total files: **{integrity['total_files']}** across **{integrity['num_classes']}** classes (imbalance ratio: **{integrity['imbalance_ratio_max_over_min']}x**)",
        f"- Invalid/unreadable files: **{integrity['invalid_or_unreadable_count']}** (skipped during inference: **{len(skipped_val)}**)",
        f"- Exact MD5 duplicate groups: **{integrity['exact_duplicate_group_count']}** ({integrity['same_class_duplicate_groups']} same-class, {integrity['cross_class_duplicate_groups']} cross-class)",
        "- **Training history unavailable:** `training/train.py` did not record epoch loss/accuracy curves.",
        "- **Lab-image bias:** PlantVillage uses clean single-leaf studio backgrounds; real-world field accuracy will be lower until evaluated on independent field photos.",
        "",
    ]
    (out_dir / "summary.md").write_text("\n".join(summary_lines), encoding="utf-8")

    print("\n=== EVALUATION COMPLETE (VALIDATION ONLY) ===")
    print(f"Keras Accuracy:  {keras_metrics['accuracy_pct']}% | Macro F1: {keras_metrics['macro_f1']:.4f}")
    print(f"TFLite Accuracy: {tflite_metrics['accuracy_pct']}% | Macro F1: {tflite_metrics['macro_f1']:.4f}")
    print(f"Misclassified:   {len(misclassified)} / {len(X_val)}")
    print(f"Agreement:       {comparison['prediction_agreement_pct']}%")
    print(f"Reports saved to: {out_dir}")


if __name__ == "__main__":
    main()
