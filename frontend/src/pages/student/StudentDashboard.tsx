import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpenCheck, ClipboardCheck, Star } from 'lucide-react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { Card, EmptyState, PageHeader } from '../../components/ui'
import type { Attempt, Exam as ExamType, ExamResult } from '../../types/exam'

export default function StudentDashboard() {
  const { user } = useAuth()
  const [exams, setExams] = useState<ExamType[]>([])
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [results, setResults] = useState<ExamResult[]>([])

  useEffect(() => {
    api.get<ExamType[]>('/exams').then((r) => setExams(r.data)).catch(() => {})
    api.get<Attempt[]>('/attempts/mine').then((r) => setAttempts(r.data)).catch(() => {})
    api.get<ExamResult[]>('/results/mine').then((r) => setResults(r.data)).catch(() => {})
  }, [])

  const inProgress = attempts.filter((a) => a.attempt_status === 'in_progress')
  const now = Date.now()
  const upcoming = exams
    .filter((e) => new Date(e.start_time).getTime() > now)
    .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime())
  const trustAttempts = attempts.filter((a) => a.trust_score !== null)
  const avgTrust = trustAttempts.length
    ? Math.round(trustAttempts.reduce((s, a) => s + (a.trust_score ?? 100), 0) / trustAttempts.length)
    : null
  const avgScore = results.length ? Math.round(results.reduce((s, r) => s + r.percentage, 0) / results.length) : null

  const trustColor = (score: number) =>
    score >= 80
      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
      : score >= 50
        ? 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
        : 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300'
  const trustLabel = (score: number) => (score >= 80 ? 'Low' : score >= 50 ? 'Moderate' : 'High')

  return (
    <div>
      <PageHeader title="Student dashboard" subtitle={`Welcome, ${user?.name}`} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <p className="flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400"><BookOpenCheck className="h-4 w-4" /> Available exams</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">{exams.length}</p>
        </Card>
        <Card>
          <p className="flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400"><ClipboardCheck className="h-4 w-4" /> In progress</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">{inProgress.length}</p>
        </Card>
        <Card>
          <p className="flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400"><Star className="h-4 w-4" /> Avg trust score</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">{avgTrust ?? '—'}</p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500 dark:text-slate-400">Average exam score</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">{avgScore !== null ? `${avgScore}%` : '—'}</p>
        </Card>
      </div>

      {upcoming.length > 0 && (
        <Card className="mt-6">
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">Upcoming examinations</h2>
          <div className="mt-3 space-y-2">
            {upcoming.slice(0, 5).map((e) => (
              <div key={e.id} className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-2.5 text-sm dark:border-slate-700">
                <span className="font-medium text-slate-800 dark:text-slate-200">{e.title}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Starts {new Date(e.start_time).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {trustAttempts.length > 0 && (
        <Card className="mt-6">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900 dark:text-slate-100">Trust score summaries</h2>
            <Link to="/student/history" className="text-xs font-medium text-primary-700 hover:underline dark:text-primary-400">
              View incident details →
            </Link>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Monitoring indicator only — not proof of misconduct.
          </p>
          <div className="mt-3 space-y-2">
            {trustAttempts.slice(0, 5).map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-2.5 text-sm dark:border-slate-700">
                <span className="text-slate-700 dark:text-slate-300">
                  {exams.find((e) => e.id === a.exam_id)?.title ?? `Exam ${a.exam_id.slice(-6)}`}
                </span>
                <span className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400">{a.total_warnings} warnings</span>
                  {a.trust_score !== null && (
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${trustColor(a.trust_score)}`}>
                      {a.trust_score} · {trustLabel(a.trust_score)}
                    </span>
                  )}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {inProgress.length > 0 && (
        <Card className="mt-6 border-primary-200 dark:border-primary-900">
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">Resume in-progress exam</h2>
          {inProgress.map((a) => (
            <Link key={a.id} to={`/student/exams/${a.exam_id}/take?attempt=${a.id}`} className="mt-2 flex items-center justify-between rounded-lg bg-primary-50 px-4 py-3 text-sm font-medium text-primary-700 hover:bg-primary-100 dark:bg-primary-950 dark:text-primary-300">
              Exam {a.exam_id.slice(-6)} — attempt {a.id.slice(-6)}
              <ArrowRight className="h-4 w-4" />
            </Link>
          ))}
        </Card>
      )}

      <div className="mt-6">
        {exams.length === 0 ? (
          <EmptyState title="No examinations yet" message="Available exams will appear here once faculty publish them." />
        ) : (
          <>
            <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">Available now</h2>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {exams.slice(0, 3).map((e) => (
                <Card key={e.id}>
                  <h3 className="font-medium text-slate-900 dark:text-slate-100">{e.title}</h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{e.duration_minutes} min · {e.total_marks} marks</p>
                  <Link to={`/student/exams/${e.id}/instructions`} className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary-700 hover:underline dark:text-primary-400">
                    Open <ArrowRight className="h-4 w-4" />
                  </Link>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
