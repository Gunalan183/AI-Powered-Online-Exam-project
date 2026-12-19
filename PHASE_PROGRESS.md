# Phase Progress

Status values: NOT STARTED · IN PROGRESS · COMPLETED · TESTING REQUIRED · BLOCKED

| Phase | Name | Status | Completed |
|---|---|---|---|
| 1 | Project Initialization and Architecture | COMPLETED | 2026-12-19 |
| 2 | Professional UI/UX and Authentication | COMPLETED | 2026-12-19 |
| 3 | Database Design and Backend Development | COMPLETED | 2026-12-19 |
| 4 | Online Examination Engine | COMPLETED | 2026-12-19 |
| 5 | Deep Learning-Based Face Recognition | COMPLETED | 2026-12-19 |
| 6 | YOLOv8-Based Object Detection | COMPLETED | 2026-12-19 |
| 7 | MediaPipe Eye and Head Movement Tracking | COMPLETED | 2026-12-19 |
| 8 | Intelligent Cheating Detection and Trust Score Engine | COMPLETED | 2026-12-19 |
| 9 | Real-Time Monitoring Dashboard | COMPLETED | 2026-12-19 |
| 10 | Results, Testing, Security and Deployment | COMPLETED | 2026-12-19 |

## Phase 1 notes

- Frontend scaffolded with Vite + React + TypeScript; Tailwind CSS v4 via `@tailwindcss/vite`.
- Backend scaffolded with FastAPI; MongoDB via PyMongo; `/api/health` reports DB connectivity.
- Vite dev proxy forwards `/api` → `http://localhost:8000`.
- Python 3.14 in use; AI deps (torch/mediapipe/ultralytics) may require Python ≤3.12 in later phases.

## Phase 6 notes

- YOLOv8n pretrained weights live in `ai_models/` (gitignored) and are configurable via `YOLO_*` env vars.
- `/api/monitoring/frame-check` runs face + object detection, deduplicates suspicious events, stores annotated evidence, and records detection metadata.
- `/api/monitoring/object-detect` is a staff-only preview endpoint returning detections, summary, model metadata, and an annotated overlay.
- Faculty suspicious-event review shows annotated evidence and YOLO detection metadata; a manual detection preview is available on the reports page.

## Phase 7 notes

- `app/ai/gaze_tracking/service.py` uses MediaPipe Tasks `FaceLandmarker` (`ai_models/face_landmarker.task`, gitignored) for 478 landmarks, iris-based approximate gaze offsets, EAR eye-openness, and head pose from the facial transformation matrix.
- Per-attempt state is stored on the attempt document (`gaze_tracking`): baseline calibration (median of N centered frames), consecutive-frame counters, and event cooldowns. Head-turn events work during calibration; gaze-deviation events require a ready baseline.
- `/api/monitoring/frame-check` now returns `gaze_status`, `gaze_baseline_ready`, and `gaze_summary`, and records `REPEATED_GAZE_DEVIATION`, `EXCESSIVE_HEAD_TURN`, and `LANDMARK_TRACKING_FAILURE` events with metadata for faculty review.
- Trust-score penalties added for the new event types; thresholds are configurable via `GAZE_*`, `HEAD_TURN_*`, and `FACE_LANDMARKER_*` env vars.
- Iris samples are sanity-checked against the eye contour bounding box; implausible iris outputs degrade to `gaze_estimated: false` rather than producing false events.

## Phase 8 notes

- `/api/monitoring/frame-check` is the centralized detection engine: face identity + YOLOv8 objects + MediaPipe gaze/head tracking in one pass, with `_record_event` cooldown dedup and annotated evidence.
- Trust penalty weights are now configurable via `TRUST_PENALTY_*` env vars (`app/services/trust.py::penalty_weights()`); aggregation cooldown via `TRUST_SCORE_COOLDOWN_SECONDS`.
- Browser tab switching: `ExamInterface` reports `visibilitychange`→hidden and window `blur` to `POST /api/monitoring/attempts/{id}/client-event` (allowlisted `BROWSER_TAB_SWITCH` only, server-derived fields, `CLIENT_EVENT_COOLDOWN_SECONDS` dedup). This observes page visibility/focus only — it cannot detect other apps or devices.
- `GET /api/monitoring/attempts/{id}/trust-summary` returns score, penalty breakdown (`calculation_details.applied_events`), configured weights, and the suspicious-event timeline for owner/staff.
- Student `ExamHistory` rows expand to show trust score, risk level, penalty breakdown, and incident timeline.

## Phase 9 notes

- `app/websocket/manager.py`: in-memory pub/sub hub keyed by exam id; thread-safe broadcast for sync endpoint handlers.
- `GET /api/monitoring/ws/{exam_id}?token=...` (WebSocket): JWT via query param, admin/faculty only, faculty restricted to own exams. Pushes `suspicious_event` / `event_review` messages whenever `_record_event`, `create_event`, `report_client_event`, or `review_event` writes.
- `GET /api/monitoring/admin/analytics` (admin): totals, attempt-status counts, completion rate, trust-score distribution, avg trust, event counts by type/severity/review status, result performance averages.
- Faculty `LiveExamMonitoring` subscribes to the WS feed and refreshes on each push (15s polling fallback); admin `/monitoring` reuses it.
- Admin `TrustScoreAnalytics` and `AIDetectionReports` pages render recharts visualizations from the analytics endpoint; stubs removed.
- Student dashboard now shows upcoming exams and per-attempt trust-score summaries with risk labels.

## Phase 10 notes

- Rate limiting: `app/core/ratelimit.py` sliding-window per-IP middleware; stricter limit on `/api/auth/*`; `RATE_LIMIT_*` env vars.
- Consent: `app/api/consent.py` (`POST/GET/DELETE /api/consent[/status]`, `consent_records` collection, policy-versioned). Enforced on `POST /api/face/register` and `POST /api/attempts/start` (403 without consent). UI checkboxes on ExamInstructions + FaceRegistration; Profile page shows status and allows revoke/delete.
- Privacy: `DELETE /api/face/profile` removes encrypted embeddings; `PRIVACY.md` documents collection, retention, deletion, flag challenges, and honest limitations.
- Reports: `GET /api/reports/attempts/{attempt_id}` returns result, per-question breakdown (correctness revealed only after attempt close for students), trust score, and event timeline.
- Tests: `backend/tests/` pytest suite (23 tests, no external services) covering security, trust math, gaze state machine, detection summary, rate limiter, WS hub, route registration. `requirements-dev.txt` added.
- Docs: `DEPLOYMENT.md` (Atlas, model assets, uvicorn, static hosting + WS proxy, CPU inference notes), `PRIVACY.md`, `TESTING.md` (manual AI-accuracy/performance checklist).
- Pending manual validation: real-webcam AI accuracy/latency checks and full API integration tests against a disposable MongoDB (see TESTING.md).
