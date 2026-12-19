from pymongo import MongoClient
from pymongo.database import Database

from app.core.config import get_settings

_client: MongoClient | None = None
_db: Database | None = None


def get_client() -> MongoClient:
    global _client
    if _client is None:
        settings = get_settings()
        _client = MongoClient(
            settings.MONGODB_URI,
            serverSelectionTimeoutMS=5000,
            tz_aware=True,
        )
    return _client


def get_db() -> Database:
    global _db
    if _db is None:
        _db = get_client()[get_settings().MONGODB_DB_NAME]
    return _db


def ping() -> bool:
    try:
        get_client().admin.command("ping")
        return True
    except Exception:
        return False
