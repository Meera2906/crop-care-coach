"""
Regression tests for Crop Care Coach ML service:
- parse_label() across all 15 PlantVillage classes + malformed/unknown labels
- Healthy class recognition (including Pepper__bell___healthy)
- Mock prediction safety gating (opt-in only, blocked in production)
- Real model loading & /health + /predict API responses

Run from ml-service/:
    .\\.venv\\Scripts\\python.exe -m unittest discover -s tests -v
"""

import io
import json
import os
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

import numpy as np
from fastapi.testclient import TestClient
from PIL import Image

ML_ROOT = Path(__file__).resolve().parent.parent
if str(ML_ROOT) not in sys.path:
    sys.path.insert(0, str(ML_ROOT))

from app.model import DiseaseClassifier, LABEL_MAP, ModelUnavailableError, parse_label
import app.main as main_module


def _make_dummy_png_bytes() -> bytes:
    img = Image.new("RGB", (64, 64), color=(34, 139, 34))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


class TestLabelParsing(unittest.TestCase):
    def test_all_15_labels_json_entries_explicitly_mapped(self):
        labels = json.loads((ML_ROOT / "app" / "labels.json").read_text(encoding="utf-8"))
        self.assertEqual(len(labels), 15)
        for label in labels:
            self.assertIn(label, LABEL_MAP, f"Missing explicit mapping for {label}")
            crop, condition = parse_label(label)
            self.assertTrue(crop and crop != "Unknown")
            self.assertTrue(condition and condition != "Unknown")

    def test_healthy_classes_recognized_consistently(self):
        healthy_labels = [
            "Pepper__bell___healthy",
            "Potato___healthy",
            "Tomato_healthy",
        ]
        for label in healthy_labels:
            _, condition = parse_label(label)
            self.assertEqual(condition.lower(), "healthy", f"Failed for {label}: {condition!r}")

    def test_pepper_and_tomato_specific_names(self):
        self.assertEqual(parse_label("Pepper__bell___Bacterial_spot"), ("Bell Pepper", "Bacterial spot"))
        self.assertEqual(parse_label("Pepper__bell___healthy"), ("Bell Pepper", "Healthy"))
        self.assertEqual(parse_label("Potato___Early_blight"), ("Potato", "Early blight"))
        self.assertEqual(parse_label("Potato___Late_blight"), ("Potato", "Late blight"))
        self.assertEqual(parse_label("Tomato__Tomato_YellowLeaf__Curl_Virus"), ("Tomato", "Yellow Leaf Curl Virus"))
        self.assertEqual(parse_label("Tomato__Tomato_mosaic_virus"), ("Tomato", "Mosaic virus"))

    def test_malformed_and_unknown_labels(self):
        self.assertEqual(parse_label(""), ("Unknown", "Unknown"))
        self.assertEqual(parse_label("   "), ("Unknown", "Unknown"))
        self.assertEqual(parse_label("NoSeparatorHere"), ("NoSeparatorHere", "Unknown"))
        self.assertEqual(parse_label("Corn___healthy"), ("Corn", "Healthy"))
        self.assertEqual(parse_label("Apple___Cedar_apple_rust"), ("Apple", "Cedar apple rust"))


class TestMockSafety(unittest.TestCase):
    def setUp(self):
        self.missing_model = ML_ROOT / "models" / "does_not_exist.tflite"
        self.dummy_input = np.zeros((1, 224, 224, 3), dtype=np.float32)

    def test_missing_model_without_opt_in_raises(self):
        with patch.dict(os.environ, {"ALLOW_MOCK_MODEL": "", "ENV": "development"}, clear=False):
            clf = DiseaseClassifier(model_file=self.missing_model)
            self.assertFalse(clf.is_loaded)
            self.assertFalse(clf.is_mock_active)
            with self.assertRaises(ModelUnavailableError):
                clf.predict(self.dummy_input)

    def test_missing_model_with_explicit_mock_opt_in_returns_is_mock_true(self):
        with patch.dict(os.environ, {"ALLOW_MOCK_MODEL": "true", "ENV": "development"}, clear=False):
            clf = DiseaseClassifier(model_file=self.missing_model)
            self.assertFalse(clf.is_loaded)
            self.assertTrue(clf.is_mock_active)
            results, is_mock = clf.predict(self.dummy_input, top_k=3)
            self.assertTrue(is_mock)
            self.assertEqual(len(results), 3)

    def test_production_blocks_mock_mode_even_if_allow_mock_true(self):
        with patch.dict(os.environ, {"ALLOW_MOCK_MODEL": "true", "ENV": "production"}, clear=False):
            clf = DiseaseClassifier(model_file=self.missing_model)
            self.assertFalse(clf.is_loaded)
            self.assertFalse(clf.is_mock_active)
            with self.assertRaises(ModelUnavailableError):
                clf.predict(self.dummy_input)


class TestApiEndpoints(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(main_module.app)
        self.png_bytes = _make_dummy_png_bytes()

    def test_health_reports_real_model_loaded(self):
        res = self.client.get("/health")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["status"], "ok")
        self.assertTrue(body["model_loaded"])
        self.assertFalse(body["mock_mode"])

    def test_predict_with_real_model_sets_is_mock_false(self):
        res = self.client.post(
            "/predict",
            files={"image": ("leaf.png", self.png_bytes, "image/png")},
        )
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertFalse(body["is_mock"])
        self.assertIn("prediction", body)
        self.assertIn("top_k", body)
        self.assertEqual(len(body["top_k"]), 2)

    def test_predict_returns_503_when_model_unavailable(self):
        missing = ML_ROOT / "models" / "does_not_exist.tflite"
        with patch.dict(os.environ, {"ALLOW_MOCK_MODEL": "", "ENV": "production"}, clear=False):
            degraded = DiseaseClassifier(model_file=missing)
        with patch.object(main_module, "classifier", degraded):
            h = self.client.get("/health")
            self.assertEqual(h.status_code, 200)
            self.assertEqual(h.json()["status"], "degraded")
            self.assertFalse(h.json()["model_loaded"])
            self.assertFalse(h.json()["mock_mode"])

            p = self.client.post(
                "/predict",
                files={"image": ("leaf.png", self.png_bytes, "image/png")},
            )
            self.assertEqual(p.status_code, 503)

    def test_predict_explicit_mock_mode_marks_is_mock_true(self):
        missing = ML_ROOT / "models" / "does_not_exist.tflite"
        with patch.dict(os.environ, {"ALLOW_MOCK_MODEL": "true", "ENV": "development"}, clear=False):
            mock_clf = DiseaseClassifier(model_file=missing)
        with patch.object(main_module, "classifier", mock_clf):
            h = self.client.get("/health")
            self.assertEqual(h.status_code, 200)
            self.assertEqual(h.json()["status"], "mock")
            self.assertTrue(h.json()["mock_mode"])

            p = self.client.post(
                "/predict",
                files={"image": ("leaf.png", self.png_bytes, "image/png")},
            )
            self.assertEqual(p.status_code, 200)
            self.assertTrue(p.json()["is_mock"])


if __name__ == "__main__":
    unittest.main()
