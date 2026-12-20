# AI-Powered Online Exam System — Complete Project Documentation

## 1. Project Overview

This is a full-stack **AI-powered online examination platform** built for universities and training institutions. It goes far beyond a simple quiz system — it combines a complete examination engine with **real-time, webcam-based proctoring** powered by computer-vision and deep-learning models.

### What the system does

- **Role-based platform** for three user types: **Admin**, **Faculty**, and **Student**.
- **Faculty** can create exams (MCQ + descriptive questions), schedule exam windows, assign specific students, publish/close exams, reschedule closed exams for selected students, bulk-import questions, and monitor live attempts.
- **Students** register/login, enroll their face for verification, read exam instructions, pass a face check, and take timed exams with auto-save answers, flagging, and server-side deadline enforcement.
- **AI proctoring** watches the student's webcam during the exam and raises suspicious events:
  - **Face recognition** — verifies the registered student is the one taking the exam (FaceNet).
  - **Object detection** — flags phones, laptops, books, etc. in the webcam frame (YOLOv8n).
  - **Gaze & head tracking** — detects prolonged gaze deviation and excessive head turns (MediaPipe FaceLandmarker).
- Every detected event feeds a **Trust Score engine** that penalizes the attempt and classifies risk level. Faculty review suspicious events with annotated evidence images, and admins get trust-score analytics.
- **Results & analytics** — automatic MCQ scoring with optional negative marking, descriptive-answer pending workflow, per-attempt reports, class analytics, and notifications.

---

## 2. Tech Stack

### Frontend

| Technology | Purpose |
|---|---|
| React 19 + TypeScript | UI framework |
| Vite 8 | Build tool / dev server (port 5173) |
| React Router v7 | Client-side routing with role guards |
| Tailwind CSS v4 | Styling (via `@tailwindcss/vite`) |
| Axios | HTTP client (`/api` proxied to backend) |
| Lucide React | Icons |
| react-hook-form | Form handling |

### Backend

| Technology | Purpose |
|---|---|
| FastAPI (Python) | REST API framework |
| Uvicorn | ASGI server (port 8000, `--reload` for dev) |
| PyMongo | MongoDB driver (synchronous) |
| MongoDB (Atlas or local) | Primary database |
| python-jose + passlib/bcrypt | JWT auth & password hashing |
| WebSockets | Real-time monitoring event stream |
| Pydantic v2 / pydantic-settings | Validation & env config |

### AI / Computer Vision

| Technology | Purpose |
|---|---|
| PyTorch + torchvision | Tensor backend for models |
| facenet-pytorch (InceptionResnetV1) | Face embeddings / recognition |
| Ultralytics YOLOv8n | Object detection (phones, books, laptops…) |
| MediaPipe FaceLandmarker (`face_landmarker.task`) | 478 facial landmarks, iris gaze, head pose |
| OpenCV + Pillow + NumPy | Frame processing, evidence images |

> **Note:** Python 3.12 or lower is recommended. The project was developed on Python 3.14, but heavy ML wheels (torch, mediapipe, ultralytics) are safest on ≤3.12.

---

## 3. Repository / Folder Structure

```
AI Powered Online Exam/
│
├── backend/                        # FastAPI backend
│   ├── .venv/                      # Python virtual environment (not committed)
│   ├── .env                        # Secrets & config (not committed — see .env.example)
│   ├── requirements.txt            # Runtime dependencies
│   ├── requirements-dev.txt        # Dev/test dependencies
│   ├── app/
│   │   ├── main.py                 # App entry: routers, CORS, middleware
│   │   ├── api/                    # Route handlers (one file per domain)
│   │   │   ├── auth.py             # Register, login, /auth/me, password reset
│   │   │   ├── exams.py            # Exams CRUD, questions, assign, reschedule
│   │   │   ├── attempts.py         # Start attempt, save answers, submit, scoring
│   │   │   ├── monitoring.py       # Frame checks, suspicious events, trust scores, WS
│   │   │   ├── results.py          # Results, class reports, attempt reports
│   │   │   ├── face.py             # Face enrollment & verification endpoints
│   │   │   ├── consent.py          # Biometric consent gate before exams
│   │   │   ├── notifications.py    # User notifications
│   │   │   ├── settings.py         # Platform settings (admin)
│   │   │   ├── health.py           # /api/health (incl. DB connectivity)
│   │   │   └── deps.py             # Auth dependencies, serialize_doc, utcnow
│   │   ├── ai/                     # Computer-vision services
│   │   │   ├── face_recognition/   # FaceNet embedding service + storage
│   │   │   ├── object_detection/   # YOLOv8 service
│   │   │   ├── gaze_tracking/      # MediaPipe gaze/head-pose service
│   │   │   └── image_processing/   # Frame utilities
│   │   ├── core/                   # config, security, errors, ratelimit
│   │   ├── database/connection.py  # MongoDB client/db accessor
│   │   ├── schemas/                # Pydantic request/response models
│   │   ├── services/               # audit log, trust-score calc, platform settings
│   │   ├── websocket/manager.py    # WebSocket connection manager (live monitoring)
│   │   └── models/                 # (reserved model helpers)
│   ├── scripts/                    # Manual test/check scripts
│   ├── storage/                    # Uploaded files / evidence (runtime)
│   └── tests/                      # Backend tests
│
├── frontend/                       # React + Vite frontend
│   ├── package.json
│   ├── vite.config.ts              # Dev proxy: /api → http://localhost:8000
│   └── src/
│       ├── main.tsx / App.tsx
│       ├── routes/index.tsx        # All routes + role-based guards
│       ├── layouts/AppLayout.tsx   # Sidebar nav, header, notifications
│       ├── context/AuthContext.tsx # Login state, token storage, /auth/me
│       ├── components/             # ProtectedRoute, ui kit, WebcamCapture, AuthShell
│       ├── services/api.ts         # Axios instance + JWT interceptor
│       ├── types/                  # Shared TS types
│       └── pages/
│           ├── admin/              # Dashboard, user mgmt, exams, AI reports,
│           │                       # trust analytics, live monitoring, settings
│           ├── faculty/            # Dashboard, create exam, questions bank,
│           │                       # schedule (publish/close/reschedule),
│           │                       # students, live monitoring, suspicious
│           │                       # reports, results & analytics
│           └── student/            # Dashboard, face registration/verification,
│                                   # available exams, instructions, exam UI,
│                                   # results, history, profile
│
├── ai_models/                      # ML model weights (GITIGNORED — must be obtained separately)
│   ├── face_landmarker.task        # MediaPipe FaceLandmarker model
│   └── yolov8n.pt                  # YOLOv8-nano pretrained weights
│
├── documentation/                  # Extra docs
├── PHASE_PROGRESS.md               # Phase-by-phase build status
├── DEPLOYMENT.md / TESTING.md / PRIVACY.md / FIX_DOCUMENTATION.md
└── Run_Commands.md                 # Quick-start commands
```

---

## 4. How to Run the Project on Another System 

### 4.1 Prerequisites

Install on the friend's machine:

- **Python 3.12** (recommended; 3.10–3.12 safest for torch/mediapipe wheels)
- **Node.js 18+** (includes npm)
- **Git**
- A **MongoDB** database — either:
  - a free **MongoDB Atlas** cluster (easiest — no local install), or
  - local MongoDB Community Server running on `localhost:27017`

### 4.2 Get the code

```bash
git clone https://github.com/Gunalan183/AI-Powered-Online-Exam-project.git
cd "AI-Powered-Online-Exam-project"
```

### 4.3 IMPORTANT — obtain the AI model files

The `ai_models/` folder is **gitignored**, so it is NOT in the repository. The friend must obtain these two files separately (ask the project owner or download equivalents):

- `ai_models/face_landmarker.task` — MediaPipe FaceLandmarker model
- `ai_models/yolov8n.pt` — YOLOv8 nano weights (auto-downloadable on first run by ultralytics, but placing it here avoids surprises)

Without `face_landmarker.task`, gaze/head tracking will fail; without `yolov8n.pt`, object detection fails (face recognition still works).

### 4.4 Backend setup

```bash
cd backend
python -m venv .venv
.\.venv\Scripts\activate          # Windows
# source .venv/bin/activate       # macOS/Linux

pip install -r requirements.txt
```

Create `backend/.env` (copy from `.env.example`) with at least:

- `MONGODB_URI` — your Atlas connection string or `mongodb://localhost:27017`
- `MONGODB_DB_NAME` — e.g. `ai_exam_system`
- `JWT_SECRET` / auth settings — copy values from the existing `.env` or generate new ones
- Optional tuning vars: `GAZE_*`, `HEAD_TURN_*`, `FACE_LANDMARKER_*`, `YOLO_*` (defaults are fine)

Run:

```bash
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Verify: open `http://localhost:8000/api/health` — it should report the database as connected.

### 4.5 Frontend setup

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` → `http://localhost:8000`, so no extra config is needed.

### 4.6 Seed / test accounts

The database must already contain users. Development accounts used in this project (password `password123` for all):

| Role | Email |
|---|---|
| Student | `student@test.com`, `student2@test.com` |
| Faculty | `faculty@test.com` |
| Admin | `admin@test.com` | Password: `password123`

If the friend uses their own MongoDB, they will need to register accounts through the app (students can self-register; faculty/admin accounts are typically seeded or created via DB).

### 4.7 Optional: production-ish run

- Frontend: `npm run build` then serve `dist/` (e.g., `npm run preview` or any static host).
- Backend: run uvicorn without `--reload` behind a reverse proxy; set production env vars.
- See `DEPLOYMENT.md` for additional notes.

---

## 5. Implementation Phases (Detailed)

The project was built in 10 phases. All are complete.

### Phase 1 — Project Initialization & Architecture
- Scaffolded the monorepo: Vite + React + TS frontend, FastAPI backend.
- Established the `/api` dev proxy, MongoDB connection layer, health endpoint, and env-based configuration.
- Set up lint/type conventions and the git workflow.

### Phase 2 — Professional UI/UX & Authentication
- Built the shared `AppLayout` (collapsible sidebar, role-filtered navigation, notifications bell, user chip).
- Built auth screens: Landing, Login, Register, Forgot Password, Unauthorized.
- Implemented `AuthContext` (JWT in storage, `/auth/me` session restore) and `ProtectedRoute` role guards.
- Role-based post-login redirect (with a fix so inaccessible deep-links no longer land on `/unauthorized`).

### Phase 3 — Database Design & Backend Development
- Designed MongoDB collections: `users`, `examinations`, `questions`, `examination_assignments`, `examination_attempts`, `student_answers`, `examination_results`, `suspicious_events`, `trust_scores`, `student_profiles`, `faculty_profiles`, `notifications`, face embeddings, audit logs.
- Implemented auth API (register/login/me), user directory, notifications, and audit logging.
- Added security helpers: JWT handling, bcrypt hashing, rate limiting, CORS.

### Phase 4 — Online Examination Engine
- Exam CRUD for faculty: create with schedule window, duration, marks, negative marking, question/option randomization flags.
- Question management: MCQ + descriptive CRUD, per-exam question bank, bulk text import with a parse/preview step.
- Student assignment model (`examination_assignments`) so faculty can target specific students.
- Exam lifecycle: `draft → published → closed`, plus **reschedule** — cloning a closed exam into a new draft with a new window and a manually selected student set (attempts/results stay on the original).
- Attempt engine: server-side start window enforcement, consent gate, one-attempt-per-student rule, auto-save answers, flag-for-review, manual + auto submit, server-authoritative deadline (`start + duration`), MCQ auto-scoring with negative marking, result upsert.

### Phase 5 — Deep Learning Face Recognition
- FaceNet (InceptionResnetV1) embedding service; enrollment stores multiple embeddings per student.
- Face verification endpoint compares live frame embeddings against the enrolled profile with a configurable threshold.
- Verification is required before an attempt can proceed; status is recorded on the attempt.

### Phase 6 — YOLOv8 Object Detection
- YOLOv8n inference service over webcam frames; configurable confidence/classes via env.
- `/api/monitoring/frame-check` runs detection per frame batch, deduplicates events, stores **annotated evidence images**, and records detection metadata for review.
- Suspicious classes (phone, laptop, book, etc.) become `SuspiciousEvent` records with severity/confidence.

### Phase 7 — MediaPipe Gaze & Head Tracking
- FaceLandmarker (`face_landmarker.task`) provides 478 landmarks, iris centers, EAR (eye aspect ratio), and head pose from the facial transformation matrix.
- Per-attempt calibration baseline (median of centered frames); then continuous monitoring.
- Events: `REPEATED_GAZE_DEVIATION`, `EXCESSIVE_HEAD_TURN`, `LANDMARK_TRACKING_FAILURE`, each with cooldowns and metadata.
- Implausible iris samples degrade gracefully (`gaze_estimated: false`) to avoid false positives.

### Phase 8 — Cheating Detection & Trust Score Engine
- Unified suspicious-event pipeline: every AI signal (face mismatch, object, gaze, head turn, tab-switch/client events) becomes a scored event.
- Trust score = 100 minus weighted penalties per severity; stored per attempt with calculation details and risk level.
- Faculty review workflow: confirm/dismiss events with feedback; review status feeds analytics.

### Phase 9 — Real-Time Monitoring Dashboard
- WebSocket channel (`/ws/monitoring`) streams live events to staff dashboards.
- Faculty live-monitoring page: per-exam attempt grid, trust scores, warning counts, event feed.
- Admin monitoring + AI Reports + Trust Analytics pages aggregate events, risk distribution, and flagged attempts.

### Phase 10 — Results, Security & Deployment
- Results engine: MCQ auto-score, descriptive pending state, percentage, publish flag; per-attempt report endpoint (questions, answers, events, trust score).
- Faculty Results & Analytics: class-level stats, per-student rows, suspicious-report linkage.
- Student pages: results, history, profile.
- Hardening: rate limiting, JWT expiry, consent enforcement, evidence storage, audit trail, privacy documentation.

---

## 6. Key Flows (How It All Connects)

1. **Faculty** creates exam → adds/imports questions → assigns students → publishes from the Schedule page.
2. **Student** sees the exam under My Examinations → reads instructions → registers/verifies face → grants biometric consent → starts attempt.
3. During the attempt the browser streams webcam frames to `/api/monitoring/frame-check`; face, object, and gaze models emit suspicious events; a WebSocket pushes them to faculty live monitoring; the trust score updates in real time.
4. On submit (manual or deadline auto-submit), MCQs are scored server-side, a result is written, and faculty can review events/evidence before publishing results.
5. **Reschedule path:** a closed exam can be cloned into a new draft with a new window and selected students only — original attempts and results are preserved.

---

## 7. Troubleshooting Quick Reference

| Symptom | Likely cause |
|---|---|
| `ECONNREFUSED` proxy errors in Vite | Backend isn't running on port 8000 |
| `/api/health` shows DB unreachable | Wrong `MONGODB_URI` or Atlas IP allowlist blocking the machine |
| ImportError / missing model errors | `ai_models/` files not present (gitignored) |
| torch/mediapipe install fails | Python too new — use Python 3.12 or lower |
| "Exam is outside its scheduled window" | Current time is outside the exam's start/end window — check the schedule |
| Login lands on Unauthorized | Fixed in code; ensure frontend is rebuilt/refreshed after pulling |
