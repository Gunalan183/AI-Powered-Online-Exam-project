import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CalendarClock,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  FileWarning,
  Loader2,
  Lock,
  Play,
  RotateCcw,
  ShieldCheck,
  Timer,
} from 'lucide-react'
import api from '../../services/api'
import type { Attempt, Exam as ExamType } from '../../types/exam'

export default function ExamInstructions() {
  const { examId } = useParams()
  const navigate = useNavigate()
  const [exam, setExam] = useState<ExamType | null>(null)
  const [attempt, setAttempt] = useState<Attempt | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)
  const [consent, setConsent] = useState(false)
  const [consentGiven, setConsentGiven] = useState(false)

  useEffect(() => {
    api.get<ExamType>(`/exams/${examId}`).then((r) => setExam(r.data)).catch((e) => setError(e.response?.data?.detail ?? 'Exam not found'))
    api.get<Attempt[]>('/attempts/mine').then((r) => {
      const existing = r.data.find((a) => a.exam_id === examId)
      if (existing) setAttempt(existing)
    }).catch(() => {})
    api.get<{ consent_type: string; granted: boolean }[]>('/consent/status')
      .then((r) => {
        if (r.data.some((c) => c.consent_type === 'webcam_biometric' && c.granted)) {
          setConsentGiven(true)
          setConsent(true)
        }
      })
      .catch(() => {})
  }, [examId])

  const start = async () => {
    setStarting(true)
    setError(null)
    try {
      if (!consentGiven) {
        await api.post('/consent', { consent_type: 'webcam_biometric', granted: true })
        setConsentGiven(true)
      }
      const res = await api.post<Attempt>('/attempts/start', { exam_id: examId })
      navigate(`/student/exams/${examId}/verify?attempt=${res.data.id}`)
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(detail ?? 'Could not start the exam')
      setStarting(false)
    }
  }

  if (!exam) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" /> {error ?? 'Loading exam…'}
        </div>
      </div>
    )
  }

  const inProgress = attempt?.attempt_status === 'in_progress'
  const submitted = attempt && ['submitted', 'auto_submitted'].includes(attempt.attempt_status)
  const windowClosed = new Date() > new Date(exam.end_time)
  const windowOpen = new Date() >= new Date(exam.start_time) && !windowClosed

  const statusBadge = submitted
    ? { label: 'Submitted', cls: 'bg-slate-100 text-slate-500 ring-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700' }
    : inProgress
      ? { label: 'In progress', cls: 'bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-950/60 dark:text-blue-300' }
      : windowOpen
        ? { label: 'Open now', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/60 dark:text-emerald-300' }
        : { label: 'Scheduled', cls: 'bg-violet-50 text-violet-700 ring-violet-600/20 dark:bg-violet-950/60 dark:text-violet-300' }

  const canStart = !submitted && !inProgress && !windowClosed && (consent || consentGiven) && !starting

  return (
    <div className="mx-auto max-w-3xl">
      {/* Header */}
      <button
        onClick={() => navigate('/student/exams')}
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
      >
        <ArrowLeft className="h-4 w-4" /> All examinations
      </button>

      <div className="relative overflow-hidden rounded-3xl border border-primary-200 bg-white p-6 shadow-sm dark:border-primary-900/50 dark:bg-slate-900 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-primary-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-violet-500/10 blur-3xl" />
        <div className="relative">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-violet-600 text-white shadow-lg shadow-primary-600/30">
                <ClipboardCheck className="h-7 w-7" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-2xl">
                  {exam.title}
                </h1>
                <p className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <CalendarClock className="h-3.5 w-3.5" />
                  {new Date(exam.start_time).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  {' — '}
                  {new Date(exam.end_time).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ${statusBadge.cls}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${inProgress || windowOpen ? 'animate-pulse bg-current' : 'bg-current'}`} />
              {statusBadge.label}
            </span>
          </div>
          {exam.description && (
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {exam.description}
            </p>
          )}
        </div>
      </div>

      {/* Stat cards */}
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        {[
          {
            icon: Timer,
            label: 'Duration',
            value: `${exam.duration_minutes} min`,
            sub: 'Server-controlled timer',
            tile: 'from-blue-500/15 to-blue-600/15',
            border: 'border-blue-200 dark:border-blue-900/50',
            iconColor: 'text-blue-600 dark:text-blue-400',
          },
          {
            icon: Award,
            label: 'Total marks',
            value: String(exam.total_marks),
            sub: exam.question_ids?.length ? `${exam.question_ids.length} questions` : undefined,
            tile: 'from-violet-500/15 to-violet-600/15',
            border: 'border-violet-200 dark:border-violet-900/50',
            iconColor: 'text-violet-600 dark:text-violet-400',
          },
          {
            icon: FileWarning,
            label: 'Negative marking',
            value: exam.negative_marking > 0 ? `−${exam.negative_marking}` : 'None',
            sub: exam.negative_marking > 0 ? 'per wrong answer' : 'No penalty',
            tile: exam.negative_marking > 0 ? 'from-red-500/15 to-red-600/15' : 'from-emerald-500/15 to-emerald-600/15',
            border: exam.negative_marking > 0 ? 'border-red-200 dark:border-red-900/50' : 'border-emerald-200 dark:border-emerald-900/50',
            iconColor: exam.negative_marking > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400',
          },
        ].map((s) => (
          <div
            key={s.label}
            className={`relative overflow-hidden rounded-2xl border bg-white p-4 shadow-sm transition-shadow hover:shadow-md dark:bg-slate-900 ${s.border}`}
          >
            <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${s.tile.replace('/15', '')}`} />
            <div className="flex items-center gap-3">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${s.tile}`}>
                <s.icon className={`h-5 w-5 ${s.iconColor}`} />
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">{s.label}</p>
                <p className="text-lg font-bold text-slate-900 dark:text-slate-100">{s.value}</p>
              </div>
            </div>
            {s.sub && <p className="mt-2 text-xs text-slate-400">{s.sub}</p>}
          </div>
        ))}
      </div>

      {/* Rules */}
      <section className="mt-6 rounded-2xl border border-cyan-200 bg-white p-6 shadow-sm dark:border-cyan-900/50 dark:bg-slate-900">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <ShieldCheck className="h-4 w-4 text-cyan-600 dark:text-cyan-400" /> Exam rules
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {[
            { icon: Timer, color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-950/40', text: 'The exam is timed from the moment you start. The countdown is server-controlled — refreshing won\u2019t pause it.' },
            { icon: Camera, color: 'text-primary-600 dark:text-primary-400', bg: 'bg-primary-50 dark:bg-primary-950/40', text: 'Your webcam is monitored by AI during the exam: face verification, phone/object detection, and approximate gaze & head tracking.' },
            { icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-950/40', text: 'Answers save automatically as you go. You get one attempt per exam.' },
            { icon: AlertTriangle, color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-950/40', text: 'The exam auto-submits when time expires. Keep this tab focused — switching tabs is logged.' },
          ].map((r, i) => (
            <li key={i} className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/50 p-3 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-800/30 dark:text-slate-400">
              <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${r.bg}`}>
                <r.icon className={`h-3.5 w-3.5 ${r.color}`} />
              </span>
              {r.text}
            </li>
          ))}
        </ul>
      </section>

      {/* Consent */}
      <section className={`mt-6 rounded-2xl border p-6 transition-colors ${
        consent || consentGiven
          ? 'border-primary-300 bg-primary-50/50 dark:border-primary-800 dark:bg-primary-950/30'
          : 'border-amber-200 bg-amber-50/50 dark:border-amber-900/40 dark:bg-amber-950/20'
      }`}>
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <Lock className="h-4 w-4 text-amber-600 dark:text-amber-400" /> Privacy &amp; biometric consent
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          During the exam your webcam captures periodic frames for AI proctoring: face verification, object
          detection (e.g. phones), and approximate gaze/head tracking. Frames are processed to detect events,
          suspicious-event evidence images may be stored for faculty review, and facial embeddings are encrypted.
          Trust scores are monitoring indicators, not proof of misconduct — you can ask faculty to review or
          dismiss flagged events. You may revoke consent or request deletion of your face data from your profile.
        </p>
        <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-white/60 bg-white/70 p-3.5 dark:border-slate-700 dark:bg-slate-900/60">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
          />
          <span className="text-sm text-slate-700 dark:text-slate-300">
            I consent to webcam capture and biometric/AI processing for exam proctoring.
            {!consent && !consentGiven && (
              <span className="mt-0.5 block text-xs text-amber-600 dark:text-amber-400">
                Required before you can start this exam.
              </span>
            )}
          </span>
        </label>
      </section>

      {/* Actions */}
      {error && (
        <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-300">
          <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {submitted ? (
          <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-3 text-sm font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" /> This exam has already been submitted.
          </div>
        ) : inProgress ? (
          <button
            onClick={() => navigate(`/student/exams/${examId}/take?attempt=${attempt.id}`)}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition-all hover:brightness-110"
          >
            <RotateCcw className="h-4 w-4" /> Resume exam
          </button>
        ) : (
          <button
            onClick={start}
            disabled={!canStart || windowClosed}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-600/25 transition-all hover:shadow-primary-500/40 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
          >
            {starting ? (
              <><Loader2 className="h-4 w-4 animate-spin" /> Starting…</>
            ) : windowClosed ? (
              <><CalendarClock className="h-4 w-4" /> Exam window closed</>
            ) : (
              <><Play className="h-4 w-4" /> Start examination</>
            )}
          </button>
        )}
        <button
          onClick={() => navigate('/student/exams')}
          className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Back
        </button>
        {!consent && !consentGiven && !submitted && !inProgress && (
          <p className="text-xs text-amber-600 dark:text-amber-400">
            Check the consent box above to enable the start button.
          </p>
        )}
      </div>
    </div>
  )
}
