# Testing Guide

## Automated backend tests

```bash
cd backend
pip install -r requirements-dev.txt
python -m pytest tests -q
```

Current suite (`backend/tests/`, 23 tests, no external services needed):

| File | Coverage |
|---|---|
| `test_security.py` | Password hashing, JWT issue/verify/tamper, reset-token type |
| `test_trust.py` | Penalty weights, risk-level bands, initial score |
| `test_gaze_state.py` | Calibration, gaze-deviation events + cooldown, head-turn during calibration, landmark-failure events, unestimated-gaze handling |
| `test_object_detection.py` | Detection summary aggregation, frame decoding validation |
| `test_ratelimit.py` | Rate limiter allow/deny and key isolation |
| `test_ws_manager.py` | WebSocket hub room broadcast/disconnect, no-loop safety |
| `test_app.py` | Route registration smoke test for Phase 8–10 endpoints |

API-level tests (auth flows, authorization, attempt submission, WebSocket
end-to-end) require a running MongoDB. Point `MONGODB_URI` at a **disposable**
database and exercise them via the checklist below, or extend the suite with
`mongomock`/`TestClient` fixtures.

## Manual API checklist

With backend + MongoDB running (`uvicorn app.main:app --reload`):

1. `POST /api/auth/register` (student) → `POST /api/auth/login` → JWT.
2. `GET /api/auth/me` with/without token → 200/401.
3. Role checks: student token on `GET /api/monitoring/admin/analytics` → 403;
   faculty token on another faculty's exam events → 403.
4. `POST /api/attempts/start` without consent → 403; after
   `POST /api/consent` → 201.
5. `POST /api/monitoring/frame-check` with a webcam frame → returns
   `face_status`, `gaze_status`, `object_summary`.
6. `POST /api/monitoring/attempts/{id}/client-event` twice quickly → second is
   `deduplicated`.
7. `GET /api/monitoring/attempts/{id}/trust-summary` → score + breakdown +
   timeline.
8. WebSocket: `wscat -c "ws://localhost:8000/api/monitoring/ws/{exam_id}?token=…"`
   then trigger a frame-check event → message received.
9. Rate limit: 11 rapid `POST /api/auth/login` → 429 on the 11th.

## AI validation (manual, requires webcam/images)

- **Face recognition**: register 3+ frames; verify same/different person →
  measure false-accept/false-reject on a small held-out set of volunteers.
- **YOLOv8**: hold a phone / second person in frame → `MOBILE_PHONE_DETECTED` /
  `MULTIPLE_PERSONS_DETECTED` events with evidence image.
- **Gaze/head**: look away repeatedly → `REPEATED_GAZE_DEVIATION` after
  consecutive frames; turn head >25° → `EXCESSIVE_HEAD_TURN`.
- **Low light**: dim lighting → expect `LANDMARK_TRACKING_FAILURE` /
  `FACE_NOT_VISIBLE`, not fabricated detections.
- **Performance**: measure `/frame-check` latency (target < 2 s CPU); increase
  capture interval if needed.

## Frontend checks

- Login/register/logout, role-based routes (`/admin/*`, `/faculty/*`,
  `/student/*` → 403 page for wrong role).
- Exam flow: instructions → consent checkbox → face verify → timed interface →
  auto-save → submit → result after publish.
- Responsive layout at 375 px / 768 px / 1440 px widths.
- Live monitoring page updates without manual refresh when an event fires.
