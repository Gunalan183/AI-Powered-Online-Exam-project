# Privacy & Biometric Data Policy

This document describes what the AI proctoring features collect, why, and the
controls available to students. It implements the privacy requirements of the
project specification.

## What is collected

| Data | When | Purpose | Storage |
|---|---|---|---|
| Webcam frames (~1 per 15 s during an exam) | In-progress attempts | Face verification, object detection, gaze/head tracking | Processed in memory; annotated evidence JPEGs saved only when a suspicious event fires (`backend/storage/evidence/`) |
| Face embeddings (128-d FaceNet vectors) | Face registration + per-check verification | Exam identity verification | Encrypted at rest (Fernet, key derived from `SECRET_KEY`) in `face_profiles` |
| Gaze/head metrics | Per frame check | Approximate gaze deviation & head-turn events | Rolling state on the attempt document; event metadata in `suspicious_events` |
| Browser visibility/focus events | During exam | Tab-switch signal | `suspicious_events` record (type `BROWSER_TAB_SWITCH`) |
| Consent records | Consent grant/revoke | Proof of informed consent | `consent_records` collection |

## Consent

- Consent is **required** before face enrollment (`POST /api/face/register`)
  and before starting an exam attempt (`POST /api/attempts/start`). Both return
  `403` without an active `webcam_biometric` consent record.
- The exam instructions page shows a plain-language explanation and a checkbox;
  the choice is recorded server-side with a policy version.
- Consent can be revoked from the student profile page; revoking blocks new
  exam attempts until consent is given again.

## Access restrictions

- Face embeddings are never returned to any client.
- Evidence images are served only to the attempt owner, the exam's faculty, or
  admins (`GET /api/monitoring/evidence/{event_id}`).
- Suspicious events and trust scores are visible to the student (own attempts),
  the owning faculty, and admins.

## Retention & deletion

- Evidence images: retained while the exam record is retained; delete
  `backend/storage/evidence/<attempt_id>/` to purge.
- Face data: students can delete their profile anytime via
  `DELETE /api/face/profile` (Profile → Privacy & biometric data).
- Consent records: retained as the legal record of consent; revoke via
  `DELETE /api/consent`.
- Exam attempts, answers, results, and event logs are retained as academic
  records.

## Challenging flags & no auto-punishment

- Every AI event starts as `PENDING`; faculty must **confirm** or **dismiss**
  it. Dismissed events are excluded from trust-score recalculation.
- Trust scores are monitoring indicators, **not proof of misconduct** — the UI
  states this explicitly.
- Students can view their incident timeline (Exam history → Details) and
  discuss flags with faculty; there is no automatic disqualification path.

## Limitations (stated honestly)

- Browser tab-switch detection observes page visibility/focus only — it cannot
  detect other applications, operating-system activity, or second devices.
- Gaze estimation is approximate (iris landmarks + calibrated baseline), not
  precise eye tracking.
- Object detection uses a pretrained COCO model; unsupported object classes
  require a custom-trained model.
