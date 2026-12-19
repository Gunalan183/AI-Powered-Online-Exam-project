"""Route-registration smoke tests (no database access)."""

from app.main import app


def _all_paths() -> set[str]:
    paths = set()

    def walk(routes):
        for r in routes:
            p = getattr(r, "path", None)
            if p:
                paths.add(p)
            inner = getattr(r, "original_router", None)
            if inner is not None:
                walk(inner.routes)
            sub = getattr(r, "routes", None)
            if sub:
                walk(sub)

    walk(app.routes)
    return paths


def test_phase9_and_10_routes_registered():
    paths = _all_paths()
    expected = {
        "/api/monitoring/ws/{exam_id}",
        "/api/monitoring/admin/analytics",
        "/api/monitoring/attempts/{attempt_id}/client-event",
        "/api/monitoring/attempts/{attempt_id}/trust-summary",
        "/api/consent",
        "/api/consent/status",
        "/api/face/profile",
        "/api/reports/attempts/{attempt_id}",
    }
    # Router prefixes are applied at include time; accept either form.
    missing = {p for p in expected if p not in paths and p.replace("/api/", "/", 1) not in paths}
    assert not missing, f"missing routes: {missing}"
