"""Collection names and index definitions for the examination platform."""

COLLECTIONS = {
    "users": "users",
    "student_profiles": "student_profiles",
    "faculty_profiles": "faculty_profiles",
    "examinations": "examinations",
    "questions": "questions",
    "examination_assignments": "examination_assignments",
    "examination_attempts": "examination_attempts",
    "student_answers": "student_answers",
    "face_profiles": "face_profiles",
    "suspicious_events": "suspicious_events",
    "trust_scores": "trust_scores",
    "examination_results": "examination_results",
    "notifications": "notifications",
    "audit_logs": "audit_logs",
}


def ensure_indexes(db) -> None:
    db[COLLECTIONS["users"]].create_index("email", unique=True)
    db[COLLECTIONS["student_profiles"]].create_index("user_id", unique=True)
    db[COLLECTIONS["faculty_profiles"]].create_index("user_id", unique=True)
    db[COLLECTIONS["examinations"]].create_index("faculty_id")
    db[COLLECTIONS["examinations"]].create_index([("status", 1), ("start_time", 1)])
    db[COLLECTIONS["questions"]].create_index("exam_id")
    db[COLLECTIONS["examination_assignments"]].create_index(
        [("exam_id", 1), ("student_id", 1)], unique=True
    )
    db[COLLECTIONS["examination_attempts"]].create_index(
        [("exam_id", 1), ("student_id", 1)], unique=True
    )
    db[COLLECTIONS["examination_attempts"]].create_index("student_id")
    db[COLLECTIONS["student_answers"]].create_index(
        [("attempt_id", 1), ("question_id", 1)], unique=True
    )
    db[COLLECTIONS["face_profiles"]].create_index("student_id", unique=True)
    db[COLLECTIONS["suspicious_events"]].create_index("attempt_id")
    db[COLLECTIONS["suspicious_events"]].create_index([("exam_id", 1), ("timestamp", -1)])
    db[COLLECTIONS["suspicious_events"]].create_index("review_status")
    db[COLLECTIONS["trust_scores"]].create_index("attempt_id", unique=True)
    db[COLLECTIONS["examination_results"]].create_index(
        [("exam_id", 1), ("student_id", 1)], unique=True
    )
    db[COLLECTIONS["notifications"]].create_index([("user_id", 1), ("read", 1)])
    db[COLLECTIONS["audit_logs"]].create_index([("timestamp", -1)])
