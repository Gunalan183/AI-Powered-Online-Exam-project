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

## Development phases

Work proceeds strictly phase-by-phase per `prompt.md`. Status is tracked in
`PHASE_PROGRESS.md`. After each phase a completion report is produced and work
stops until the next phase is requested.
