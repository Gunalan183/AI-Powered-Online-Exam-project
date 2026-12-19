from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env", env_file_encoding="utf-8", extra="ignore"
    )

    APP_NAME: str = "AI-Powered Examination System"
    ENVIRONMENT: str = "development"
    SECRET_KEY: str = "change-me-to-a-long-random-string"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    BACKEND_HOST: str = "0.0.0.0"
    BACKEND_PORT: int = 8000

    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    MONGODB_URI: str = "mongodb://localhost:27017"
    MONGODB_DB_NAME: str = "ai_exam_system"

    YOLO_MODEL_NAME: str = "yolov8n.pt"
    YOLO_MODEL_PATH: str = ""
    YOLO_CONFIDENCE_THRESHOLD: float = 0.50
    YOLO_TARGET_CLASSES: str = "*"
    YOLO_DEVICE: str = "cpu"
    YOLO_IMGSZ: int = 640

    FACE_LANDMARKER_MODEL_NAME: str = "face_landmarker.task"
    FACE_LANDMARKER_MODEL_PATH: str = ""
    FACE_LANDMARKER_MIN_CONFIDENCE: float = 0.5
    GAZE_NUM_FACES: int = 2
    GAZE_DEVIATION_THRESHOLD: float = 0.18
    GAZE_CONSECUTIVE_FRAMES: int = 2
    GAZE_CALIBRATION_SAMPLES: int = 5
    GAZE_CALIBRATION_MAX_YAW_DEG: float = 15.0
    GAZE_CALIBRATION_MAX_PITCH_DEG: float = 25.0
    GAZE_EVENT_COOLDOWN_SECONDS: int = 60
    HEAD_TURN_THRESHOLD_DEG: float = 25.0
    HEAD_TURN_CONSECUTIVE_FRAMES: int = 2
    HEAD_TURN_EVENT_COOLDOWN_SECONDS: int = 60
    EYE_ASPECT_RATIO_BLINK_THRESHOLD: float = 0.18
    LANDMARK_FAILURE_COOLDOWN_SECONDS: int = 120

    # Trust score engine — configurable penalty weights (points per validated event)
    TRUST_PENALTY_MOBILE_PHONE_DETECTED: float = 20.0
    TRUST_PENALTY_MULTIPLE_FACES_DETECTED: float = 25.0
    TRUST_PENALTY_MULTIPLE_PERSONS_DETECTED: float = 25.0
    TRUST_PENALTY_FACE_IDENTITY_MISMATCH: float = 30.0
    TRUST_PENALTY_REPEATED_GAZE_DEVIATION: float = 5.0
    TRUST_PENALTY_EXCESSIVE_HEAD_TURN: float = 8.0
    TRUST_PENALTY_REPEATED_HEAD_MOVEMENT: float = 5.0
    TRUST_PENALTY_BROWSER_TAB_SWITCH: float = 5.0
    TRUST_PENALTY_FACE_DISAPPEARED: float = 10.0
    TRUST_PENALTY_FACE_NOT_VISIBLE: float = 10.0
    TRUST_PENALTY_LANDMARK_TRACKING_FAILURE: float = 3.0
    TRUST_SCORE_COOLDOWN_SECONDS: int = 60
    CLIENT_EVENT_COOLDOWN_SECONDS: int = 30

    # Rate limiting (in-memory, per client IP)
    RATE_LIMIT_ENABLED: bool = True
    RATE_LIMIT_REQUESTS: int = 300
    RATE_LIMIT_WINDOW_SECONDS: int = 60
    AUTH_RATE_LIMIT_REQUESTS: int = 10

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
