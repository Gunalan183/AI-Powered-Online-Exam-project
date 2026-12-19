# Deployment Guide

Production deployment for the AI-Powered Online Examination System.

## Architecture

```
Browser (React SPA, static files)
   │  HTTPS
   ▼
Reverse proxy / static host  ──►  FastAPI (uvicorn)  ──►  MongoDB Atlas
                                        │
                                        ├── ai_models/yolov8n.pt      (YOLOv8n, ~6 MB)
                                        ├── ai_models/face_landmarker.task (~4 MB)
                                        └── FaceNet weights (auto-download on first use)
```

## 1. Database — MongoDB Atlas

1. Create a free Atlas cluster (M0 is sufficient for development; M10+ recommended
   for concurrent exam traffic).
2. Create a database user and allowlist your backend host IP (or `0.0.0.0/0` for
   serverless hosts with dynamic IPs — prefer VPC peering/private endpoint where possible).
3. Copy the connection string into `MONGODB_URI`. Use the `mongodb+srv://` form.
4. Set `MONGODB_DB_NAME` (default `ai_exam_system`). Indexes are created
automatically at backend startup (`app/database/indexes.py`).

## 2. AI model assets

Model weights are **not** committed to git. On the deployment host, place:

| File | Source | Size |
|---|---|---|
| `ai_models/yolov8n.pt` | auto-downloaded by ultralytics on first inference, or `curl -L -o ai_models/yolov8n.pt https://github.com/ultralytics/assets/releases/download/v8.3.0/yolov8n.pt` | ~6 MB |
| `ai_models/face_landmarker.task` | `curl -L -o ai_models/face_landmarker.task "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task"` | ~4 MB |
| FaceNet weights | auto-downloaded by `facenet-pytorch` on first use (~100 MB) | ~100 MB |

Set `YOLO_MODEL_PATH` / `FACE_LANDMARKER_MODEL_PATH` if weights live elsewhere.

### Inference hardware

All AI inference runs on **CPU by default** (`YOLO_DEVICE=cpu`, MediaPipe CPU
delegate, FaceNet CPU). This works on a 2 vCPU / 4 GB host but expect:

- YOLOv8n: ~50–150 ms/frame on modern CPU — fine for 15 s monitoring intervals.
- FaceLandmarker: ~30–80 ms/frame.
- FaceNet embedding: ~100–300 ms/frame (heaviest; runs once per 15 s check).

For heavier concurrent load, a GPU host reduces latency ~5–10×. If GPU hosting
is unavailable, the CPU path is the supported configuration — reduce
`YOLO_IMGSZ` or increase the client capture interval to trade accuracy for
throughput.

## 3. Backend

```bash
cd backend
python -m venv .venv && .venv/Scripts/activate   # or source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 2
```

Notes:

- Use `--workers 1` if you need the in-memory rate limiter and WebSocket hub to
  behave predictably (they are per-process). With multiple workers, limits and
  WS rooms are per-worker — acceptable for small deployments.
- In production set `ENVIRONMENT=production` (disables `/docs`) and a long
  random `SECRET_KEY`.
- `backend/storage/evidence/` holds annotated webcam evidence — mount a
  persistent volume and restrict filesystem permissions. Evidence access is
  already restricted per-exam in the API.

## 4. Frontend

```bash
cd frontend
npm ci
npm run build
```

Serve `frontend/dist/` with any static host (Nginx, Vercel, Netlify, S3+CloudFront).
The SPA uses `react-router-dom` — configure the host to fall back to
`index.html` for client-side routes.

The built app calls `/api/*` on the same origin, so the static host must proxy
`/api` (HTTP **and** WebSocket `/api/monitoring/ws/*`) to the backend:

```nginx
location /api/ {
    proxy_pass http://backend:8000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;      # WebSocket
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_read_timeout 3600s;
}
```

## 5. Environment variables

Copy `backend/.env.example` → `backend/.env` on the server and set:

- `SECRET_KEY` — long random string (JWT signing; also derives the face-data
  encryption key — **changing it makes stored face profiles undecryptable**).
- `MONGODB_URI`, `MONGODB_DB_NAME`
- `CORS_ORIGINS` — production frontend origin(s), comma-separated. Do **not**
  use `*` with credentials.
- `ENVIRONMENT=production`
- AI tuning: `YOLO_*`, `FACE_LANDMARKER_*`, `GAZE_*`, `HEAD_TURN_*`,
  `TRUST_PENALTY_*`, rate limits (`RATE_LIMIT_*`, `AUTH_RATE_LIMIT_REQUESTS`).

Never commit `.env`. Rotate `SECRET_KEY` only with a plan to re-enroll face
profiles.

## 6. Health check & smoke test

```bash
curl https://<host>/api/health        # {"status":"ok", ...db...}
curl https://<host>/api/monitoring/object-detect -X POST ...   # staff token required
```

Then run the checklist in `TESTING.md`.
