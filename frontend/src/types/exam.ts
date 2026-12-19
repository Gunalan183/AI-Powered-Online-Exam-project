export type QuestionType = 'mcq' | 'descriptive'
export type ExamStatus = 'draft' | 'published' | 'closed'
export type AttemptStatus = 'in_progress' | 'submitted' | 'auto_submitted' | 'terminated'

export interface Exam {
  id: string
  title: string
  description: string | null
  faculty_id: string
  duration_minutes: number
  total_marks: number
  start_time: string
  end_time: string
  negative_marking: number
  randomize_questions: boolean
  randomize_options: boolean
  assigned_student_ids: string[]
  question_ids: string[]
  status: ExamStatus
  created_at: string
}

export interface Question {
  id: string
  exam_id: string
  type: QuestionType
  text: string
  options: string[] | null
  correct_option_index?: number | null
  marks: number
  order: number
  option_map?: number[]
}

export interface Attempt {
  id: string
  exam_id: string
  student_id: string
  start_time: string
  end_time: string | null
  attempt_status: AttemptStatus
  face_verification_status: string
  trust_score: number | null
  total_warnings: number
}

export interface StudentAnswer {
  id: string
  attempt_id: string
  question_id: string
  answer: unknown
  flagged_for_review: boolean
  saved_at: string
}

export interface ExamResult {
  id: string
  exam_id: string
  student_id: string
  attempt_id: string
  marks_obtained: number
  total_marks: number
  percentage: number
  published: boolean
  evaluated_at: string | null
}
