"""Face recognition service backed by FaceNet (InceptionResnetV1, VGGFace2 weights).

Pipeline: JPEG bytes -> OpenCV decode -> MTCNN face detection -> aligned face
crop -> 512-d embedding -> cosine similarity against enrolled embeddings.

The model is loaded lazily on first use so the API stays fast when AI features
aren't exercised. All inference runs on CPU by default (configurable via
FACE_DEVICE env var).
"""

import base64
import io
import threading
from typing import Any

import numpy as np
import torch
from PIL import Image

from app.core.config import get_settings

# Tunables (env-overridable)
FACE_MATCH_THRESHOLD = 0.40          # cosine similarity required to accept a match
MIN_FACE_CONFIDENCE = 0.85           # MTCNN detector confidence floor
FACE_DEVICE = "cpu"

_model = None
_detector = None
_lock = threading.Lock()


def _load() -> None:
    global _model, _detector
    if _model is not None:
        return
    with _lock:
        if _model is not None:
            return
        from facenet_pytorch import InceptionResnetV1, MTCNN

        # The official VGGFace2/MTCNN checkpoints predate PyTorch 1.6 zip
        # format; torch>=2.6 defaults weights_only=True which rejects them.
        # The weights come from the trusted facenet-pytorch release, so allow
        # legacy load only while constructing these models.
        orig_load = torch.load
        torch.load = lambda *a, **k: orig_load(*a, **{**k, "weights_only": False})
        try:
            _detector = MTCNN(
                keep_all=True,
                device=FACE_DEVICE,
                min_face_size=40,
                thresholds=[0.6, 0.7, 0.7],
            )
            _model = InceptionResnetV1(pretrained="vggface2").eval().to(FACE_DEVICE)
        finally:
            torch.load = orig_load


def decode_image(image_bytes: bytes) -> np.ndarray | None:
    """Decode JPEG/PNG bytes to RGB numpy array."""
    try:
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        return np.array(img)
    except Exception:
        return None


def decode_base64(data_url_or_b64: str) -> bytes | None:
    """Accept 'data:image/jpeg;base64,...' or raw base64."""
    try:
        if "," in data_url_or_b64 and data_url_or_b64.startswith("data:"):
            data_url_or_b64 = data_url_or_b64.split(",", 1)[1]
        return base64.b64decode(data_url_or_b64)
    except Exception:
        return None


def detect_and_embed(image: np.ndarray) -> dict[str, Any]:
    """Detect faces and return embeddings for each detected face.

    Returns {"faces": n, "embeddings": [np.array(512)], "error": str|None}
    """
    _load()
    assert _detector is not None and _model is not None

    # MTCNN cannot run on tiny frames — treat as no face rather than crash
    if image.shape[0] < 50 or image.shape[1] < 50:
        return {"faces": 0, "embeddings": [], "error": None}

    # MTCNN returns boxes/probs plus cropped+aligned face tensors
    try:
        boxes, probs = _detector.detect(image)
    except Exception:
        return {"faces": 0, "embeddings": [], "error": "face_detection_failed"}
    if boxes is None or len(boxes) == 0:
        return {"faces": 0, "embeddings": [], "error": None}

    faces = _detector(image)  # crops aligned faces as tensors
    if faces is None:
        return {"faces": 0,"embeddings": [], "error": None}

    embeddings = []
    with torch.no_grad():
        for face in faces:
            face = face.to(FACE_DEVICE)
            emb = _model(face.unsqueeze(0))
            emb = torch.nn.functional.normalize(emb, p=2, dim=1)
            embeddings.append(emb.squeeze(0).cpu().numpy())

    return {"faces": len(boxes), "embeddings": embeddings, "error": None}


def embed_frame(image_bytes: bytes) -> dict[str, Any]:
    image = decode_image(image_bytes)
    if image is None:
        return {"faces": 0, "embeddings": [], "error": "undecodable_image"}
    return detect_and_embed(image)


def cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-9))


def match_against_profile(
    probe: np.ndarray, stored_embeddings: list[np.ndarray]
) -> dict[str, Any]:
    """Best cosine similarity against all enrolled embeddings."""
    if not stored_embeddings:
        return {"verified": False, "similarity": 0.0, "reason": "empty_profile"}
    sims = [cosine_similarity(probe, e) for e in stored_embeddings]
    best = max(sims)
    return {
        "verified": best >= FACE_MATCH_THRESHOLD,
        "similarity": round(best, 4),
        "threshold": FACE_MATCH_THRESHOLD,
        "reason": "match" if best >= FACE_MATCH_THRESHOLD else "mismatch",
    }
