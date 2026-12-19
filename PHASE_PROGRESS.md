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
| 8 | Intelligent Cheating Detection and Trust Score Engine | NOT STARTED | — |
| 9 | Real-Time Monitoring Dashboard | NOT STARTED | — |
| 10 | Results, Testing, Security and Deployment | NOT STARTED | — |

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
