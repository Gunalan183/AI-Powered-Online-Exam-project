import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  CalendarX2,
  CheckCircle2,
  CircleDot,
  Clock,
  FileText,
  Minus,
  ShieldAlert,
  Timer,
} from 'lucide-react'
import api from '../../services/api'
import type { Attempt, Exam as ExamType } from '../../types/exam'

type StatusKey = 'open' | 'upcoming' | 'closed' | 'completed'
type Filter = StatusKey | 'all'

function windowStatus(e: ExamType): { key: Exclude<StatusKey, 'completed'>; label: string } {
  const now = Date.now()
  if (now < new Date(e.start_time).getTime()) return { key: 'upcoming', label: 'Upcoming' }
  if (now > new Date(e.end_time).getTime()) return { key: 'closed', label: 'Closed' }
  return { key: 'open', label: 'Open now' }
}

const COMPLETED_STATUSES = new Set(['submitted', 'auto_submitted', 'terminated'])

const STATUS_STYLE: Record<StatusKey, string> = {
  open: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/60 dark:text-emerald-300',
  upcoming: 'bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-950/60 dark:text-blue-300',
  closed: 'bg-slate-100 text-slate-500 ring-slate-400/30 dark:bg-slate-800 dark:text-slate-400',
  completed: 'bg-violet-50 text-violet-700 ring-violet-600/20 dark:bg-violet-950/60 dark:text-violet-300',
}

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'open', label: 'Open now' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'closed', label: 'Closed' },
  { key: 'completed', label: 'Completed' },
]

export default function AvailableExams() {
  const [exams, setExams] = useState<ExamType[]>([])
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<Filter>('all')

  useEffect(() => {
    api.get<ExamType[]>('/exams')
      .then((r) => setExams(r.data))
      .catch((e) => setError(e.response?.data?.detail ?? e.message))
    api.get<Attempt[]>('/attempts/mine')
      .then((r) => setAttempts(r.data))
      .catch(() => {})
  }, [])

  // Latest attempt status per exam
  const attemptByExam = useMemo(() => {
    const map = new Map<string, string>()
    for (const a of attempts) {
      if (!map.has(a.exam_id)) map.set(a.exam_id, a.attempt_status)
    }
    return map
  }, [attempts])

  const examStatus = (e: ExamType): { key: StatusKey; label: string } => {
    const st = attemptByExam.get(e.id)
    if (st && COMPLETED_STATUSES.has(st)) return { key: 'completed', label: 'Completed' }
    return windowStatus(e)
  }

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: exams.length, open: 0, upcoming: 0, closed: 0, completed: 0 }
    for (const e of exams) c[examStatus(e).key]++
    return c
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exams, attemptByExam])

  const visible = useMemo(
    () => (filter === 'all' ? exams : exams.filter((e) => examStatus(e).key === filter)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [exams, filter, attemptByExam],
  )

  return (
    <div className="mx-auto max-w-6xl">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-violet-600 text-white shadow-lg shadow-primary-600/30">
            <BookOpenCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              My examinations
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {exams.length} exam{exams.length === 1 ? '' : 's'} assigned to you
            </p>
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                filter === f.key
                  ? 'bg-slate-900 text-white shadow dark:bg-white dark:text-slate-900'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {f.label}
              <span className={`ml-1.5 rounded-md px-1.5 py-0.5 text-[10px] ${filter === f.key ? 'bg-white/20 dark:bg-slate-900/10' : 'bg-slate-100 dark:bg-slate-800'}`}>
                {counts[f.key]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-300">
          <ShieldAlert className="h-4 w-4" /> {error}
        </div>
      )}

      {visible.length === 0 && !error ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 py-20 text-center dark:border-slate-700">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800">
            <CalendarX2 className="h-7 w-7 text-slate-400" />
          </div>
          <p className="mt-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
            {filter === 'all' ? 'No exams available' : `No ${FILTERS.find((f) => f.key === filter)?.label.toLowerCase()} exams`}
          </p>
          <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
            When faculty publish an exam assigned to you, it will appear here.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((e) => {
            const st = examStatus(e)
            const isOpen = st.key === 'open'
            const isCompleted = st.key === 'completed'
            return (
              <Link
                key={e.id}
                to={isCompleted ? '/student/results' : `/student/exams/${e.id}/instructions`}
                className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:bg-slate-900 ${
                  isCompleted
                    ? 'border-violet-200 hover:border-violet-300 hover:shadow-violet-100/60 dark:border-violet-900/50 dark:hover:border-violet-800'
                    : isOpen
                      ? 'border-emerald-200 hover:border-emerald-300 hover:shadow-emerald-100/60 dark:border-emerald-900/50 dark:hover:border-emerald-800'
                      : 'border-slate-200 hover:border-primary-300 hover:shadow-primary-100/60 dark:border-slate-800 dark:hover:border-primary-800'
                }`}
              >
                {/* Top accent */}
                <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${
                  isCompleted ? 'from-violet-400 to-purple-500' : isOpen ? 'from-emerald-400 to-teal-500' : st.key === 'upcoming' ? 'from-blue-400 to-violet-500' : 'from-slate-300 to-slate-400 dark:from-slate-600 dark:to-slate-500'
                } opacity-0 transition-opacity group-hover:opacity-100`} />

                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500/10 to-violet-500/10 text-primary-600 ring-1 ring-primary-500/15 dark:text-primary-400">
                    <FileText className="h-5 w-5" />
                  </div>
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${STATUS_STYLE[st.key]}`}>
                    {isCompleted ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <CircleDot className={`h-3 w-3 ${isOpen ? 'animate-pulse' : ''}`} />
                    )}
                    {st.label}
                  </span>
                </div>

                <h3 className="mt-4 line-clamp-2 text-[15px] font-semibold leading-snug text-slate-900 dark:text-slate-100">
                  {e.title}
                </h3>
                {e.description && (
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {e.description}
                  </p>
                )}

                {/* Meta chips */}
                <div className="mt-4 flex flex-wrap gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <Timer className="h-3 w-3" /> {e.duration_minutes} min
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <FileText className="h-3 w-3" /> {e.total_marks} marks
                  </span>
                  {e.negative_marking > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2 py-1 text-[11px] font-medium text-red-600 dark:bg-red-950/50 dark:text-red-300">
                      <Minus className="h-3 w-3" /> −{e.negative_marking} neg.
                    </span>
                  )}
                  {e.randomize_questions && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-2 py-1 text-[11px] font-medium text-violet-600 dark:bg-violet-950/50 dark:text-violet-300">
                      Shuffled
                    </span>
                  )}
                </div>

                {/* Window */}
                <div className="mt-4 space-y-1 border-t border-slate-100 pt-3 text-[11px] text-slate-400 dark:border-slate-800">
                  <p className="flex items-center gap-1.5">
                    <Clock className="h-3 w-3" />
                    Opens {new Date(e.start_time).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <CalendarClock className="h-3 w-3" />
                    Closes {new Date(e.end_time).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>

                <span className={`mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                  isCompleted
                    ? 'bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-md shadow-violet-500/25 group-hover:brightness-110'
                    : isOpen
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 group-hover:brightness-110'
                      : 'bg-slate-100 text-slate-700 group-hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:group-hover:bg-slate-700'
                }`}>
                  {isCompleted ? 'View result' : isOpen ? 'Start exam' : 'View details'}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
