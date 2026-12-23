# How to Run the Complete Project on Another PC

Step-by-step guide to set up the **AI-Powered Online Exam System** on a different computer (e.g., a friend's laptop). No prior knowledge of the codebase is assumed.

---

## What You Need Before Starting

| Requirement | Recommended | Notes |
|---|---|---|
| Operating System | Windows 10/11 | macOS/Linux also works (commands differ slightly — noted below) |
| Python | **3.12** (or 3.10–3.11) | Avoid 3.13/3.14 if possible — `torch`, `mediapipe`, `ultralytics` wheels can be problematic on the newest Python |
| Node.js | 18 LTS or newer | Includes `npm` |
| Git | latest | To clone the repository |
| MongoDB | MongoDB Atlas (free) **or** local MongoDB | Atlas is easiest — no install needed |
| Webcam | Any USB webcam | Required for the AI proctoring features |
| Internet | Required | For `pip install`, `npm install`, Atlas, and first-run model downloads |

---

## Step 1 — Clone the Repository

Open PowerShell (or Terminal) and run:

```powershell
git clone https://github.com/Gunalan183/AI-Powered-Online-Exam-project.git
cd "AI-Powered-Online-Exam-project"
```

You should now see folders: `backend/`, `frontend/`, `ai_models/`, `documentation/`, plus markdown docs.

---

## Step 2 — Get the AI Model Files (IMPORTANT)

The `ai_models/` folder is **excluded from git** (`.gitignore`), so cloning does **not** bring the model weights. The app still runs without them, but **face/gaze/object proctoring will not work**. Download these two files into the `ai_models/` folder at the project root:

| File | Place at | Download |
|---|---|---|
| `face_landmarker.task` (~4 MB) | `ai_models/face_landmarker.task` | MediaPipe FaceLandmarker model — see link below |
| `yolov8n.pt` (~6 MB) | `ai_models/yolov8n.pt` | YOLOv8 nano weights — auto-downloads on first use, or direct link below |

Direct downloads (run in PowerShell from the project root):

```powershell
# YOLOv8 weights
curl -L -o ai_models/yolov8n.pt https://github.com/ultralytics/assets/releases/download/v8.3.0/yolov8n.pt

# MediaPipe FaceLandmarker
curl -L -o ai_models/face_landmarker.task "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task"
```

> **Alternative:** copy the whole `ai_models/` folder from the original developer's machine via USB/cloud drive.

A third model — **FaceNet weights** (~100 MB) — is downloaded automatically by `facenet-pytorch` the first time face verification runs. No manual step needed (just keep the internet connected on first use).

---

## Step 3 — Set Up MongoDB

You need a MongoDB database. Pick **one** option:

### Option A — MongoDB Atlas (recommended, free, no install)

1. Go to https://www.mongodb.com/cloud/atlas and create a free account.
2. Create a free **M0 cluster**.
3. Under **Database Access**, create a database user (username + password).
4. Under **Network Access**, add your IP address (or `0.0.0.0/0` temporarily for testing).
5. Click **Connect → Drivers**, copy the connection string — it looks like:

   ```
   mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```

6. Replace `<user>` and `<password>` with the credentials you created.

### Option B — Local MongoDB

1. Install MongoDB Community Server from https://www.mongodb.com/try/download/community.
2. It runs automatically on `mongodb://localhost:27017` — no URI changes needed.

---

## Step 4 — Backend Setup

```powershell
cd backend

# Create virtual environment
python -m venv .venv

# Activate it (Windows PowerShell)
.\.venv\Scripts\Activate.ps1

# If PowerShell blocks scripts, run once:
# Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned

# Install dependencies (this takes a while — torch is large)
pip install -r requirements.txt
```

> macOS/Linux equivalent: `python3 -m venv .venv && source .venv/bin/activate`

### Configure `.env`

Copy the example file and edit it:

```powershell
copy .env.example .env
```

Open `backend/.env` and set at minimum:

```env
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB_NAME=ai_exam_system
SECRET_KEY=<any-long-random-string>
```

Leave the `YOLO_*`, `GAZE_*`, `FACE_LANDMARKER_*` variables as defaults unless you need tuning.

### Start the backend

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Keep this terminal open. Verify it works by opening in a browser:

```
http://localhost:8000/api/health
```

Expected: JSON with `"status": "ok"` and database `"connected"`.

---

## Step 5 — Frontend Setup

Open a **second** terminal:

```powershell
cd frontend
npm install
npm run dev
```

Keep this terminal open too. Vite prints the URL — open:

```
http://localhost:5173
```

The frontend automatically proxies `/api` requests to `http://localhost:8000`, so no extra config is needed.

---

## Step 6 — Log In and Test

If the friend is using **your MongoDB Atlas database**, all existing accounts work:

| Role | Email | Password |
|---|---|---|
| Student | `student@test.com` | `password123` |
| Student | `student2@test.com` | `password123` |
| Faculty | `faculty@test.com` | `password123` |
| Admin | `admin@test.com` | `password123` |

If using a **fresh/empty MongoDB**, students can self-register at `/register`. Faculty and admin accounts must be created in the database directly (ask the project owner for a seed script).

### Quick smoke test

1. Log in as `faculty@test.com` → open **Schedule** → confirm exams load.
2. Log in as `student@test.com` → **My Examinations** → open an exam's instructions.
3. Allow webcam access → complete face verification → confirm the exam interface loads.

---

## Step 7 — Using the AI Proctoring Features

- The browser will ask for **camera permission** — allow it.
- During an exam, frames are sent to `/api/monitoring/frame-check` which runs face match + YOLO object detection + gaze tracking.
- First face-verification use downloads FaceNet weights (~100 MB) — may take a minute.
- On CPU-only machines detection works but is slower; that's normal.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `pip install` fails on torch/mediapipe | Install **Python 3.12** and recreate the venv |
| `ECONNREFUSED` / proxy errors in browser | Backend isn't running — start uvicorn on port 8000 |
| `/api/health` shows DB unreachable | Check `MONGODB_URI`; for Atlas, verify Network Access includes your IP |
| Face/gaze/object detection errors | Confirm `ai_models/` contains both model files (Step 2) |
| Login works but pages show no data | Same DB issue — or you're on a fresh DB with no accounts/exams |
| "Exam is outside its scheduled window" | The exam's start/end time doesn't include now — check Schedule page or DB |
| PowerShell won't run `Activate.ps1` | Run `Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned` once |
| Port already in use | Change `--port 8000` and update the Vite proxy target in `frontend/vite.config.ts` |

---

## Summary Checklist

- [ ] Git installed, repo cloned
- [ ] Python 3.12 + Node.js 18+ installed
- [ ] `ai_models/face_landmarker.task` and `ai_models/yolov8n.pt` downloaded
- [ ] MongoDB Atlas cluster created (or local MongoDB running)
- [ ] `backend/.venv` created, `requirements.txt` installed
- [ ] `backend/.env` configured with `MONGODB_URI`
- [ ] Backend running on `http://localhost:8000` (`/api/health` OK)
- [ ] Frontend running on `http://localhost:5173`
- [ ] Logged in with a test account and verified an exam loads
