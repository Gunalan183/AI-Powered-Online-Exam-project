"""YOLOv8 object detection for exam monitoring.

Detects webcam-frame objects using a pretrained Ultralytics model. The default
configuration returns all COCO classes while the monitoring summary focuses on
the exam-relevant classes: ``person`` and ``cell phone`` (mobile phone).
"""

import base64
import threading
from pathlib import Path
from typing import Any

import cv2
import numpy as np

from app.core.config import get_settings

PROJECT_ROOT = Path(__file__).resolve().parents[4]
AI_MODEL_DIR = PROJECT_ROOT / "ai_models"
MONITORED_CLASSES = {"person", "cell phone"}

_model = None
_load_lock = threading.Lock()
_infer_lock = threading.Lock()


def _target_classes() -> set[str] | None:
    raw = get_settings().YOLO_TARGET_CLASSES.strip()
    if not raw or raw == "*":
        return None
    return {name.strip().lower() for name in raw.split(",") if name.strip()}


def _model_path() -> Path:
    settings = get_settings()
    if settings.YOLO_MODEL_PATH:
        return Path(settings.YOLO_MODEL_PATH).expanduser()

    configured = settings.YOLO_MODEL_NAME.strip()
    path = Path(configured).expanduser()
    if path.is_absolute() or path.parent != Path("."):
        return path
    return AI_MODEL_DIR / configured


def _load() -> None:
    global _model
    if _model is not None:
        return
    with _load_lock:
        if _model is not None:
            return
        from ultralytics import YOLO

        path = _model_path()
        path.parent.mkdir(parents=True, exist_ok=True)
        _model = YOLO(str(path))


def _allowed_class_ids(target_classes: set[str] | None) -> list[int] | None:
    if target_classes is None or _model is None:
        return None
    ids = [
        class_id
        for class_id, name in _model.names.items()
        if name.lower() in target_classes
    ]
    return ids


def decode_frame(frame: str) -> np.ndarray | None:
    """Decode base64 JPEG/PNG data URL or raw base64 to BGR image."""
    try:
        if "," in frame and frame.startswith("data:"):
            frame = frame.split(",", 1)[1]
        data = base64.b64decode(frame, validate=True)
        arr = np.frombuffer(data, dtype=np.uint8)
        img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        return img
    except Exception:
        return None


def _empty_result() -> dict[str, Any]:
    return {"detections": [], "annotated_jpeg": None}


def detect(image_bgr: np.ndarray | None) -> dict[str, Any]:
    """Run YOLOv8 inference and return detections plus an annotated JPEG.

    Returns ``{"detections": [{class_name, class_id, confidence, bbox,
    is_monitored}], "annotated_jpeg": bytes | None}``.
    """
    if image_bgr is None or image_bgr.size == 0 or image_bgr.ndim != 3:
        return _empty_result()

    _load()
    assert _model is not None

    settings = get_settings()
    target_classes = _target_classes()
    allowed_ids = _allowed_class_ids(target_classes)
    if target_classes is not None and not allowed_ids:
        return _empty_result()

    kwargs: dict[str, Any] = {
        "conf": settings.YOLO_CONFIDENCE_THRESHOLD,
        "device": settings.YOLO_DEVICE,
        "imgsz": settings.YOLO_IMGSZ,
        "verbose": False,
    }
    if allowed_ids is not None:
        kwargs["classes"] = allowed_ids

    with _infer_lock:
        results = _model.predict(image_bgr, **kwargs)[0]

    detections = []
    names = results.names
    if results.boxes is not None:
        for box in results.boxes:
            cls_id = int(box.cls[0])
            cls_name = names.get(cls_id, str(cls_id))
            normalized = cls_name.lower()
            if target_classes is not None and normalized not in target_classes:
                continue
            x1, y1, x2, y2 = [float(v) for v in box.xyxy[0]]
            detections.append(
                {
                    "class_name": cls_name,
                    "class_id": cls_id,
                    "confidence": round(float(box.conf[0]), 4),
                    "bbox": [round(x1, 1), round(y1, 1), round(x2, 1), round(y2, 1)],
                    "is_monitored": normalized in MONITORED_CLASSES,
                }
            )

    annotated = None
    try:
        ann = results.plot()  # BGR with boxes/labels
        ok, buf = cv2.imencode(".jpg", ann, [cv2.IMWRITE_JPEG_QUALITY, 85])
        if ok:
            annotated = buf.tobytes()
    except Exception:
        pass

    return {"detections": detections, "annotated_jpeg": annotated}


def summarize(detections: list[dict[str, Any]]) -> dict[str, Any]:
    phones = [d for d in detections if d["class_name"] == "cell phone"]
    persons = [d for d in detections if d["class_name"] == "person"]
    return {
        "mobile_phone_count": len(phones),
        "person_count": len(persons),
        "detection_count": len(detections),
        "classes": sorted({d["class_name"] for d in detections}),
        "max_phone_confidence": max((d["confidence"] for d in phones), default=0.0),
        "max_person_confidence": max((d["confidence"] for d in persons), default=0.0),
    }


def model_info() -> dict[str, Any]:
    settings = get_settings()
    target_classes = _target_classes()
    return {
        "model_name": settings.YOLO_MODEL_NAME,
        "model_path": str(_model_path()),
        "confidence_threshold": settings.YOLO_CONFIDENCE_THRESHOLD,
        "target_classes": "all" if target_classes is None else sorted(target_classes),
        "monitored_classes": sorted(MONITORED_CLASSES),
        "device": settings.YOLO_DEVICE,
        "imgsz": settings.YOLO_IMGSZ,
    }
