"""State-machine tests for gaze/head tracking (no MediaPipe inference needed)."""

from datetime import datetime, timedelta, timezone

from app.ai.gaze_tracking import service as gaze


def _analysis(offset_x=0.0, yaw=0.0, pitch=0.0, status="ok", eyes_open=True):
    return {
        "status": status,
        "face_count": 1 if status == "ok" else 0,
        "ear_avg": 0.3,
        "eyes_open": eyes_open,
        "gaze_offset_x": offset_x,
        "gaze_offset_y": 0.0,
        "landmark_count": 478 if status == "ok" else 0,
        "head_pose": {"yaw": yaw, "pitch": pitch, "roll": 0.0},
    }


def _calibrate(attempt, base_time):
    for i in range(5):
        result = gaze.evaluate_tracking_state(
            attempt, _analysis(), now=base_time + timedelta(seconds=i)
        )
        attempt["gaze_tracking"] = result["state"]
    return attempt


def test_calibration_then_gaze_deviation_event():
    now = datetime.now(timezone.utc)
    attempt = _calibrate({}, now)
    assert attempt["gaze_tracking"]["baseline_ready"] is True

    fired = []
    for i in range(4):
        result = gaze.evaluate_tracking_state(
            attempt, _analysis(offset_x=0.6), now=now + timedelta(seconds=10 + i)
        )
        attempt["gaze_tracking"] = result["state"]
        fired.extend(e["event_type"] for e in result["events"])

    assert "REPEATED_GAZE_DEVIATION" in fired
    # Cooldown prevents repeated events for the same continuous deviation
    assert fired.count("REPEATED_GAZE_DEVIATION") == 1


def test_small_deviation_does_not_fire():
    now = datetime.now(timezone.utc)
    attempt = _calibrate({}, now)
    for i in range(4):
        result = gaze.evaluate_tracking_state(
            attempt, _analysis(offset_x=0.02), now=now + timedelta(seconds=10 + i)
        )
        attempt["gaze_tracking"] = result["state"]
    assert result["state"]["consecutive_gaze_deviation"] == 0


def test_head_turn_fires_during_calibration():
    """Head-turn detection must not depend on a completed gaze baseline."""
    now = datetime.now(timezone.utc)
    attempt = {}
    fired = []
    for i in range(4):
        result = gaze.evaluate_tracking_state(
            attempt, _analysis(yaw=45.0), now=now + timedelta(seconds=i)
        )
        attempt["gaze_tracking"] = result["state"]
        fired.extend(e["event_type"] for e in result["events"])
    assert "EXCESSIVE_HEAD_TURN" in fired


def test_no_face_records_landmark_failure_when_reference_face_exists():
    now = datetime.now(timezone.utc)
    attempt = {}
    result = gaze.evaluate_tracking_state(
        attempt,
        {"status": "no_face", "face_count": 0},
        reference_face_count=1,
        now=now,
    )
    assert [e["event_type"] for e in result["events"]] == ["LANDMARK_TRACKING_FAILURE"]


def test_no_face_without_reference_face_is_silent():
    now = datetime.now(timezone.utc)
    attempt = {}
    result = gaze.evaluate_tracking_state(
        attempt,
        {"status": "no_face", "face_count": 0},
        reference_face_count=0,
        now=now,
    )
    assert result["events"] == []


def test_unestimated_gaze_never_completes_baseline():
    """Frames without iris samples keep the attempt in calibration."""
    now = datetime.now(timezone.utc)
    attempt = {}
    analysis = _analysis()
    analysis["gaze_offset_x"] = None  # iris rejected / unavailable
    for i in range(8):
        result = gaze.evaluate_tracking_state(
            attempt, analysis, now=now + timedelta(seconds=i)
        )
        attempt["gaze_tracking"] = result["state"]
    assert attempt["gaze_tracking"]["baseline_ready"] is False
    assert attempt["gaze_tracking"]["status"] == "calibrating"
