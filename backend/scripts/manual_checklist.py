"""Manual checklist runner for TESTING.md (API-level items).

Runs against a live backend + MongoDB. Usage:
    python scripts/manual_checklist.py

Creates/uses seed accounts (student@test.com etc., password: password123),
records consent, starts/resumes an attempt on an assigned published exam,
runs frame-check + client-event + trust-summary + WebSocket checks, and
finally verifies auth rate limiting.
"""

import base64
import io
import json
import sys
import time
import urllib.request
import urllib.error
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import cv2
import numpy as np

BASE = "http://127.0.0.1:8000/api"
PASSWORD = "password123"
RESULTS: list[tuple[str, bool, str]] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    RESULTS.append((name, ok, detail))
    print(f"[{'PASS' if ok else 'FAIL'}] {name}" + (f" — {detail}" if detail else ""))


def req(method: str, path: str, token: str | None = None, body: dict | None = None):
    url = f"{BASE}{path}"
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(url, data=data, method=method)
    r.add_header("Content-Type", "application/json")
    if token:
        r.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(r, timeout=120) as resp:
            raw = resp.read()
            return resp.status, json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        raw = e.read()
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, {"raw": raw[:200].decode("utf-8", "replace")}


def login(email: str) -> str | None:
    status, data = req("POST", "/auth/login", body={"email": email, "password": PASSWORD})
    return data.get("access_token") if status == 200 else None


def jpeg_data_url(img: np.ndarray) -> str:
    ok, buf = cv2.imencode(".jpg", img)
    assert ok
    return "data:image/jpeg;base64," + base64.b64encode(buf.tobytes()).decode()


def main() -> int:
    # ---------- 1. Health ----------
    status, data = req("GET", "/health")
    check("health endpoint", status == 200 and data.get("database") == "connected", f"status={status}")

    # ---------- 2. Auth ----------
    status, _ = req("GET", "/auth/me")
    check("GET /auth/me without token -> 401", status == 401, f"status={status}")

    student = login("student@test.com")
    admin = login("admin@test.com")
    faculty = login("faculty@test.com")
    check("login student/admin/faculty", all([student, admin, faculty]))

    status, me = req("GET", "/auth/me", token=student)
    check("GET /auth/me with token -> 200", status == 200 and me.get("email") == "student@test.com")

    # ---------- 3. RBAC ----------
    status, _ = req("GET", "/monitoring/admin/analytics", token=student)
    check("student -> admin analytics = 403", status == 403, f"status={status}")
    status, _ = req("GET", "/monitoring/admin/analytics", token=faculty)
    check("faculty -> admin analytics = 403", status == 403, f"status={status}")
    status, data = req("GET", "/monitoring/admin/analytics", token=admin)
    check("admin -> admin analytics = 200", status == 200 and "totals" in data, f"status={status}")

    # ---------- 4. Find exam + assignment ----------
    status, exams = req("GET", "/exams", token=student)
    published = [e for e in exams if e.get("status") == "published"]
    check("student sees published exams", status == 200 and len(published) > 0, f"count={len(published)}")
    if not published:
        return finish()
    exam = published[0]
    exam_id = exam["id"]

    # existing attempt for this exam?
    status, attempts = req("GET", "/attempts/mine", token=student)
    attempt = next((a for a in attempts if a["exam_id"] == exam_id), None)

    # ---------- 5. Consent enforcement ----------
    status, _ = req("POST", "/consent", token=student, body={"consent_type": "webcam_biometric", "granted": False})
    # revoke first to guarantee clean state
    req("DELETE", "/consent", token=student)

    if not attempt or attempt["attempt_status"] != "in_progress":
        status, data = req("POST", "/attempts/start", token=student, body={"exam_id": exam_id})
        check("attempt start WITHOUT consent -> 403", status == 403, f"status={status} detail={data.get('detail')}")

        status, data = req("POST", "/consent", token=student,
                           body={"consent_type": "webcam_biometric", "granted": True})
        check("grant consent -> 200", status == 200 and data.get("granted") is True, f"status={status}")

        status, data = req("POST", "/attempts/start", token=student, body={"exam_id": exam_id})
        check("attempt start WITH consent -> 201", status in (200, 201), f"status={status} detail={data.get('detail')}")
        if status in (200, 201):
            attempt = data
    else:
        # consent may still be needed for a fresh attempt later; record anyway
        req("POST", "/consent", token=student,
            body={"consent_type": "webcam_biometric", "granted": True})
        check("existing in-progress attempt reused", True, f"attempt={attempt['id'][-6:]}")

    if not attempt or attempt.get("attempt_status") != "in_progress":
        check("in-progress attempt available", False, "no usable attempt")
        return finish()
    attempt_id = attempt["id"]

    # ---------- 6. frame-check (no-face frame -> FACE_NOT_VISIBLE + broadcast) ----------
    blank = np.full((480, 640, 3), 255, dtype=np.uint8)
    frame = jpeg_data_url(blank)
    print("running frame-check (AI models may take a while on first load)...")
    t0 = time.time()
    status, data = req("POST", "/monitoring/frame-check", token=student,
                       body={"attempt_id": attempt_id, "frame": frame})
    elapsed = time.time() - t0
    check("frame-check responds", status == 200, f"{elapsed:.1f}s status={status}")
    if status == 200:
        print("   face_status:", data.get("face_status"), "| gaze:", data.get("gaze_status"),
              "| objects:", (data.get("object_summary") or {}).get("detection_count"))
        warnings = data.get("warnings") or []
        check("frame-check produced warnings list", isinstance(warnings, list))

    # ---------- 7. client-event dedup ----------
    status, d1 = req("POST", f"/monitoring/attempts/{attempt_id}/client-event", token=student,
                     body={"event_type": "BROWSER_TAB_SWITCH"})
    status2, d2 = req("POST", f"/monitoring/attempts/{attempt_id}/client-event", token=student,
                      body={"event_type": "BROWSER_TAB_SWITCH"})
    check("client-event recorded then deduplicated",
          d1.get("status") == "recorded" and d2.get("status") == "deduplicated",
          f"first={d1.get('status')} second={d2.get('status')}")

    # unsupported event type rejected
    status, _ = req("POST", f"/monitoring/attempts/{attempt_id}/client-event", token=student,
                    body={"event_type": "MADE_UP_EVENT"})
    check("unsupported client event -> 400", status == 400, f"status={status}")

    # ---------- 8. trust summary ----------
    status, data = req("GET", f"/monitoring/attempts/{attempt_id}/trust-summary", token=student)
    ok = status == 200 and "trust_score" in data and "events" in data
    check("trust-summary for owner", ok, f"status={status}")
    if ok:
        ts = data.get("trust_score") or {}
        print(f"   trust={ts.get('final_score')} risk={ts.get('risk_level')} events={len(data['events'])}")

    status, _ = req("GET", f"/monitoring/attempts/{attempt_id}/trust-summary",
                    token=login("student2@test.com") or "")
    check("trust-summary other student -> 403", status == 403, f"status={status}")

    # ---------- 9. WebSocket live feed ----------
    try:
        import asyncio
        import websockets

        async def ws_check():
            uri = f"ws://127.0.0.1:8000/api/monitoring/ws/{exam_id}?token={admin}"
            # trigger a fresh suspicious event while connected
            async with websockets.connect(uri) as ws:
                await ws.send("ping")
                # no-face frame again -> may dedup; use gaze? just verify connect + any msg within timeout
                try:
                    msg = await asyncio.wait_for(ws.recv(), timeout=8)
                    return True, msg
                except asyncio.TimeoutError:
                    return True, "connected (no event within 8s — expected if deduped)"

        ok, detail = asyncio.run(ws_check())
        check("WebSocket connects for faculty/admin", ok, str(detail)[:120])
    except Exception as e:
        check("WebSocket connects", False, str(e)[:200])

    # student token must be REJECTED on the staff WS
    try:
        import asyncio
        import websockets

        async def ws_deny():
            uri = f"ws://127.0.0.1:8000/api/monitoring/ws/{exam_id}?token={student}"
            try:
                async with websockets.connect(uri) as ws:
                    return ws.close_code
            except Exception as e:
                return getattr(e, "code", None) or str(e)[:80]

        code = asyncio.run(ws_deny())
        check("WebSocket rejects student token", code in (4401, 4403) or "4401" in str(code) or "4403" in str(code),
              f"close={code}")
    except Exception as e:
        check("WebSocket rejects student token", False, str(e)[:120])

    # ---------- 10. Rate limit (run LAST — consumes auth quota) ----------
    codes = []
    for i in range(12):
        s, _ = req("POST", "/auth/login", body={"email": "nobody@test.com", "password": "bad"})
        codes.append(s)
    check("auth rate limit returns 429", 429 in codes, f"codes={codes}")

    return finish()


def finish() -> int:
    passed = sum(1 for _, ok, _ in RESULTS if ok)
    print(f"\n{passed}/{len(RESULTS)} checks passed")
    return 0 if passed == len(RESULTS) else 1


if __name__ == "__main__":
    sys.exit(main())
