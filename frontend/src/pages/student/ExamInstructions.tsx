import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, Camera, CheckCircle2 } from 'lucide-react'
import api from '../../services/api'
import { Button, Card, PageHeader } from '../../components/ui'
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
    return <p className="text-sm text-slate-500">{error ?? 'Loading…'}</p>
  }

  const inProgress = attempt?.attempt_status === 'in_progress'
  const submitted = attempt && ['submitted', 'auto_submitted'].includes(attempt.attempt_status)

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={exam.title} subtitle="Read carefully before starting" />
      {exam.description && <p className="mb-6 text-sm text-slate-600 dark:text-slate-400">{exam.description}</p>}

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Duration', value: `${exam.duration_minutes} min` },
          { label: 'Total marks', value: exam.total_marks },
          { label: 'Negative marking', value: exam.negative_marking > 0 ? `−${exam.negative_marking}/wrong` : 'None' },
        ].map((s) => (
          <Card key={s.label} className="text-center">
            <p className="text-xs uppercase text-slate-400">{s.label}</p>
            <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">{s.value}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-6">
        <h2 className="font-semibold text-slate-900 dark:text-slate-100">Rules</h2>
        <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
          <li className="flex gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" /> The exam is timed from the moment you start. The timer is server-controlled.</li>
          <li className="flex gap-2"><Camera className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" /> Your webcam will be monitored by AI during the exam (face verification, phone detection, gaze tracking).</li>
          <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" /> Answers save automatically. You get one attempt.</li>
          <li className="flex gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" /> The exam auto-submits when time expires. Keep the tab focused.</li>
        </ul>
      </Card>

      <Card className="mt-6 border-amber-200 dark:border-amber-900">
        <h2 className="font-semibold text-slate-900 dark:text-slate-100">Privacy &amp; biometric consent</h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          During the exam your webcam captures periodic frames for AI proctoring: face verification, object
          detection (e.g. phones), and approximate gaze/head tracking. Frames are processed to detect events,
          suspicious-event evidence images may be stored for faculty review, and facial embeddings are encrypted.
          Trust scores are monitoring indicators, not proof of misconduct — you can ask faculty to review or
          dismiss flagged events. You may revoke consent or request deletion of your face data from your profile.
        </p>
        <label className="mt-3 flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5"
          />
          I consent to webcam capture and biometric/AI processing for exam proctoring.
        </label>
      </Card>

      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>}

      <div className="mt-6 flex gap-3">
        {submitted ? (
          <p className="text-sm text-emerald-600">This exam has already been submitted.</p>
        ) : inProgress ? (
          <Button onClick={() => navigate(`/student/exams/${examId}/take?attempt=${attempt.id}`)}>Resume exam</Button>
        ) : (
          <Button onClick={start} disabled={starting || (!consent && !consentGiven) || new Date() > new Date(exam.end_time)}>
            {starting ? 'Starting…' : 'Start examination'}
          </Button>
        )}
        <Button variant="secondary" onClick={() => navigate('/student/exams')}>Back</Button>
      </div>
    </div>
  )
}
