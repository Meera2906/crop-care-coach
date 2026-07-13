"""
Image decoding + preprocessing.

Note: the *heavy* compression for 2G conditions should happen client-side
(resize + WebP encode in the browser/app before upload — see frontend skill
notes in the repo README). This module still defensively re-validates and
normalizes whatever arrives, since we can't fully trust the client.
"""

import io

import numpy as np
from PIL import Image, UnidentifiedImageError

MAX_UPLOAD_BYTES = 500_000  # defensive cap; client should send far less than this


class InvalidImageError(Exception):
    pass


def decode_image(raw_bytes: bytes) -> Image.Image:
    if len(raw_bytes) > MAX_UPLOAD_BYTES:
        raise InvalidImageError(
            f"Image too large ({len(raw_bytes)} bytes). "
            f"Compress client-side before uploading (max {MAX_UPLOAD_BYTES} bytes)."
        )
    try:
        img = Image.open(io.BytesIO(raw_bytes))
        img.load()
    except UnidentifiedImageError as exc:
        raise InvalidImageError("Could not decode image — unsupported or corrupt file.") from exc
    return img.convert("RGB")


def preprocess_for_model(img: Image.Image, target_size: tuple[int, int] = (224, 224)) -> np.ndarray:
    """Resize + normalize an image into a (1, H, W, 3) float32 array in [0, 1]."""
    resized = img.resize(target_size, resample=Image.BILINEAR)
    arr = np.asarray(resized, dtype=np.float32) / 255.0
    return np.expand_dims(arr, axis=0)
