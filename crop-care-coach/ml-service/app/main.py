import logging

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from app.model import ModelUnavailableError, classifier, parse_label
from app.schemas import DiagnosisResponse, DiseasePrediction, HealthResponse
from app.utils.image_processing import InvalidImageError, decode_image, preprocess_for_model

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("ccc.api")

LOW_CONFIDENCE_THRESHOLD = 0.55  # below this, backend should offer a live expert instead

app = FastAPI(
    title="Crop Care Coach — ML service",
    description="Plant disease diagnosis from a leaf photo, optimized for low-bandwidth uploads.",
    version="0.1.0",
)

# During local dev, allow the Vite frontend; tighten this before deploying.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    status = "ok" if classifier.is_loaded else ("mock" if classifier.is_mock_active else "degraded")
    return HealthResponse(
        status=status,
        model_loaded=classifier.is_loaded,
        mock_mode=classifier.is_mock_active,
        model_path="models/plant_disease.tflite",
    )


@app.post("/predict", response_model=DiagnosisResponse)
async def predict(image: UploadFile = File(...)) -> DiagnosisResponse:
    if not classifier.is_loaded and not classifier.is_mock_active:
        raise HTTPException(
            503,
            "Plant disease model is unavailable. Ensure models/plant_disease.tflite is present.",
        )

    if image.content_type not in ("image/jpeg", "image/png", "image/webp"):
        raise HTTPException(415, f"Unsupported content type: {image.content_type}")

    raw_bytes = await image.read()

    try:
        decoded = decode_image(raw_bytes)
    except InvalidImageError as exc:
        raise HTTPException(400, str(exc)) from exc

    tensor = preprocess_for_model(decoded)
    try:
        results, is_mock = classifier.predict(tensor, top_k=3)
    except ModelUnavailableError as exc:
        raise HTTPException(503, str(exc)) from exc

    predictions = []
    for label, confidence in results:
        crop, condition = parse_label(label)
        predictions.append(
            DiseasePrediction(label=label, crop=crop, condition=condition, confidence=confidence)
        )

    top = predictions[0]
    return DiagnosisResponse(
        prediction=top,
        top_k=predictions[1:],
        advisory_key=top.label,
        low_confidence=top.confidence < LOW_CONFIDENCE_THRESHOLD,
        is_mock=is_mock,
    )
