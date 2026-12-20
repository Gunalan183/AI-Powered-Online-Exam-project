from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field

QuestionType = Literal["mcq", "descriptive"]
ExamStatus = Literal["draft", "published", "closed"]
AttemptStatus = Literal["in_progress", "submitted", "auto_submitted", "terminated"]
Severity = Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]
ReviewStatus = Literal["PENDING", "CONFIRMED", "DISMISSED"]


# ---------- Exams & questions ----------


class QuestionCreate(BaseModel):
    type: QuestionType = "mcq"
    text: str = Field(min_length=1)
    options: list[str] | None = None  # required for mcq
    correct_option_index: int | None = None  # mcq only, hidden from students
    marks: float = Field(default=1.0, gt=0)
    order: int = 0


class QuestionOut(QuestionCreate):
    id: str
    exam_id: str

    model_config = {"populate_by_name": True}


class ExamCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str | None = None
    duration_minutes: int = Field(gt=0, le=720)
    total_marks: float = Field(gt=0)
    start_time: datetime
    end_time: datetime
    negative_marking: float = Field(default=0.0, ge=0)
    randomize_questions: bool = False
    randomize_options: bool = False
    assigned_student_ids: list[str] = []
    question_ids: list[str] = []


class ExamUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=200)
    description: str | None = None
    duration_minutes: int | None = Field(default=None, gt=0, le=720)
    total_marks: float | None = Field(default=None, gt=0)
    start_time: datetime | None = None
    end_time: datetime | None = None
    negative_marking: float | None = Field(default=None, ge=0)
    randomize_questions: bool | None = None
    randomize_options: bool | None = None
    status: ExamStatus | None = None


class ExamRescheduleRequest(BaseModel):
    start_time: datetime
    end_time: datetime
    student_ids: list[str] = Field(min_length=1)


class ExamOut(BaseModel):
    id: str
    title: str
    description: str | None
    faculty_id: str
    duration_minutes: int
    total_marks: float
    start_time: datetime
    end_time: datetime
    negative_marking: float
    randomize_questions: bool
    randomize_options: bool
    assigned_student_ids: list[str]
    question_ids: list[str]
    status: ExamStatus
    created_at: datetime

    model_config = {"populate_by_name": True}


class AssignmentOut(BaseModel):
    id: str
    exam_id: str
    student_id: str
    assigned_at: datetime

    model_config = {"populate_by_name": True}


# ---------- Attempts & answers ----------


class AttemptStartRequest(BaseModel):
    exam_id: str


class AttemptOut(BaseModel):
    id: str
    exam_id: str
    student_id: str
    start_time: datetime
    end_time: datetime | None
    attempt_status: AttemptStatus
    face_verification_status: str
    trust_score: float | None
    total_warnings: int

    model_config = {"populate_by_name": True}


class AnswerSaveRequest(BaseModel):
    question_id: str
    answer: Any  # option index (int) for mcq, text for descriptive
    flagged_for_review: bool = False


class AnswerOut(BaseModel):
    id: str
    attempt_id: str
    question_id: str
    answer: Any
    flagged_for_review: bool
    saved_at: datetime

    model_config = {"populate_by_name": True}


# ---------- Suspicious events / trust scores ----------


class SuspiciousEventCreate(BaseModel):
    exam_id: str
    attempt_id: str
    student_id: str
    event_type: str
    confidence: float = Field(ge=0, le=1)
    severity: Severity = "MEDIUM"
    evidence_reference: str | None = None


class SuspiciousEventOut(BaseModel):
    id: str
    exam_id: str
    attempt_id: str
    student_id: str
    event_type: str
    confidence: float
    severity: str
    timestamp: datetime
    evidence_reference: str | None
    metadata: dict[str, Any] | None = None
    review_status: ReviewStatus
    faculty_feedback: str | None

    model_config = {"populate_by_name": True}


class EventReviewRequest(BaseModel):
    review_status: ReviewStatus
    faculty_feedback: str | None = None


class TrustScoreOut(BaseModel):
    id: str
    attempt_id: str
    initial_score: float
    penalty_points: float
    final_score: float
    risk_level: str
    calculation_details: dict

    model_config = {"populate_by_name": True}


# ---------- Results / notifications / face profiles ----------


class ResultOut(BaseModel):
    id: str
    exam_id: str
    student_id: str
    attempt_id: str
    marks_obtained: float
    total_marks: float
    percentage: float
    published: bool
    evaluated_at: datetime | None

    model_config = {"populate_by_name": True}


class NotificationOut(BaseModel):
    id: str
    user_id: str
    title: str
    message: str
    read: bool
    created_at: datetime

    model_config = {"populate_by_name": True}


class FaceProfileOut(BaseModel):
    id: str
    student_id: str
    embedding_count: int
    created_at: datetime
    verified_count: int
    last_verified_at: datetime | None

    model_config = {"populate_by_name": True}
