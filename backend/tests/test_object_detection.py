import base64

import cv2
import numpy as np
import pytest

from app.ai.object_detection import service as obj


def _det(class_name, confidence, is_monitored=True):
    return {
        "class_name": class_name,
        "confidence": confidence,
        "bbox": [0, 0, 10, 10],
        "is_monitored": is_monitored,
    }


def test_summarize_counts_monitored_classes():
    detections = [
        _det("person", 0.9),
        _det("person", 0.8),
        _det("cell phone", 0.7),
        _det("chair", 0.6, is_monitored=False),
    ]
    s = obj.summarize(detections)
    assert s["person_count"] == 2
    assert s["mobile_phone_count"] == 1
    assert s["detection_count"] == 4
    assert s["max_phone_confidence"] == pytest.approx(0.7)
    assert s["max_person_confidence"] == pytest.approx(0.9)
    assert set(s["classes"]) == {"person", "cell phone", "chair"}


def test_summarize_empty():
    s = obj.summarize([])
    assert s["detection_count"] == 0
    assert s["mobile_phone_count"] == 0
    assert s["max_phone_confidence"] == 0.0


def test_decode_frame_rejects_invalid():
    assert obj.decode_frame("not-a-data-url!!!") is None
    assert obj.decode_frame("") is None


def test_decode_frame_accepts_jpeg_data_url():
    img = np.zeros((32, 32, 3), dtype=np.uint8)
    ok, buf = cv2.imencode(".jpg", img)
    assert ok
    data_url = "data:image/jpeg;base64," + base64.b64encode(buf.tobytes()).decode()
    decoded = obj.decode_frame(data_url)
    assert decoded is not None
    assert decoded.shape == (32, 32, 3)
