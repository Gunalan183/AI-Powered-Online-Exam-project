"""Admin platform settings — trust engine, detection toggles, risk thresholds."""

from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.api.deps import require_role
from app.database.connection import ping, get_db
from app.services import platform_settings
from app.services.trust import DEFAULT_PENALTY_WEIGHTS, penalty_weights, score_cooldown_seconds

router = APIRouter(prefix="/settings", tags=["settings"])

KNOWN_EVENT_TYPES = sorted(DEFAULT_PENALTY_WEIGHTS.keys())


class SettingsUpdate(BaseModel):
    trust_cooldown_seconds: int | None = Field(default=None, ge=0, le=3600)
    risk_thresholds: dict[str, float] | None = None
    penalty_weights: dict[str, float] | None = None
    disabled_event_types: list[str] | None = None


def _system_info() -> dict[str, Any]:
    db = get_db()
    return {
        "app_name": "AI-Powered Examination System",
        "database": "connected" if ping() else "unreachable",
        "users": db["users"].count_documents({}),
        "exams": db["examinations"].count_documents({}),
        "attempts": db["examination_attempts"].count_documents({}),
        "events": db["suspicious_events"].count_documents({}),
    }


def _merged_config() -> dict[str, Any]:
    overrides = platform_settings.get_overrides()
    return {
        "trust_cooldown_seconds": score_cooldown_seconds(),
        "risk_thresholds": platform_settings.risk_thresholds(),
        "penalty_weights": penalty_weights(),
        "disabled_event_types": overrides["disabled_event_types"],
        "known_event_types": KNOWN_EVENT_TYPES,
        "defaults": {
            "trust_cooldown_seconds": None,  # resolved client-side via env note
            "penalty_weights": DEFAULT_PENALTY_WEIGHTS,
            "risk_thresholds": platform_settings.DEFAULT_RISK_THRESHOLDS,
        },
        "updated_at": overrides["updated_at"],
        "updated_by": overrides["updated_by"],
        "system": _system_info(),
    }


@router.get("")
def get_settings(user: dict = Depends(require_role("admin"))):
    return _merged_config()


@router.put("")
def update_settings(payload: SettingsUpdate, user: dict = Depends(require_role("admin"))):
    if payload.risk_thresholds is not None:
        rt = payload.risk_thresholds
        for key in ("moderate_min", "low_min"):
            if key in rt and not (0 <= rt[key] <= 100):
                raise HTTPException(status_code=400, detail=f"{key} must be between 0 and 100")
        # Keep ordering sane: moderate_min should be below low_min
        if "moderate_min" in rt and "low_min" in rt and rt["moderate_min"] >= rt["low_min"]:
            raise HTTPException(status_code=400, detail="moderate_min must be lower than low_min")

    if payload.penalty_weights is not None:
        bad = [k for k in payload.penalty_weights if k not in DEFAULT_PENALTY_WEIGHTS]
        if bad:
            raise HTTPException(status_code=400, detail=f"Unknown event types: {', '.join(bad)}")
        for k, v in payload.penalty_weights.items():
            if not (0 <= v <= 100):
                raise HTTPException(status_code=400, detail=f"Penalty for {k} must be between 0 and 100")

    if payload.disabled_event_types is not None:
        bad = [k for k in payload.disabled_event_types if k not in KNOWN_EVENT_TYPES]
        if bad:
            raise HTTPException(status_code=400, detail=f"Unknown event types: {', '.join(bad)}")

    platform_settings.save_overrides(
        {
            "trust_cooldown_seconds": payload.trust_cooldown_seconds,
            "risk_thresholds": payload.risk_thresholds,
            "penalty_weights": payload.penalty_weights,
            "disabled_event_types": payload.disabled_event_types,
        },
        updated_by=user.get("email") or user.get("id", "admin"),
    )
    return _merged_config()


@router.delete("")
def reset_settings(user: dict = Depends(require_role("admin"))):
    """Clear all overrides — env defaults apply again."""
    platform_settings.clear_overrides()
    return _merged_config()
