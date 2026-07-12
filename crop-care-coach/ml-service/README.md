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

## Next steps

1. Train/fine-tune on PlantVillage, export as `models/plant_disease.tflite`
2. Verify `labels.json` order exactly matches your training class indices —
   this is the #1 place mismatches silently produce wrong diagnoses
3. Point `backend/` at this service's `/predict` endpoint
