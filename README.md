# AI-Powered Role-Based Online Examination System

Deep learning-based face recognition and intelligent cheating detection for online examinations.

**Stack:** React + Vite + TypeScript + Tailwind (frontend) · FastAPI + PyMongo (backend) · MongoDB · PyTorch / YOLOv8 / MediaPipe / OpenCV (AI)

## Project structure

```
├── frontend/          React + Vite + TypeScript + Tailwind CSS
├── backend/           FastAPI application (app/ package)
│   ├── app/api/       REST routers
│   ├── app/core/      config & error handling
│   ├── app/database/  MongoDB connection
│   ├── app/models/    data models
│   ├── app/schemas/   Pydantic schemas
│   ├── app/services/  business logic
│   ├── app/ai/        face_recognition, object_detection, gaze_tracking, image_processing
│   └── app/websocket/ WebSocket endpoints
├── ai_models/         downloaded model weights
├── documentation/     design & testing docs
├── PHASE_PROGRESS.md  per-phase status tracker
└── prompt.md          master development specification
```

## Prerequisites

- Node.js LTS (tested with v26) and npm
- Python 3.11+ (tested with 3.14; see note below)
- MongoDB 8.0 (local service or MongoDB Atlas)

> **Note:** Python 3.14 is very new. Core backend packages work, but heavy AI
> dependencies (torch, mediapipe, ultralytics) may not publish 3.14 wheels yet.
> If AI phases fail to install, use Python 3.11/3.12 for the backend venv.

## Setup

### 1. MongoDB

Local (Windows service already installed):

```powershell
net start MongoDB
```

Or use Atlas — set `MONGODB_URI` in `backend/.env`.

### 2. Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env   # then edit SECRET_KEY and MONGODB_URI
uvicorn app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs · Health: http://localhost:8000/api/health

### 3. Frontend

```powershell
cd frontend
npm install
npm run dev
```

App: http://localhost:5173 — the Vite dev server proxies `/api` to `localhost:8000`.

## Environment variables

See `backend/.env.example`. Never commit `.env` files.

| Variable | Purpose |
|---|---|
| `SECRET_KEY` | JWT signing key |
| `MONGODB_URI` / `MONGODB_DB_NAME` | Database connection |
| `CORS_ORIGINS` | Allowed frontend origins |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT lifetime |
| `YOLO_MODEL_NAME` / `YOLO_MODEL_PATH` | YOLOv8 weights location |
| `YOLO_CONFIDENCE_THRESHOLD` | Minimum detection confidence |
| `YOLO_TARGET_CLASSES` | COCO classes returned (`*` = all) |
| `YOLO_DEVICE` / `YOLO_IMGSZ` | Inference device and input size |
| `FACE_LANDMARKER_MODEL_NAME` / `FACE_LANDMARKER_MODEL_PATH` | FaceLandmarker `.task` weights location |
| `GAZE_DEVIATION_THRESHOLD` / `GAZE_CONSECUTIVE_FRAMES` | Approximate gaze-deviation sensitivity |
| `GAZE_CALIBRATION_*` | Per-attempt gaze baseline settings |
| `HEAD_TURN_THRESHOLD_DEG` / `HEAD_TURN_CONSECUTIVE_FRAMES` | Head-turn sensitivity |
| `EYE_ASPECT_RATIO_BLINK_THRESHOLD` | Eye-openness threshold for calibration |
| `TRUST_PENALTY_*` | Configurable trust-score penalty weights per event type |
| `TRUST_SCORE_COOLDOWN_SECONDS` | Minimum seconds between repeated trust penalties |
| `CLIENT_EVENT_COOLDOWN_SECONDS` | Dedup window for browser-reported events (tab switch) |

## AI model assets

Model weights are stored in `ai_models/` and are not committed. YOLOv8 downloads `yolov8n.pt` automatically on first use. For MediaPipe gaze/head tracking, download the FaceLandmarker bundle once:

```powershell
curl -L -o ai_models/face_landmarker.task "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task"
```

## Documentation

- `DEPLOYMENT.md` — production deployment (Atlas, models, backend/frontend hosting, env vars)
- `PRIVACY.md` — biometric data policy, consent, retention, deletion, flag challenges
- `TESTING.md` — automated test suite and manual verification checklists

## Development phases

Work proceeds strictly phase-by-phase per `prompt.md`. Status is tracked in
`PHASE_PROGRESS.md`. After each phase a completion report is produced and work
stops until the next phase is requested.
