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

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
