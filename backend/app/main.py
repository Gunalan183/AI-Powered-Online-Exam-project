from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import attempts, consent, exams, face, monitoring, notifications, results
from app.api.settings import router as settings_router
from app.api.auth import router as auth_router, users_router
from app.api.health import router as health_router
from app.core.config import get_settings
from app.core.errors import configure_logging, register_exception_handlers
from app.core.ratelimit import RateLimitMiddleware


def create_app() -> FastAPI:
    settings = get_settings()
    configure_logging()

    app = FastAPI(
        title=settings.APP_NAME,
        version="0.1.0",
        docs_url="/docs" if settings.ENVIRONMENT != "production" else None,
        redoc_url=None,
    )

    app.add_middleware(RateLimitMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_exception_handlers(app)

    @app.on_event("startup")
    def ensure_indexes() -> None:
        from app.database.connection import get_db
        from app.database.indexes import ensure_indexes as create_all_indexes

        create_all_indexes(get_db())

    app.include_router(health_router, prefix="/api")
    app.include_router(auth_router, prefix="/api")
    app.include_router(users_router, prefix="/api")
    app.include_router(exams.router, prefix="/api")
    app.include_router(attempts.router, prefix="/api")
    app.include_router(monitoring.router, prefix="/api")
    app.include_router(results.router, prefix="/api")
    app.include_router(notifications.router, prefix="/api")
    app.include_router(face.router, prefix="/api")
    app.include_router(consent.router, prefix="/api")
    app.include_router(settings_router, prefix="/api")

    @app.get("/")
    def root() -> dict:
        return {"app": settings.APP_NAME, "docs": "/docs", "health": "/health"}

    return app


app = create_app()
