# MASTER DEVELOPMENT PROMPT
## AI-POWERED ROLE-BASED ONLINE EXAMINATION SYSTEM WITH DEEP LEARNING-BASED FACE RECOGNITION AND INTELLIGENT CHEATING DETECTION

Act as a Senior Full-Stack Developer, AI Engineer, Deep Learning Engineer, UI/UX Designer, Database Architect, and Software Testing Engineer.

Your task is to design and develop a complete, production-style web application titled:

**AI-Powered Role-Based Online Examination System with Deep Learning-Based Face Recognition and Intelligent Cheating Detection.**

You must develop this application phase by phase. Build actual working frontend components, backend APIs, database integration, and AI models. Do not create a static UI-only project or simulate AI detection with random values.

==================================================
1. PROJECT OBJECTIVE
==================================================

Develop a secure online examination platform that allows educational institutions to conduct examinations with AI-powered identity verification and intelligent examination monitoring.

The application must:

- Verify student identity using deep learning-based face recognition.
- Capture and process webcam frames using OpenCV.
- Detect mobile phones and multiple persons using YOLOv8.
- Track eye movement and head orientation using MediaPipe.
- Identify suspicious examination activities.
- Generate warnings for suspicious events.
- Calculate an AI-based Trust Score for every examination attempt.
- Support role-based access for Admin, Faculty, and Students.
- Provide real-time examination monitoring.
- Automatically evaluate objective questions and generate results.

IMPORTANT:
All AI functionalities must be implemented using actual models and computer vision logic. Never display fake detection results or randomly generated suspicious activity.

==================================================
2. TECHNOLOGY STACK
==================================================

FRONTEND:
- React.js
- Vite
- TypeScript
- Tailwind CSS
- React Router DOM
- Axios
- Lucide React
- Recharts
- React Hook Form
- Zod

BACKEND:
- Python 3.11 or compatible version
- FastAPI
- Uvicorn
- Pydantic
- PyMongo
- JWT Authentication
- WebSockets

DATABASE:
- MongoDB
- MongoDB Atlas or local MongoDB

ARTIFICIAL INTELLIGENCE:
- PyTorch
- FaceNet or ArcFace for face recognition
- YOLOv8 for object detection
- MediaPipe for facial landmarks and eye tracking
- OpenCV for image processing
- NumPy
- Pillow

DEVELOPMENT TOOLS:
- VS Code
- Git
- GitHub
- Postman
- Python virtual environment
- Node.js LTS
- npm

Use compatible and maintained package versions. Check the installed package APIs before implementation instead of assuming that different library versions have identical interfaces.

==================================================
3. USER ROLES
==================================================

Implement three independent roles.

A. ADMIN

Admin must have complete system-level access.

Features:
- Admin login.
- Admin dashboard.
- Manage students.
- Manage faculty.
- Create and manage user accounts.
- Activate and deactivate users.
- Manage examinations.
- View all examination attempts.
- Monitor examination activities.
- View AI-generated suspicious activity reports.
- View Trust Score analytics.
- Generate system reports.
- Manage system settings.
- View system activity logs.

B. FACULTY

Faculty must have examination-level access.

Features:
- Faculty login.
- Faculty dashboard.
- Create examinations.
- Edit and delete examinations.
- Add MCQ questions.
- Add descriptive questions.
- Configure examination duration.
- Configure examination schedules.
- Assign examinations to students.
- Monitor live examinations.
- View student webcam monitoring status.
- Receive suspicious activity alerts.
- View individual student Trust Scores.
- Review suspicious activity evidence.
- Evaluate descriptive answers.
- Publish examination results.
- Generate examination performance reports.

C. STUDENT

Students must only access their own examination information.

Features:
- Student registration and login.
- Student profile management.
- Face registration.
- Face verification.
- View available examinations.
- View examination instructions.
- Camera and microphone permission checks.
- Start examination.
- Attend MCQ examinations.
- Attend descriptive examinations.
- View examination timer.
- Automatic answer saving.
- Automatic submission after time expiration.
- Receive examination warnings.
- View examination results.
- View examination history.
- View their own Trust Score and incident summaries where permitted.

Implement strict Role-Based Access Control (RBAC) on both frontend and backend.

==================================================
4. PHASE-BY-PHASE DEVELOPMENT
==================================================

Do not skip phases. Complete each phase, test it, and then proceed to the next phase.

------------------------------
PHASE 1: PROJECT INITIALIZATION AND ARCHITECTURE
------------------------------

First, inspect the existing project directory.

Create a clean full-stack project structure.

Suggested structure:

ai-examination-system/
│
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── hooks/
│   │   ├── context/
│   │   ├── types/
│   │   └── utils/
│   ├── public/
│   └── package.json
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── database/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── ai/
│   │   │   ├── face_recognition/
│   │   │   ├── object_detection/
│   │   │   ├── gaze_tracking/
│   │   │   └── image_processing/
│   │   ├── websocket/
│   │   └── main.py
│   ├── requirements.txt
│   └── .env.example
│
├── ai_models/
├── documentation/
└── README.md

Tasks:

1. Initialize React + Vite + TypeScript.
2. Configure Tailwind CSS.
3. Initialize Python FastAPI.
4. Configure MongoDB connectivity.
5. Create environment configuration.
6. Configure frontend/backend API communication.
7. Configure CORS securely.
8. Create reusable error-handling utilities.
9. Create API health-check endpoints.
10. Verify that frontend, backend, and database work independently.

Deliverables:
- Complete project structure.
- Dependency files.
- Environment variable examples.
- README setup instructions.
- Successful frontend and backend startup.

------------------------------
PHASE 2: PROFESSIONAL UI/UX AND AUTHENTICATION
------------------------------

Design a modern, professional examination management interface.

DESIGN REQUIREMENTS:

- Clean educational technology dashboard.
- Modern SaaS design.
- Professional typography.
- Consistent spacing.
- Responsive layout.
- Light and dark mode.
- Sidebar navigation.
- Top navigation bar.
- Professional data tables.
- Analytics cards.
- Charts and graphs.
- Loading indicators.
- Toast notifications.
- Confirmation dialogs.
- Empty states.
- Error states.

Create these pages:

PUBLIC PAGES:
- Landing Page.
- Login Page.
- Student Registration Page.
- Forgot Password Page.
- Unauthorized Access Page.

ADMIN PAGES:
- Admin Dashboard.
- Student Management.
- Faculty Management.
- Examination Management.
- Live Monitoring.
- AI Detection Reports.
- Trust Score Analytics.
- System Settings.

FACULTY PAGES:
- Faculty Dashboard.
- Create Examination.
- Manage Questions.
- Examination Schedule.
- Student Management.
- Live Examination Monitoring.
- Suspicious Activity Reports.
- Results and Analytics.

STUDENT PAGES:
- Student Dashboard.
- Student Profile.
- Face Registration.
- Available Examinations.
- Examination Instructions.
- Face Verification.
- Examination Interface.
- Examination Results.
- Examination History.

AUTHENTICATION REQUIREMENTS:

- JWT access token authentication.
- Password hashing using bcrypt or Argon2.
- Role-based protected routes.
- Secure backend authorization.
- Token expiration.
- Logout functionality.
- Input validation.
- Secure password reset workflow.

Never rely only on frontend route protection.

------------------------------
PHASE 3: DATABASE DESIGN AND BACKEND DEVELOPMENT
------------------------------

Create MongoDB collections with appropriate validation and indexes.

Required collections:

1. users
2. student_profiles
3. faculty_profiles
4. examinations
5. questions
6. examination_assignments
7. examination_attempts
8. student_answers
9. face_profiles
10. suspicious_events
11. trust_scores
12. examination_results
13. notifications
14. audit_logs

Important fields:

USERS:
- _id
- name
- email
- password_hash
- role
- account_status
- created_at

EXAMINATIONS:
- _id
- title
- description
- faculty_id
- duration
- total_marks
- start_time
- end_time
- questions
- assigned_students
- status

EXAMINATION ATTEMPTS:
- _id
- examination_id
- student_id
- start_time
- end_time
- attempt_status
- face_verification_status
- trust_score
- total_warnings

SUSPICIOUS EVENTS:
- _id
- examination_attempt_id
- student_id
- event_type
- confidence
- severity
- timestamp
- evidence_reference
- review_status
- faculty_feedback

TRUST SCORES:
- _id
- examination_attempt_id
- initial_score
- penalty_points
- final_score
- risk_level
- calculation_details

Create REST API endpoints for:

- Authentication.
- User management.
- Examination management.
- Question management.
- Examination assignments.
- Face registration and verification.
- Examination attempts.
- Answer submission.
- AI monitoring.
- Suspicious activity records.
- Trust Score calculation.
- Results.
- Reports.
- Notifications.

Use proper HTTP methods, request validation, response schemas, pagination, and error handling.

------------------------------
PHASE 4: ONLINE EXAMINATION ENGINE
------------------------------

Develop a complete working examination module.

FACULTY FUNCTIONALITIES:

- Create an examination.
- Add multiple-choice questions.
- Add descriptive questions.
- Set examination duration.
- Set examination start and end times.
- Set total marks.
- Configure negative marking.
- Randomize question order.
- Randomize answer options.
- Assign examinations to students.
- Publish and unpublish examinations.

STUDENT FUNCTIONALITIES:

- View available examinations.
- Read examination instructions.
- Complete camera permission checks.
- Start examination after identity verification.
- Answer MCQ questions.
- Answer descriptive questions.
- Navigate between questions.
- Mark questions for review.
- Save answers automatically.
- View remaining time.
- Submit examination.
- Automatically submit when time expires.

IMPORTANT:

- Save student answers to the backend.
- Do not store answers only in React state.
- Use server-controlled examination timing.
- Prevent unauthorized examination access.
- Handle browser refresh and temporary network disconnection.
- Avoid duplicate submissions.
- Keep an auditable examination attempt record.

------------------------------
PHASE 5: DEEP LEARNING-BASED FACE RECOGNITION
------------------------------

Implement actual face recognition using FaceNet or ArcFace.

Recommended workflow:

STEP 1: FACE REGISTRATION

- Student opens the face registration page.
- Request webcam permission.
- Capture multiple clear face images.
- Validate image quality.
- Detect the face using an appropriate face detector.
- Generate facial embeddings using the selected deep learning model.
- Store encrypted or otherwise securely protected facial embeddings.
- Associate the face profile with the authenticated student.

STEP 2: FACE VERIFICATION

Before the examination:

- Activate the webcam.
- Capture a live face image.
- Detect the face.
- Generate its facial embedding.
- Compare it with the registered embedding.
- Calculate similarity or distance.
- Apply a validated matching threshold.
- Return verified or verification-required status.

STEP 3: CONTINUOUS FACE VERIFICATION

During the examination:

- Capture periodic webcam frames.
- Detect the student's face.
- Compare the detected face with the registered identity.
- Detect face disappearance.
- Detect identity mismatch.
- Detect multiple faces using the appropriate face detector.
- Generate suspicious events when necessary.

Requirements:

- Handle low lighting.
- Handle different face angles.
- Handle temporary camera obstruction.
- Avoid unnecessary repeated alerts.
- Maintain timestamped verification records.

Add configurable liveness detection to reduce photo or video replay attacks. Do not claim that ordinary face matching alone guarantees liveness.

Do not automatically reject students based on a single low-confidence match.

------------------------------
PHASE 6: YOLOv8-BASED INTELLIGENT OBJECT DETECTION
------------------------------

Implement YOLOv8 object detection using an actual pretrained model.

Primary detection targets:

1. Mobile phone.
2. Person.
3. Other objects if supported by the selected model.

Implementation workflow:

1. Capture webcam frames.
2. Send frames to the Python AI processing service.
3. Process images using OpenCV.
4. Resize and normalize frames according to model requirements.
5. Run YOLOv8 inference.
6. Extract detected object classes.
7. Extract confidence scores.
8. Extract bounding box coordinates.
9. Identify mobile phone detections.
10. Identify multiple-person detections.
11. Generate timestamped suspicious events.

Example event structure:

{
  "event_type": "MOBILE_PHONE_DETECTED",
  "confidence": 0.91,
  "severity": "HIGH",
  "timestamp": "ISO_DATETIME",
  "review_status": "PENDING"
}

Create a detection overlay for development and faculty review.

Important:

- Use actual model inference.
- Do not randomly generate detections.
- Use configurable confidence thresholds.
- Prevent duplicate event generation from consecutive frames.
- Apply cooldown and event aggregation.
- Record model confidence and detection metadata.
- Never assume every detected object is evidence of cheating.

If the selected pretrained model does not support a required object class, document the limitation and provide a custom dataset training workflow.

------------------------------
PHASE 7: MEDIAPIPE-BASED EYE AND HEAD MOVEMENT TRACKING
------------------------------

Implement MediaPipe-based facial landmark tracking.

Required features:

1. Face landmark detection.
2. Eye landmark detection.
3. Eye aspect ratio calculation.
4. Approximate gaze direction estimation.
5. Head pose estimation.
6. Head orientation monitoring.
7. Repeated gaze deviation detection.

Implementation:

- Capture webcam frames.
- Process frames with OpenCV.
- Detect facial landmarks using MediaPipe.
- Extract eye coordinates.
- Calculate eye movement features.
- Estimate head orientation.
- Identify sustained or repeated gaze deviation.
- Generate monitoring events when configured conditions are met.

Use a calibrated baseline and configurable thresholds.

Avoid classifying a single glance away from the screen as cheating.

Create event types such as:

- REPEATED_GAZE_DEVIATION.
- EXCESSIVE_HEAD_TURN.
- FACE_NOT_VISIBLE.
- LANDMARK_TRACKING_FAILURE.

Important:

MediaPipe eye landmarks provide useful tracking information, but accurate gaze direction estimation requires calibration and validation. Clearly distinguish estimated gaze from precise eye tracking.

------------------------------
PHASE 8: INTELLIGENT CHEATING DETECTION AND TRUST SCORE ENGINE
------------------------------

Integrate all AI modules into a centralized suspicious activity detection engine.

Monitor:

- Face identity mismatch.
- Multiple face detection.
- Mobile phone detection.
- Face disappearance.
- Repeated gaze deviation.
- Excessive head movement.
- Browser tab switching.

Browser tab switching should be implemented using JavaScript visibilitychange and window focus events.

Do not claim that browser JavaScript can reliably detect every external application, operating-system activity, or second device.

SUSPICIOUS EVENT MANAGEMENT:

Each event must include:

- Student ID.
- Examination ID.
- Attempt ID.
- Event type.
- Timestamp.
- Confidence.
- Severity.
- Evidence reference.
- Review status.

TRUST SCORE ENGINE:

Initialize every examination attempt with a Trust Score of 100.

Use configurable penalty weights.

Example initial configuration:

- Mobile phone detection: 20 points.
- Multiple faces: 25 points.
- Face identity mismatch: 30 points.
- Repeated gaze deviation: 5 points.
- Repeated head movement: 5 points.
- Browser tab switching: 5 points.
- Face disappearance: 10 points.

These are illustrative weights and must be configurable.

Calculation:

Trust Score = max(0, 100 - Total Validated Penalty Points)

Apply penalties using event aggregation and cooldown logic so that the same continuous event does not generate unlimited deductions.

Provide:

- Current Trust Score.
- Initial Trust Score.
- Total penalties.
- Event breakdown.
- Risk classification.
- Timeline of suspicious events.

Example classifications:

- 80–100: Low Suspicion.
- 50–79: Moderate Suspicion.
- 0–49: High Suspicion.

The score is an examination monitoring indicator, not proof of misconduct.

Faculty must be able to review, dismiss, or confirm suspicious events. Support score recalculation after faculty review.

------------------------------
PHASE 9: REAL-TIME MONITORING DASHBOARD
------------------------------

Develop real-time monitoring using FastAPI WebSockets.

FACULTY LIVE MONITORING:

Display:

- Total students attending.
- Active examination attempts.
- Verified student identities.
- Face verification failures.
- Mobile phone detection alerts.
- Multiple face detection alerts.
- Gaze deviation alerts.
- Student camera status.
- Student Trust Scores.
- Suspicious event timeline.

Create an individual student monitoring view.

The dashboard should update when new events are received.

ADMIN ANALYTICS:

Create charts for:

- Total examinations.
- Total registered students.
- Examination completion statistics.
- Suspicious event distribution.
- Trust Score distribution.
- Student examination performance.
- AI detection statistics.

STUDENT DASHBOARD:

Display:

- Available examinations.
- Upcoming examinations.
- Completed examinations.
- Recent results.
- Examination history.
- Trust Score summaries.

Use real MongoDB data for all dashboards.

------------------------------
PHASE 10: RESULTS, TESTING, SECURITY AND DEPLOYMENT
------------------------------

RESULT GENERATION:

- Automatically evaluate MCQ answers.
- Calculate marks.
- Apply negative marking when configured.
- Allow faculty to evaluate descriptive answers.
- Calculate final results.
- Publish results.
- Generate individual reports.
- Maintain examination history.

TESTING:

Frontend:
- Authentication tests.
- Role-based route tests.
- Examination interface tests.
- Form validation tests.
- Responsive UI tests.

Backend:
- API tests.
- Database tests.
- Authentication tests.
- Authorization tests.
- Examination submission tests.
- WebSocket tests.

AI:
- Face recognition accuracy tests.
- Face verification false acceptance and rejection tests.
- YOLO object detection tests.
- Multiple-person detection tests.
- Gaze estimation tests.
- Head pose tests.
- Low-light testing.
- Real-time performance testing.

SECURITY:

- Password hashing.
- JWT protection.
- Input validation.
- Rate limiting.
- Secure CORS configuration.
- File upload validation.
- Secure environment variables.
- Role-based authorization.
- Evidence access restrictions.
- Protection against unauthorized examination access.
- Secure facial data storage.

PRIVACY:

- Obtain informed consent for webcam and biometric processing.
- Explain what data is collected and why.
- Restrict access to facial data and monitoring evidence.
- Define data retention and deletion policies.
- Avoid unnecessary storage of continuous webcam recordings.
- Provide a process for students to challenge incorrect flags.
- Do not automatically disqualify students using AI scores.

DEPLOYMENT:

- Frontend deployment.
- FastAPI backend deployment.
- MongoDB Atlas configuration.
- AI model configuration.
- Environment variable setup.
- Production CORS configuration.
- Deployment documentation.

Consider AI inference hardware requirements before selecting a hosting provider. If GPU hosting is unavailable, provide an optimized CPU inference option and explain its performance limitations.

==================================================
5. UI DESIGN REQUIREMENTS
==================================================

Create a premium, modern SaaS-style examination platform.

Use the following design direction:

- Professional educational technology dashboard.
- Clean white and subtle neutral backgrounds.
- Deep navy or blue primary color.
- Subtle gradients only where appropriate.
- Rounded cards.
- Clean sidebar navigation.
- Modern typography.
- Consistent icons.
- Professional tables.
- Responsive charts.
- Clear warning and success indicators.

STUDENT EXAMINATION INTERFACE:

The examination interface should contain:

- Examination title.
- Student information.
- Remaining timer.
- Question navigation panel.
- Question content.
- Answer options.
- Save and next buttons.
- Mark for review.
- Submit examination.
- Webcam monitoring panel.
- Camera status.
- AI monitoring status.
- Warning notification area.

Make the examination interface distraction-free and easy to use.

FACULTY LIVE MONITORING INTERFACE:

Include:

- Student monitoring cards.
- Camera preview where authorized.
- Student name and ID.
- Face verification status.
- Trust Score.
- Suspicious event count.
- Latest detected event.
- Individual monitoring action.
- Event review controls.

==================================================
6. DEVELOPMENT RULES
==================================================

Follow these instructions throughout development:

1. Build one phase at a time.
2. Never skip a phase.
3. Never replace actual functionality with dummy data.
4. Never generate random AI detection results.
5. Maintain a clean and scalable architecture.
6. Use reusable React components.
7. Use reusable FastAPI services.
8. Keep AI processing separate from ordinary API logic.
9. Validate every API request.
10. Connect every frontend module to its actual backend endpoint.
11. Use MongoDB for persistent application data.
12. Handle errors properly.
13. Keep sensitive credentials inside environment variables.
14. Add comments for complex AI algorithms.
15. Test every module before integration.
16. Maintain consistent naming conventions.
17. Avoid unnecessary dependencies.
18. Prefer free and open-source technologies.
19. Never claim a feature is complete unless it works.
20. Maintain a development progress document.

==================================================
7. PHASE COMPLETION REPORT
==================================================

After completing each phase, provide a report containing:

1. Phase name.
2. Features implemented.
3. Files and folders created.
4. Dependencies installed.
5. APIs implemented.
6. Database collections created or modified.
7. Testing performed.
8. Test results.
9. Known limitations.
10. Instructions to run the project.
11. Next phase requirements.

Maintain a PHASE_PROGRESS.md file.

Use the following status values:

- NOT STARTED
- IN PROGRESS
- COMPLETED
- TESTING REQUIRED
- BLOCKED

Do not mark a phase completed if its required functionality is not working.

==================================================
8. FINAL EXPECTED OUTPUT
==================================================

At the end of the development, deliver:

- Complete React frontend.
- Complete FastAPI backend.
- MongoDB database integration.
- Three role-based dashboards.
- Complete online examination module.
- Deep learning-based face recognition.
- YOLOv8 object detection.
- MediaPipe eye and head movement tracking.
- OpenCV webcam image processing.
- Intelligent suspicious activity detection.
- AI-based Trust Score calculation.
- Real-time faculty monitoring.
- Examination result generation.
- Reports and analytics.
- Secure authentication and authorization.
- Complete README documentation.
- Installation instructions.
- Environment variable documentation.
- Testing documentation.
- Deployment instructions.

==================================================
9. FIRST EXECUTION INSTRUCTION
==================================================

START WITH PHASE 1 ONLY.

Before writing code:

1. Inspect the available development environment.
2. Explain the proposed architecture.
3. Show the folder structure.
4. Identify dependencies.
5. Identify any potential compatibility issues.
6. Explain the implementation steps.

Then implement Phase 1 completely.

After Phase 1, run the application, test frontend/backend connectivity, and verify database connectivity.

Generate the phase completion report.

STOP after Phase 1 and wait for my instruction:

"PROCEED TO PHASE 2"

Continue in the same manner for every subsequent phase.

Do not attempt to generate the entire application in one response. Prioritize working, tested, maintainable software over generating large amounts of incomplete code.

**FINAL INSTRUCTION: Build a real, functional, secure AI-powered online examination platform. Every AI component must perform actual inference, every dashboard must use real backend data, and every examination workflow must be functional.**