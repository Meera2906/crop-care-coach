# Crop Care Coach — Baseline Model Evaluation Summary

> **IMPORTANT:** These metrics are **VALIDATION** results on the reconstructed 80/20 split (`seed=123`) from `training/train.py`. They are **NOT** independent untouched test-set results.

## Headline Metrics

| Metric | Keras (`model.keras`) | TFLite (`plant_disease.tflite`) |
| --- | ---: | ---: |
| Model Size | 11.08 MiB | 2.57 MiB |
| Validation Samples | 4127 | 4127 |
| Accuracy | 92.78% | 92.44% |
| Macro Precision | 0.9218 | 0.9191 |
| Macro Recall | 0.9206 | 0.9147 |
| Macro F1 | 0.9207 | 0.9159 |
| Weighted F1 | 0.9284 | 0.9251 |
| Low-Confidence (`<0.55`) | 132 (3.2%) | 146 (3.54%) |
| Mean Conf (Correct / Incorrect) | 0.955416 / 0.697847 | 0.952877 / 0.692065 |

## Keras vs TFLite Parity

- Prediction agreement: **96.92%**
- Accuracy difference (Keras − TFLite): **+0.003393**
- Mean / Max abs probability diff: **0.004524 / 0.623017**
- TFLite single-image latency (mean / p95): **37.007 ms / 46.058 ms**
- TF vs Pillow bilinear resize agreement (n=300): **98.33%**

## Weakest Classes (TFLite F1)

- `Tomato_Early_blight`: F1=0.8039 (P=0.7885, R=0.8200, support=200)
- `Tomato__Target_Spot`: F1=0.8277 (P=0.7955, R=0.8627, support=284)
- `Potato___healthy`: F1=0.8364 (P=0.8846, R=0.7931, support=29)

## Strongest Classes (TFLite F1)

- `Tomato__Tomato_YellowLeaf__Curl_Virus`: F1=0.9807 (P=0.9910, R=0.9706, support=680)
- `Pepper__bell___healthy`: F1=0.9802 (P=0.9891, R=0.9714, support=280)
- `Potato___Early_blight`: F1=0.9764 (P=0.9947, R=0.9588, support=194)

## Dataset Integrity & Limitations

- Total files: **20639** across **15** classes (imbalance ratio: **21.11x**)
- Invalid/unreadable files: **1** (skipped during inference: **0**)
- Exact MD5 duplicate groups: **14** (14 same-class, 0 cross-class)
- **Training history unavailable:** `training/train.py` did not record epoch loss/accuracy curves.
- **Lab-image bias:** PlantVillage uses clean single-leaf studio backgrounds; real-world field accuracy will be lower until evaluated on independent field photos.
