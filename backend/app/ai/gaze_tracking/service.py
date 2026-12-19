"""MediaPipe FaceLandmarker-based gaze and head-pose tracking.

This module estimates approximate horizontal/vertical gaze from iris landmarks,
computes eye aspect ratio for eye-openness checks, and estimates head pose from
MediaPipe's facial transformation matrix. It is intentionally conservative:
precise eye tracking, and events require consecutive frames plus a calibrated
per-attempt baseline.
"""

import math
import statistics
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import cv2
import numpy as np

from app.core.config import get_settings

PROJECT_ROOT = Path(__file__).resolve().parents[4]
AI_MODEL_DIR = PROJECT_ROOT / "ai_models"

# MediaPipe FaceMesh / FaceLandmarker landmark indices.
EAR_LEFT = [33, 160, 158, 133, 153, 144]
EAR_RIGHT = [362, 385, 387, 263, 373, 380]
# Eye contours follow the MediaPipe FaceLandmarker canonical ordering; each iris
# cluster (468-472 / 473-477) is paired with the eye contour on the same side.
EYE_GAZE = {
    "right": {
        "corners": (33, 133),
        "iris": 468,
        "contour": [33, 7, 163, 144, 145, 153, 154, 155, 133, 246, 161, 160, 159, 158, 157, 173],
    },
    "left": {
        "corners": (263, 362),
        "iris": 473,
        "contour": [263, 249, 390, 373, 374, 380, 381, 382, 362, 466, 388, 387, 386, 385, 384, 398],
    },
}
_landmarker = None
_load_lock = threading.Lock()
_infer_lock = threading.Lock()


def _model_path() -> Path:
    settings = get_settings()
    if settings.FACE_LANDMARKER_MODEL_PATH:
        return Path(settings.FACE_LANDMARKER_MODEL_PATH).expanduser()
    configured = settings.FACE_LANDMARKER_MODEL_NAME.strip()
    path = Path(configured).expanduser()
    if path.is_absolute() or path.parent != Path("."):
        return path
    return AI_MODEL_DIR / configured


def _load() -> None:
    global _landmarker
    if _landmarker is not None:
        return
    with _load_lock:
        if _landmarker is not None:
            return
        from mediapipe.tasks.python import vision
        from mediapipe.tasks.python.core import base_options

        path = _model_path()
        if not path.exists():
            raise FileNotFoundError(f"Face landmarker model not found: {path}")
        options = vision.FaceLandmarkerOptions(
            base_options=base_options.BaseOptions(model_asset_path=str(path)),
            running_mode=vision.RunningMode.IMAGE,
            num_faces=get_settings().GAZE_NUM_FACES,
            min_face_detection_confidence=get_settings().FACE_LANDMARKER_MIN_CONFIDENCE,
            min_face_presence_confidence=get_settings().FACE_LANDMARKER_MIN_CONFIDENCE,
            min_tracking_confidence=get_settings().FACE_LANDMARKER_MIN_CONFIDENCE,
            output_face_blendshapes=False,
            output_facial_transformation_matrixes=True,
        )
        _landmarker = vision.FaceLandmarker.create_from_options(options)


def _dist(a: Any, b: Any) -> float:
    return math.hypot(a.x - b.x, a.y - b.y)


def _ear(landmarks: list[Any], indices: list[int]) -> float | None:
    try:
        pts = [landmarks[i] for i in indices]
    except Exception:
        return None
    vertical = _dist(pts[1], pts[5]) + _dist(pts[2], pts[4])
    horizontal = _dist(pts[0], pts[3])
    if horizontal <= 1e-6:
        return None
    return vertical / (2.0 * horizontal)


def _gaze_offsets(landmarks: list[Any]) -> dict[str, Any]:
    """Estimate horizontal/vertical gaze offset per eye from iris landmarks.

    The iris refinement can emit implausible points on profile/small faces, so a
    sample is only kept when the iris centre falls inside the eye contour's
    bounding box (expanded by half its size on each axis).
    """
    offsets_x: list[float] = []
    offsets_y: list[float] = []
    for cfg in EYE_GAZE.values():
        try:
            contour = [landmarks[i] for i in cfg["contour"]]
            iris = landmarks[cfg["iris"]]
        except Exception:
            continue
        xs = [p.x for p in contour]
        ys = [p.y for p in contour]
        x_min, x_max = min(xs), max(xs)
        y_min, y_max = min(ys), max(ys)
        width = x_max - x_min
        height = y_max - y_min
        if width <= 1e-5 or height <= 1e-5:
            continue
        # Reject iris points that land outside the plausible eye region.
        if not (
            x_min - 0.5 * width <= iris.x <= x_max + 0.5 * width
            and y_min - 0.5 * height <= iris.y <= y_max + 0.5 * height
        ):
            continue
        center_x = (x_min + x_max) / 2.0
        center_y = (y_min + y_max) / 2.0
        offsets_x.append((iris.x - center_x) / width)
        offsets_y.append((iris.y - center_y) / height)
    return {
        "gaze_offset_x": round(float(np.mean(offsets_x)), 5) if offsets_x else None,
        "gaze_offset_y": round(float(np.mean(offsets_y)), 5) if offsets_y else None,
        "gaze_samples": len(offsets_x),
    }


def _head_pose_from_matrix(matrix: Any) -> dict[str, float] | None:
    """Convert MediaPipe's facial transformation matrix rotation to Euler angles."""
    try:
        transform = np.asarray(matrix, dtype=np.float64)
        rot = transform[:3, :3]
        if rot.shape != (3, 3):
            return None
        sy = math.sqrt(rot[0, 0] ** 2 + rot[1, 0] ** 2)
        if sy > 1e-6:
            pitch = math.degrees(math.atan2(rot[2, 1], rot[2, 2]))
            yaw = math.degrees(math.atan2(-rot[2, 0], sy))
            roll = math.degrees(math.atan2(rot[1, 0], rot[0, 0]))
        else:
            pitch = math.degrees(math.atan2(-rot[1, 2], rot[1, 1]))
            yaw = math.degrees(math.atan2(-rot[2, 0], sy))
            roll = 0.0
        return {"yaw": round(yaw, 2), "pitch": round(pitch, 2), "roll": round(roll, 2)}
    except Exception:
        return None


def _base_result(status: str, face_count: int = 0) -> dict[str, Any]:
    return {
        "status": status,
        "face_count": face_count,
        "landmark_count": 0,
        "ear_left": None,
        "ear_right": None,
        "ear_avg": None,
        "eyes_open": False,
        "gaze_offset_x": None,
        "gaze_offset_y": None,
        "gaze_samples": 0,
        "gaze_estimated": False,
        "head_pose": None,
    }


def analyze_frame(image_bgr: np.ndarray | None) -> dict[str, Any]:
    """Run MediaPipe FaceLandmarker on one BGR frame."""
    if image_bgr is None or image_bgr.size == 0 or image_bgr.ndim != 3:
        return _base_result("invalid_image")
    try:
        _load()
        assert _landmarker is not None
        from mediapipe.tasks.python.vision.core import image as image_lib

        rgb = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2RGB)
        mp_image = image_lib.Image(image_lib.ImageFormat.SRGB, rgb)
        with _infer_lock:
            result = _landmarker.detect(mp_image)

        faces = result.face_landmarks or []
        face_count = len(faces)
        if face_count == 0:
            return _base_result("no_face")
        if face_count > 1:
            return _base_result("multiple_faces", face_count)

        landmarks = faces[0]
        ear_left = _ear(landmarks, EAR_LEFT)
        ear_right = _ear(landmarks, EAR_RIGHT)
        ear_values = [v for v in (ear_left, ear_right) if v is not None]
        ear_avg = float(np.mean(ear_values)) if ear_values else None
        gaze = _gaze_offsets(landmarks)
        transforms = getattr(result, "facial_transformation_matrixes", None) or []
        head_pose = _head_pose_from_matrix(transforms[0] if transforms else None)
        settings = get_settings()

        out = _base_result("ok", face_count)
        out.update(
            {
                "landmark_count": len(landmarks),
                "ear_left": round(ear_left, 4) if ear_left is not None else None,
                "ear_right": round(ear_right, 4) if ear_right is not None else None,
                "ear_avg": round(ear_avg, 4) if ear_avg is not None else None,
                "eyes_open": bool(
                    ear_avg is not None
                    and ear_avg >= settings.EYE_ASPECT_RATIO_BLINK_THRESHOLD
                ),
                "gaze_offset_x": gaze["gaze_offset_x"],
                "gaze_offset_y": gaze["gaze_offset_y"],
                "gaze_samples": gaze["gaze_samples"],
                "gaze_estimated": gaze["gaze_offset_x"] is not None,
                "head_pose": head_pose,
            }
        )
        return out
    except Exception as exc:
        out = _base_result("tracking_failure")
        out["error"] = str(exc)[:200]
        return out


def _aware(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _seconds_since(last: datetime | None, now: datetime) -> float:
    last = _aware(last)
    if last is None:
        return float("inf")
    return (now - last).total_seconds()


def _initial_state() -> dict[str, Any]:
    return {
        "status": "uninitialized",
        "baseline_ready": False,
        "baseline": {"gaze_offset_x": None, "ear_avg": None},
        "baseline_samples": {"gaze_offset_x": [], "ear_avg": []},
        "consecutive_gaze_deviation": 0,
        "consecutive_head_turn": 0,
        "last_gaze_event_at": None,
        "last_head_event_at": None,
        "last_landmark_event_at": None,
        "last_analysis_at": None,
        "last_metrics": {},
    }


def evaluate_tracking_state(
    attempt: dict[str, Any],
    analysis: dict[str, Any],
    reference_face_count: int | None = None,
    now: datetime | None = None,
) -> dict[str, Any]:
    """Update per-attempt gaze/head state and return suspicious-event candidates."""
    settings = get_settings()
    now = _aware(now) or datetime.now(timezone.utc)
    prev = attempt.get("gaze_tracking") if isinstance(attempt, dict) else None
    state = _initial_state()
    if isinstance(prev, dict):
        state.update({k: v for k, v in prev.items() if k in state})
        if isinstance(prev.get("baseline"), dict):
            state["baseline"].update(prev["baseline"])
        if isinstance(prev.get("baseline_samples"), dict):
            state["baseline_samples"].update(prev["baseline_samples"])

    status = analysis.get("status", "unknown")
    state["status"] = status
    state["last_analysis_at"] = now
    state["last_metrics"] = {
        "ear_avg": analysis.get("ear_avg"),
        "gaze_offset_x": analysis.get("gaze_offset_x"),
        "gaze_offset_y": analysis.get("gaze_offset_y"),
        "head_pose": analysis.get("head_pose"),
        "landmark_count": analysis.get("landmark_count"),
        "eyes_open": analysis.get("eyes_open"),
    }

    events: list[dict[str, Any]] = []
    ref_faces = reference_face_count if reference_face_count is not None else analysis.get("face_count", 0)

    if status != "ok":
        state["consecutive_gaze_deviation"] = 0
        state["consecutive_head_turn"] = 0
        if ref_faces and ref_faces > 0 and status in {"no_face", "tracking_failure", "invalid_image"}:
            if _seconds_since(state.get("last_landmark_event_at"), now) >= settings.LANDMARK_FAILURE_COOLDOWN_SECONDS:
                state["last_landmark_event_at"] = now
                events.append(
                    {
                        "event_type": "LANDMARK_TRACKING_FAILURE",
                        "severity": "LOW",
                        "confidence": 0.65,
                        "cooldown_seconds": settings.LANDMARK_FAILURE_COOLDOWN_SECONDS,
                        "metadata": {
                            "gaze_status": status,
                            "reference_face_count": ref_faces,
                            "error": analysis.get("error"),
                        },
                    }
                )
        return {"state": state, "events": events}

    offset_x = analysis.get("gaze_offset_x")
    ear_avg = analysis.get("ear_avg")
    head_pose = analysis.get("head_pose") or {}
    yaw = head_pose.get("yaw")
    pitch = head_pose.get("pitch")

    # Head-turn tracking does not depend on the gaze baseline, so it runs for
    # every well-formed frame — including the calibration window.
    state["consecutive_head_turn"] = (
        state.get("consecutive_head_turn", 0) + 1
        if yaw is not None and abs(float(yaw)) > settings.HEAD_TURN_THRESHOLD_DEG
        else 0
    )
    if (
        state["consecutive_head_turn"] >= settings.HEAD_TURN_CONSECUTIVE_FRAMES
        and _seconds_since(state.get("last_head_event_at"), now) >= settings.HEAD_TURN_EVENT_COOLDOWN_SECONDS
    ):
        state["last_head_event_at"] = now
        events.append(
            {
                "event_type": "EXCESSIVE_HEAD_TURN",
                "severity": "MEDIUM",
                "confidence": round(min(0.95, 0.65 + 0.01 * abs(float(yaw or 0.0))), 4),
                "cooldown_seconds": settings.HEAD_TURN_EVENT_COOLDOWN_SECONDS,
                "metadata": {
                    "yaw": yaw,
                    "pitch": pitch,
                    "roll": head_pose.get("roll"),
                    "threshold_deg": settings.HEAD_TURN_THRESHOLD_DEG,
                    "consecutive_frames": state["consecutive_head_turn"],
                },
            }
        )

    calibration_ok = (
        analysis.get("eyes_open")
        and offset_x is not None
        and ear_avg is not None
        and yaw is not None
        and abs(yaw) <= settings.GAZE_CALIBRATION_MAX_YAW_DEG
        and abs(pitch or 0.0) <= settings.GAZE_CALIBRATION_MAX_PITCH_DEG
    )

    if not state["baseline_ready"]:
        state["consecutive_gaze_deviation"] = 0
        if calibration_ok:
            samples = state["baseline_samples"]
            samples["gaze_offset_x"].append(float(offset_x))
            samples["ear_avg"].append(float(ear_avg))
            samples["gaze_offset_x"] = samples["gaze_offset_x"][-settings.GAZE_CALIBRATION_SAMPLES :]
            samples["ear_avg"] = samples["ear_avg"][-settings.GAZE_CALIBRATION_SAMPLES :]
            if len(samples["gaze_offset_x"]) >= settings.GAZE_CALIBRATION_SAMPLES:
                state["baseline"] = {
                    "gaze_offset_x": round(float(statistics.median(samples["gaze_offset_x"])), 5),
                    "ear_avg": round(float(statistics.median(samples["ear_avg"])), 4),
                }
                state["baseline_ready"] = True
                state["baseline_samples"] = {"gaze_offset_x": [], "ear_avg": []}
                state["status"] = "calibrated"
            else:
                state["status"] = "calibrating"
        else:
            state["status"] = "calibrating"
        return {"state": state, "events": events}

    state["status"] = "ok"
    baseline_offset = state["baseline"].get("gaze_offset_x")
    gaze_deviation = abs(float(offset_x) - float(baseline_offset)) if offset_x is not None and baseline_offset is not None else 0.0
    gaze_delta = (float(offset_x) - float(baseline_offset)) if offset_x is not None and baseline_offset is not None else 0.0

    if gaze_deviation > settings.GAZE_DEVIATION_THRESHOLD:
        state["consecutive_gaze_deviation"] += 1
    else:
        state["consecutive_gaze_deviation"] = 0

    if (
        state["consecutive_gaze_deviation"] >= settings.GAZE_CONSECUTIVE_FRAMES
        and _seconds_since(state.get("last_gaze_event_at"), now) >= settings.GAZE_EVENT_COOLDOWN_SECONDS
    ):
        state["last_gaze_event_at"] = now
        direction = "left" if gaze_delta < 0 else "right"
        events.append(
            {
                "event_type": "REPEATED_GAZE_DEVIATION",
                "severity": "MEDIUM",
                "confidence": round(min(0.95, 0.65 + 0.1 * state["consecutive_gaze_deviation"]), 4),
                "cooldown_seconds": settings.GAZE_EVENT_COOLDOWN_SECONDS,
                "metadata": {
                    "estimated": True,
                    "gaze_offset_x": offset_x,
                    "baseline_gaze_offset_x": baseline_offset,
                    "deviation": round(gaze_deviation, 4),
                    "direction": direction,
                    "consecutive_frames": state["consecutive_gaze_deviation"],
                    "head_pose": head_pose,
                },
            }
        )

    return {"state": state, "events": events}


def model_info() -> dict[str, Any]:
    settings = get_settings()
    path = _model_path()
    return {
        "model_name": settings.FACE_LANDMARKER_MODEL_NAME,
        "model_path": str(path),
        "model_available": path.exists(),
        "num_faces": settings.GAZE_NUM_FACES,
        "gaze_deviation_threshold": settings.GAZE_DEVIATION_THRESHOLD,
        "head_turn_threshold_deg": settings.HEAD_TURN_THRESHOLD_DEG,
    }
