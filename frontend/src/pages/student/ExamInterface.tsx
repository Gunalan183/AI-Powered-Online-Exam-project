import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Flag,
  GraduationCap,
  Loader2,
  Save,
  Send,
  ShieldAlert,
  ShieldCheck,
  Timer,
} from 'lucide-react'
import api from '../../services/api'
import WebcamCapture from '../../components/WebcamCapture'
import type { Attempt, Question, StudentAnswer } from '../../types/exam'

interface AnswerState {
  answer: unknown
  flagged: boolean
  saved: boolean
  saving: boolean
}

const OPTION_COLORS = [
  { ring: 'border-blue-300 bg-blue-50/60', badge: 'bg-blue-500', text: 'text-blue-700' },
  { ring: 'border-violet-300 bg-violet-50/60', badge: 'bg-violet-500', text: 'text-violet-700' },
  { ring: 'border-emerald-300 bg-emerald-50/60', badge: 'bg-emerald-500', text: 'text-emerald-700' },
  { ring: 'border-amber-300 bg-amber-50/60', badge: 'bg-amber-500', text: 'text-amber-700' },
]

const CAM_STATUS: Record<string, { label: string; cls: string }> = {
  verified: { label: 'Identity verified', cls: 'text-emerald-600' },
  warning: { label: 'Warning', cls: 'text-amber-600' },
  unverified: { label: 'Face not enrolled — monitoring scene only', cls: 'text-slate-500' },
  initializing: { label: 'Camera initializing…', cls: 'text-slate-400' },
  inactive: { label: 'Camera initializing…', cls: 'text-slate-400' },
  error: { label: 'Frame check failed', cls: 'text-red-500' },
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
  const [showConfirm, setShowConfirm] = useState(false)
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

  const submit = () => setShowConfirm(true)

  const doSubmit = async () => {
    setShowConfirm(false)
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
  const progressPct = questions.length ? Math.round((answeredCount / questions.length) * 100) : 0
  const lowTime = secondsLeft !== null && secondsLeft < 300

  if (error) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
        <ShieldAlert className="mx-auto h-8 w-8 text-red-500" />
        <p className="mt-2 text-sm font-medium text-red-700">{error}</p>
        <button onClick={() => navigate('/student/exams')} className="mt-4 rounded-xl bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-700">
          Back to exams
        </button>
      </div>
    )
  }
  if (!attempt || questions.length === 0) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-4 text-sm text-slate-500 shadow-sm">
          <Loader2 className="h-4 w-4 animate-spin text-primary-600" /> Loading exam…
        </div>
      </div>
    )
  }

  // Map displayed option index back to original index for randomized options
  const toOriginalIndex = (displayed: number) => (q?.option_map ? q.option_map[displayed] : displayed)

  const camInfo = CAM_STATUS[camStatus] ?? CAM_STATUS.initializing

  return (
    <div className="flex min-h-[calc(100vh-8rem)] flex-col">
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary-200 bg-white px-5 py-3.5 shadow-sm dark:border-primary-900/50 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-violet-600 text-white shadow-md">
            <GraduationCap className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">Exam in progress</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {answeredCount}/{questions.length} answered · {flaggedCount} marked for review
            </p>
          </div>
          {/* Progress bar */}
          <div className="ml-3 hidden w-32 sm:block">
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all" style={{ width: `${progressPct}%` }} />
            </div>
            <p className="mt-1 text-[10px] font-semibold text-slate-400">{progressPct}% complete</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {(state?.saving || state?.saved) && (
            <span className={`flex items-center gap-1 text-xs font-medium ${state.saving ? 'text-slate-400' : 'text-emerald-600'}`}>
              {state.saving ? <><Save className="h-3.5 w-3.5 animate-pulse" /> Saving…</> : <><CheckCircle2 className="h-3.5 w-3.5" /> Saved</>}
            </span>
          )}
          <div className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-sm font-bold ${
            lowTime ? 'bg-red-100 text-red-700 animate-pulse' : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
          }`}>
            <Timer className={`h-4 w-4 ${lowTime ? 'text-red-500' : 'text-primary-600'}`} />
            {secondsLeft !== null ? fmt(secondsLeft) : '--:--'}
          </div>
          <button
            onClick={submit}
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-red-500 to-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-red-600/25 transition-all hover:brightness-110 disabled:opacity-50"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {submitting ? 'Submitting…' : 'Submit exam'}
          </button>
        </div>
      </div>

      {/* AI monitoring strip */}
      <div className="mb-4 flex items-center gap-4 rounded-2xl border border-emerald-200 bg-white px-4 py-3 shadow-sm dark:border-emerald-900/50 dark:bg-slate-900">
        <div className="shrink-0 rounded-xl bg-slate-950 p-1">
          <WebcamCapture onCapture={onFrame} autoIntervalMs={15000} compact showPreview />
        </div>
        <div className="min-w-0 text-sm">
          <p className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
            <ShieldCheck className="h-4 w-4 text-emerald-600" /> AI proctoring active
            <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" /> LIVE
            </span>
          </p>
          <p className="mt-0.5 text-xs">
            <span className={camInfo.cls}>
              {camStatus === 'warning' ? `${camInfo.label}: ${camEvent?.replaceAll('_', ' ')}` : camInfo.label}
            </span>
            {gazeStatus && (
              <span className="text-slate-400">
                {' · '}Gaze: {gazeStatus === 'calibrating' ? 'calibrating…' : gazeStatus === 'calibrated' ? 'baseline ready' : gazeStatus === 'ok' ? 'tracking' : gazeStatus.replaceAll('_', ' ')}
              </span>
            )}
          </p>
          {camSummary && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Scene: {camSummary}</p>}
          {camEvent && camStatus === 'warning' && (
            <p className="mt-1 flex items-center gap-1 text-xs font-medium text-amber-600">
              <ShieldAlert className="h-3.5 w-3.5" /> Event logged for faculty review
            </p>
          )}
        </div>
      </div>

      {lowTime && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          <AlertTriangle className="h-4 w-4" /> Less than 5 minutes remaining — the exam will auto-submit at 0:00.
        </div>
      )}

      <div className="flex flex-1 gap-6">
        {/* Question panel */}
        <div className="flex-1 overflow-hidden rounded-2xl border border-primary-200 bg-white shadow-sm dark:border-primary-900/50 dark:bg-slate-900">
          <div className="border-b border-slate-100 px-6 py-4 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-primary-100 px-2.5 py-1 text-xs font-bold text-primary-700 dark:bg-primary-950 dark:text-primary-300">
                  Q{current + 1}
                </span>
                <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  of {questions.length}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                  <Award className="h-3 w-3" /> {q.marks} marks
                </span>
                <button
                  onClick={() => toggleFlag(q)}
                  className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                    state?.flagged ? 'bg-amber-100 text-amber-700' : 'text-slate-400 hover:bg-slate-100 hover:text-amber-600'
                  }`}
                >
                  <Flag className="h-3 w-3" /> {state?.flagged ? 'Flagged' : 'Mark for review'}
                </button>
              </div>
            </div>
          </div>

          <div className="p-6">
            <h2 className="text-lg font-semibold leading-relaxed text-slate-900 dark:text-slate-100">{q.text}</h2>
            <p className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-400">
              {q.type === 'mcq' ? 'Multiple choice' : 'Descriptive answer'}
            </p>

            <div className="mt-6 space-y-3">
              {q.type === 'mcq' && q.options?.map((opt, i) => {
                const selected = state?.answer === toOriginalIndex(i)
                const c = OPTION_COLORS[i % OPTION_COLORS.length]
                return (
                  <button
                    key={i}
                    onClick={() => updateAnswer(q, toOriginalIndex(i))}
                    className={`flex w-full items-center gap-3 rounded-xl border-2 px-4 py-3.5 text-left text-sm font-medium transition-all ${
                      selected
                        ? `${c.ring} shadow-sm`
                        : 'border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white transition-colors ${
                      selected ? c.badge : 'bg-slate-200 text-slate-500'
                    }`}>
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span className={selected ? c.text : ''}>{opt}</span>
                    {selected && <CheckCircle2 className={`ml-auto h-4 w-4 ${c.badge.replace('bg-', 'text-')}`} />}
                  </button>
                )
              })}
              {q.type === 'descriptive' && (
                <div className="relative">
                  <textarea
                    rows={9}
                    value={typeof state?.answer === 'string' ? state.answer : ''}
                    onChange={(e) => updateAnswer(q, e.target.value)}
                    placeholder="Type your answer here…"
                    className="w-full resize-y rounded-xl border-2 border-slate-200 bg-slate-50/50 px-4 py-3 text-sm leading-relaxed transition-all focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-primary-500/10 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-100"
                  />
                  <span className="absolute bottom-3 right-3 text-[10px] font-medium text-slate-400">
                    {typeof state?.answer === 'string' ? state.answer.length : 0} chars
                  </span>
                </div>
              )}
            </div>

            <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5 dark:border-slate-800">
              <button
                onClick={() => setCurrent((c) => c - 1)}
                disabled={current === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-all hover:border-slate-300 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <span className="text-xs text-slate-400">Answers save automatically</span>
              {current === questions.length - 1 ? (
                <button
                  onClick={submit}
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-emerald-600/25 transition-all hover:brightness-110 disabled:opacity-50"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  Finish &amp; submit
                </button>
              ) : (
                <button
                  onClick={() => setCurrent((c) => c + 1)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-primary-500 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-primary-600/25 transition-all hover:brightness-110"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Palette */}
        <div className="w-60 shrink-0 self-start overflow-hidden rounded-2xl border border-violet-200 bg-white shadow-sm dark:border-violet-900/50 dark:bg-slate-900">
          <div className="border-b border-violet-100 bg-gradient-to-r from-violet-50 to-white px-4 py-3 dark:border-violet-900/40 dark:from-violet-950/40">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Eye className="h-4 w-4 text-violet-600" /> Question palette
            </h3>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all" style={{ width: `${progressPct}%` }} />
            </div>
            <p className="mt-1 text-[10px] font-semibold text-slate-400">{answeredCount}/{questions.length} answered</p>
          </div>
          <div className="grid grid-cols-5 gap-2 p-4">
            {questions.map((qq, i) => {
              const s = answers[qq.id]
              const answered = s?.answer !== undefined && s?.answer !== null && s?.answer !== ''
              const cls = i === current
                ? 'bg-gradient-to-br from-primary-500 to-violet-600 text-white shadow-md shadow-primary-600/30 scale-105'
                : s?.flagged
                  ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-300 dark:bg-amber-950 dark:text-amber-300'
                  : answered
                    ? 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-500 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-400'
              return (
                <button
                  key={qq.id}
                  onClick={() => setCurrent(i)}
                  title={s?.flagged ? 'Marked for review' : answered ? 'Answered' : 'Not answered'}
                  className={`flex h-9 items-center justify-center rounded-lg text-sm font-bold transition-all hover:scale-105 ${cls}`}
                >
                  {i + 1}
                </button>
              )
            })}
          </div>
          <div className="space-y-1.5 border-t border-slate-100 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <p className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-emerald-400" /> Answered</p>
            <p className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-amber-400" /> Marked for review</p>
            <p className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-slate-300" /> Not answered</p>
            <p className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-gradient-to-br from-primary-500 to-violet-600" /> Current</p>
          </div>
        </div>
      </div>

      {/* Submit confirmation modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center gap-3 border-b border-slate-100 bg-gradient-to-r from-amber-50 to-orange-50 px-6 py-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-bold text-slate-900">Submit your exam?</h3>
                <p className="text-xs text-slate-500">This action cannot be undone</p>
              </div>
            </div>
            <div className="px-6 py-5">
              <p className="text-sm leading-relaxed text-slate-600">
                You <strong>cannot change answers afterwards</strong>. Once submitted, your exam is finalized and sent for evaluation.
              </p>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-emerald-50 px-3 py-2.5">
                  <p className="text-lg font-bold text-emerald-600">{answeredCount}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-600/70">Answered</p>
                </div>
                <div className="rounded-xl bg-amber-50 px-3 py-2.5">
                  <p className="text-lg font-bold text-amber-600">{flaggedCount}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-600/70">Flagged</p>
                </div>
                <div className="rounded-xl bg-red-50 px-3 py-2.5">
                  <p className="text-lg font-bold text-red-600">{questions.length - answeredCount}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-red-600/70">Unanswered</p>
                </div>
              </div>
              {questions.length - answeredCount > 0 && (
                <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700">
                  You still have {questions.length - answeredCount} unanswered question{questions.length - answeredCount === 1 ? '' : 's'}.
                </p>
              )}
            </div>
            <div className="flex gap-3 border-t border-slate-100 bg-slate-50/60 px-6 py-4">
              <button
                onClick={() => setShowConfirm(false)}
                disabled={submitting}
                className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50 disabled:opacity-50"
              >
                Keep writing
              </button>
              <button
                onClick={doSubmit}
                disabled={submitting}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-500 to-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-red-600/25 transition-all hover:brightness-110 disabled:opacity-50"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {submitting ? 'Submitting…' : 'Yes, submit exam'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
