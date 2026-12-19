import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AlertTriangle, Camera, CheckCircle2, Flag, Save, ShieldAlert } from 'lucide-react'
import api from '../../services/api'
import WebcamCapture from '../../components/WebcamCapture'
import { Button, Card } from '../../components/ui'
import type { Attempt, Question, StudentAnswer } from '../../types/exam'

interface AnswerState {
  answer: unknown
  flagged: boolean
  saved: boolean
  saving: boolean
}

export default function ExamInterface() {
  const { examId } = useParams()
  const [params] = useSearchParams()
  const attemptId = params.get('attempt') ?? ''
  const navigate = useNavigate()

  const [attempt, setAttempt] = useState<Attempt | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [answers, setAnswers] = useState<Record<string, AnswerState>>({})
  const [current, setCurrent] = useState(0)
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [camStatus, setCamStatus] = useState<string>('initializing')
  const [camEvent, setCamEvent] = useState<string | null>(null)
  const [camSummary, setCamSummary] = useState<string | null>(null)
  const [gazeStatus, setGazeStatus] = useState<string | null>(null)
  const saveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({})
  const submittedRef = useRef(false)

  // Load attempt + questions + saved answers
  useEffect(() => {
    if (!attemptId) { navigate(`/student/exams/${examId}/instructions`); return }
    Promise.all([
      api.get<Attempt>(`/attempts/${attemptId}`),
      api.get<Question[]>(`/attempts/${attemptId}/questions`),
      api.get<StudentAnswer[]>(`/attempts/${attemptId}/answers`),
    ])
      .then(([att, qs, saved]) => {
        setAttempt(att.data)
        setQuestions(qs.data)
        const map: Record<string, AnswerState> = {}
        for (const s of saved.data) {
          map[s.question_id] = { answer: s.answer, flagged: s.flagged_for_review, saved: true, saving: false }
        }
        setAnswers(map)
      })
      .catch((e) => setError(e.response?.data?.detail ?? 'Could not load exam'))
  }, [attemptId, examId, navigate])

  // Countdown to server-side deadline (attempt.end_time holds the deadline while in progress)
  useEffect(() => {
    if (!attempt?.end_time) return
    const deadline = new Date(attempt.end_time).getTime()
    const tick = () => {
      const left = Math.max(0, Math.floor((deadline - Date.now()) / 1000))
      setSecondsLeft(left)
      if (left === 0 && !submittedRef.current) {
        submittedRef.current = true
        api.post(`/attempts/${attemptId}/submit`).finally(() => navigate('/student/results'))
      }
    }
    tick()
    const t = setInterval(tick, 1000)
    return () => clearInterval(t)
  }, [attempt, attemptId, navigate])

  // Browser tab-switch / focus-loss reporting. The backend deduplicates these
  // within a cooldown window; this only observes page visibility, not other apps.
  useEffect(() => {
    if (!attemptId) return
    const report = () => {
      api
        .post(`/monitoring/attempts/${attemptId}/client-event`, { event_type: 'BROWSER_TAB_SWITCH' })
        .then((res) => {
          if (res.data?.status === 'recorded') setCamEvent('BROWSER_TAB_SWITCH')
        })
        .catch(() => {})
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') report()
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('blur', report)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('blur', report)
    }
  }, [attemptId])

  const persist = useCallback(
    (questionId: string, state: AnswerState) => {
      state.saving = true
      setAnswers((a) => ({ ...a, [questionId]: { ...state } }))
      api
        .post(`/attempts/${attemptId}/answers`, {
          question_id: questionId,
          answer: state.answer,
          flagged_for_review: state.flagged,
        })
        .then(() => {
          setAnswers((a) => ({ ...a, [questionId]: { ...state, saved: true, saving: false } }))
        })
        .catch(() => {
          setAnswers((a) => ({ ...a, [questionId]: { ...state, saved: false, saving: false } }))
        })
    },
    [attemptId],
  )

  const updateAnswer = (q: Question, answer: unknown) => {
    const prev = answers[q.id] ?? { answer: undefined, flagged: false, saved: false, saving: false }
    const next: AnswerState = { ...prev, answer, saving: true, saved: false }
    setAnswers((a) => ({ ...a, [q.id]: next }))
    clearTimeout(saveTimers.current[q.id])
    saveTimers.current[q.id] = setTimeout(() => persist(q.id, next), 800)
  }

  const toggleFlag = (q: Question) => {
    const prev = answers[q.id] ?? { answer: undefined, flagged: false, saved: false, saving: false }
    persist(q.id, { ...prev, flagged: !prev.flagged })
  }

  const submit = async () => {
    if (!window.confirm('Submit your exam? You cannot change answers afterwards.')) return
    setSubmitting(true)
    try {
      await api.post(`/attempts/${attemptId}/submit`)
      submittedRef.current = true
      navigate('/student/results')
    } catch {
      setError('Submission failed. Please try again.')
      setSubmitting(false)
    }
  }

  // Periodic frame check (~every 15s) — face identity + YOLOv8 object detection
  const onFrame = useCallback(
    (dataUrl: string) => {
      api
        .post(`/monitoring/frame-check`, { attempt_id: attemptId, frame: dataUrl })
        .then((res) => {
          const d = res.data as {
            status: string
            event_type?: string
            face_status?: string
            warnings?: { event_type?: string }[]
            object_summary?: {
              mobile_phone_count?: number
              person_count?: number
              detection_count?: number
              error?: string
            } | null
            gaze_status?: string | null
            gaze_baseline_ready?: boolean | null
          }
          setCamStatus(d.status)
          setGazeStatus(d.gaze_status ?? null)
          const flagged = d.warnings?.find((w) => w.event_type)
          setCamEvent(flagged?.event_type ?? d.event_type ?? null)
          const summary = d.object_summary
          if (summary && !summary.error) {
            setCamSummary(
              `${summary.detection_count ?? 0} objects · ${summary.mobile_phone_count ?? 0} phones · ${summary.person_count ?? 0} persons`,
            )
            if ((summary.mobile_phone_count ?? 0) > 0) {
              setCamEvent('MOBILE_PHONE_DETECTED')
            }
          } else {
            setCamSummary(null)
          }
        })
        .catch(() => setCamStatus('error'))
    },
    [attemptId],
  )

  const q = questions[current]
  const state = q ? answers[q.id] : undefined

  const answeredCount = useMemo(
    () => questions.filter((qq) => answers[qq.id]?.answer !== undefined && answers[qq.id]?.answer !== null && answers[qq.id]?.answer !== '').length,
    [questions, answers],
  )
  const flaggedCount = useMemo(
    () => questions.filter((qq) => answers[qq.id]?.flagged).length,
    [questions, answers],
  )

  const fmt = (s: number) => `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

  if (error) return <p className="text-sm text-red-600">{error}</p>
  if (!attempt || questions.length === 0) {
    return <p className="text-sm text-slate-500">Loading exam…</p>
  }

  // Map displayed option index back to original index for randomized options
  const toOriginalIndex = (displayed: number) => (q?.option_map ? q.option_map[displayed] : displayed)

  return (
    <div className="flex min-h-[calc(100vh-8rem)] flex-col">
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900">
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Exam in progress</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {answeredCount}/{questions.length} answered · {flaggedCount} marked for review
          </p>
        </div>
        <div className="flex items-center gap-4">
          {state?.saving && <span className="flex items-center gap-1 text-xs text-slate-400"><Save className="h-3.5 w-3.5" /> Saving…</span>}
          {state?.saved && !state.saving && <span className="flex items-center gap-1 text-xs text-emerald-600"><CheckCircle2 className="h-3.5 w-3.5" /> Saved</span>}
          <span className={`font-mono text-lg font-bold ${secondsLeft !== null && secondsLeft < 300 ? 'text-red-600' : 'text-slate-900 dark:text-slate-100'}`}>
            {secondsLeft !== null ? fmt(secondsLeft) : '--:--'}
          </span>
          <Button variant="danger" onClick={submit} disabled={submitting}>
            {submitting ? 'Submitting…' : 'Submit exam'}
          </Button>
        </div>
      </div>

      {/* AI monitoring panel */}
      <div className="mb-4 flex items-center gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900">
        <WebcamCapture onCapture={onFrame} autoIntervalMs={15000} compact showPreview />
        <div className="text-sm">
          <p className="flex items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100">
            <Camera className="h-4 w-4 text-primary-600" /> AI proctoring active
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {camStatus === 'verified' && <span className="text-emerald-600">Identity verified</span>}
            {camStatus === 'warning' && <span className="text-amber-600">Warning: {camEvent?.replaceAll('_', ' ')}</span>}
            {camStatus === 'unverified' && <span className="text-slate-500">Face not enrolled — monitoring scene only</span>}
            {(camStatus === 'initializing' || camStatus === 'inactive') && <span>Camera initializing…</span>}
            {camStatus === 'error' && <span className="text-red-500">Frame check failed</span>}
          </p>
          {camSummary && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Scene: {camSummary}</p>}
          {gazeStatus && (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Gaze: {gazeStatus === 'calibrating' ? 'calibrating baseline…' : gazeStatus === 'calibrated' ? 'baseline ready' : gazeStatus === 'ok' ? 'tracking active' : gazeStatus.replaceAll('_', ' ')}
            </p>
          )}
          {camEvent && camStatus === 'warning' && (
            <p className="mt-1 flex items-center gap-1 text-xs text-amber-600"><ShieldAlert className="h-3.5 w-3.5" /> Event logged for faculty review</p>
          )}
        </div>
      </div>

      {secondsLeft !== null && secondsLeft < 300 && (
        <div className="mb-4 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          <AlertTriangle className="h-4 w-4" /> Less than 5 minutes remaining — the exam will auto-submit at 0:00.
        </div>
      )}

      <div className="flex flex-1 gap-6">
        {/* Question panel */}
        <Card className="flex-1">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-xs font-medium uppercase text-slate-400">Question {current + 1} of {questions.length}</p>
            <button onClick={() => toggleFlag(q)} className={`flex items-center gap-1 text-xs font-medium ${state?.flagged ? 'text-amber-600' : 'text-slate-400 hover:text-amber-600'}`}>
              <Flag className="h-3.5 w-3.5" /> {state?.flagged ? 'Unmark review' : 'Mark for review'}
            </button>
          </div>
          <h2 className="text-lg font-medium text-slate-900 dark:text-slate-100">{q.text}</h2>
          <p className="mt-1 text-xs text-slate-400">{q.marks} marks</p>

          <div className="mt-6 space-y-3">
            {q.type === 'mcq' && q.options?.map((opt, i) => {
              const selected = state?.answer === toOriginalIndex(i)
              return (
                <button
                  key={i}
                  onClick={() => updateAnswer(q, toOriginalIndex(i))}
                  className={`flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors ${
                    selected
                      ? 'border-primary-600 bg-primary-50 text-primary-800 dark:bg-primary-950 dark:text-primary-200'
                      : 'border-slate-200 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full border text-xs ${selected ? 'border-primary-600 bg-primary-600 text-white' : 'border-slate-300'}`}>
                    {String.fromCharCode(65 + i)}
                  </span>
                  {opt}
                </button>
              )
            })}
            {q.type === 'descriptive' && (
              <textarea
                rows={8}
                value={typeof state?.answer === 'string' ? state.answer : ''}
                onChange={(e) => updateAnswer(q, e.target.value)}
                placeholder="Type your answer…"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              />
            )}
          </div>

          <div className="mt-8 flex justify-between">
            <Button variant="secondary" disabled={current === 0} onClick={() => setCurrent((c) => c - 1)}>Previous</Button>
            <Button variant="secondary" disabled={current === questions.length - 1} onClick={() => setCurrent((c) => c + 1)}>Next</Button>
          </div>
        </Card>

        {/* Palette */}
        <Card className="w-56 shrink-0 self-start">
          <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">Questions</h3>
          <div className="grid grid-cols-5 gap-2">
            {questions.map((qq, i) => {
              const s = answers[qq.id]
              const answered = s?.answer !== undefined && s?.answer !== null && s?.answer !== ''
              const cls = i === current
                ? 'bg-primary-600 text-white'
                : s?.flagged
                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                  : answered
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              return (
                <button key={qq.id} onClick={() => setCurrent(i)} className={`flex h-9 items-center justify-center rounded-lg text-sm font-medium ${cls}`}>
                  {i + 1}
                </button>
              )
            })}
          </div>
          <div className="mt-4 space-y-1 text-xs text-slate-500 dark:text-slate-400">
            <p><span className="inline-block h-3 w-3 rounded bg-emerald-200" /> Answered</p>
            <p><span className="inline-block h-3 w-3 rounded bg-amber-200" /> Marked for review</p>
            <p><span className="inline-block h-3 w-3 rounded bg-slate-200" /> Not answered</p>
          </div>
        </Card>
      </div>
    </div>
  )
}
