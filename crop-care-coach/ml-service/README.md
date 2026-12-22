# ml-service

FastAPI microservice for plant disease diagnosis from a leaf photo.

Runs fine right now with **zero trained model** — `model.py` falls back to a
mock predictor so you can build/test the backend, frontend, and call flow
against a real API contract before training finishes. Drop a trained
`plant_disease.tflite` into `models/` and it switches to real predictions
automatically, no code changes.

## Setup

```bash
cd ml-service
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Visit http://localhost:8000/docs for interactive Swagger UI — you can upload
a test image right from the browser.

## Endpoints

- `GET /health` — liveness + whether a real model is loaded
- `POST /predict` — multipart image upload → diagnosis + confidence + top-k alternatives

## Design notes

- **Upload size cap**: `MAX_UPLOAD_BYTES` in `utils/image_processing.py` defensively
  rejects anything over 500KB — the real compression should happen client-side
  before the request is even sent (resize + WebP in the browser/app), this is
  just a backstop.
- **Low-confidence routing**: `LOW_CONFIDENCE_THRESHOLD` in `main.py` flags
  predictions the backend should treat as "route to a live expert" rather than
  "send an automated advisory call" — wire this into your call-orchestration
  logic in `backend/`.
- **Model swap**: everything is written against a quantized TFLite model
  (MobileNetV2/EfficientNet-Lite class) since that's what keeps this deployable
  cheaply and small. If you train in Keras/TF, convert to `.tflite` before
  dropping it in `models/`.

## Trained model

- **Architecture**: Transfer-learned **MobileNetV2** (ImageNet backbone, frozen) + `GlobalAveragePooling2D` → `Dense(128, relu)` → `Dropout(0.2)` → `Dense(15, softmax)`
- **Dataset**: PlantVillage (15 classes: bell pepper, potato, and tomato diseases + healthy)
- **Export**: Dynamic-range quantized TFLite (`models/plant_disease.tflite`, ~2.7 MB) from `training/model.keras` (~11.6 MB)
- **Training scripts**:
  - `training/train.py` — loads PlantVillage (80/20 train/val split), writes `app/labels.json`, trains for 5 epochs, saves `training/model.keras`
  - `training/export_tflite.py` — converts `training/model.keras` to quantized `models/plant_disease.tflite`

## Next steps

1. Fine-tune top layers of MobileNetV2 and add data augmentation to improve field-condition generalization beyond PlantVillage studio backgrounds
2. Add an evaluation script (`confusion matrix`, per-class precision/recall) and record validation accuracy in this README
3. Deploy the Docker container to Render/Railway and lock down CORS origins to the deployed backend/frontend
