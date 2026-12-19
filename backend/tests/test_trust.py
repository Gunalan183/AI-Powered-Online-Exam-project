import pytest

from app.services.trust import (
    DEFAULT_PENALTY_WEIGHTS,
    initial_trust_score,
    penalty_weights,
    risk_level,
)


def test_penalty_weights_cover_all_event_types():
    weights = penalty_weights()
    for event_type in DEFAULT_PENALTY_WEIGHTS:
        assert event_type in weights
        assert weights[event_type] >= 0


def test_penalty_weights_match_defaults_without_env_override():
    weights = penalty_weights()
    for event_type, default in DEFAULT_PENALTY_WEIGHTS.items():
        assert weights[event_type] == pytest.approx(default)


def test_risk_level_bands():
    assert risk_level(100) == "LOW"
    assert risk_level(80) == "LOW"
    assert risk_level(79.9) == "MODERATE"
    assert risk_level(50) == "MODERATE"
    assert risk_level(49.9) == "HIGH"
    assert risk_level(0) == "HIGH"


def test_initial_trust_score_is_100():
    ts = initial_trust_score("attempt123")
    assert ts["attempt_id"] == "attempt123"
    assert ts["initial_score"] == 100.0
    assert ts["final_score"] == 100.0
    assert ts["penalty_points"] == 0.0
    assert ts["risk_level"] == "LOW"
