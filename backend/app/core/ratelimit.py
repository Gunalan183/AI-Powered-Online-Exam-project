"""Simple in-memory per-IP rate limiter.

Sliding-window counters keyed by client IP. Suitable for a single-process
deployment; swap for Redis-backed limiting if the API is scaled horizontally.
"""

import time
from collections import defaultdict, deque

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse


class RateLimiter:
    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def allow(self, key: str, limit: int, window_seconds: int) -> bool:
        now = time.monotonic()
        hits = self._hits[key]
        cutoff = now - window_seconds
        while hits and hits[0] <= cutoff:
            hits.popleft()
        if len(hits) >= limit:
            return False
        hits.append(now)
        return True


_limiter = RateLimiter()

# Auth endpoints get a stricter per-path limit to slow credential attacks.
_AUTH_PATHS = ("/api/auth/login", "/api/auth/register", "/api/auth/forgot-password")


class RateLimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        from app.core.config import get_settings

        settings = get_settings()
        path = request.url.path
        if (
            not settings.RATE_LIMIT_ENABLED
            or request.method == "OPTIONS"
            or not path.startswith("/api")
        ):
            return await call_next(request)

        client = request.client.host if request.client else "unknown"
        if any(path.startswith(prefix) for prefix in _AUTH_PATHS):
            key = f"{client}:{path}"
            limit = settings.AUTH_RATE_LIMIT_REQUESTS
        else:
            key = f"{client}:api"
            limit = settings.RATE_LIMIT_REQUESTS

        if not _limiter.allow(key, limit, settings.RATE_LIMIT_WINDOW_SECONDS):
            return JSONResponse(
                status_code=429,
                content={"detail": "Too many requests. Please slow down and try again."},
            )

        return await call_next(request)
