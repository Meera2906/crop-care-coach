"""Request/response models for the plant disease diagnosis API."""

from typing import List

from pydantic import BaseModel, Field


class DiseasePrediction(BaseModel):
    label: str = Field(..., description="Predicted disease class, e.g. 'Tomato___Late_blight'")
    crop: str = Field(..., description="Crop name parsed from the label, e.g. 'Tomato'")
    condition: str = Field(..., description="Condition parsed from the label, e.g. 'Late blight'")
    confidence: float = Field(..., ge=0, le=1, description="Model confidence for the top prediction")


class DiagnosisResponse(BaseModel):
    prediction: DiseasePrediction
    top_k: List[DiseasePrediction] = Field(
        default_factory=list,
        description="Next-best alternatives, useful when confidence is low",
    )
    advisory_key: str = Field(
        ...,
        description="Lookup key for the advisory-text/translation service to turn into a call script",
    )
    low_confidence: bool = Field(
        ...,
        description="True if top prediction confidence is below the routing threshold — "
        "the backend should suggest connecting to a live expert instead of an automated call",
    )
    is_mock: bool = Field(
        False,
        description="True ONLY when explicit mock mode is enabled via ALLOW_MOCK_MODEL=true. "
        "Never true for real model predictions.",
    )


class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    mock_mode: bool = False
    model_path: str = "models/plant_disease.tflite"
