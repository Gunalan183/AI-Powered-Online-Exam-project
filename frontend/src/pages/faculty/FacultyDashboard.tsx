import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BellRing,
  BookOpenCheck,
  CalendarClock,
  ChevronRight,
  ClipboardList,
  FileWarning,
  GraduationCap,
  MonitorPlay,
  PlusCircle,
  Users,
} from 'lucide-react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import type { Attempt, Exam as ExamType } from '../../types/exam'

interface SuspiciousEvent {
  id: string
}

export default function FacultyDashboard() {
  const { user } = useAuth()
  const [exams, setExams] = useState<ExamType[]>([])
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [openAlerts, setOpenAlerts] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const examsRes = await api.get<ExamType[]>('/exams')
        const myExams = examsRes.data
        if (cancelled) return
        setExams(myExams)

        const [attemptLists, eventLists] = await Promise.all([
          Promise.all(myExams.map((e) => api.get<Attempt[]>('/attempts', { params: { exam_id: e.id } }).catch(() => ({ data: [] as Attempt[] })))),
          Promise.all(myExams.map((e) => api.get<SuspiciousEvent[]>(`/monitoring/exams/${e.id}/events`, { params: { review_status: 'pending' } }).catch(() => ({ data: [] as SuspiciousEvent[] })))),
        ])
        if (cancelled) return
        setAttempts(attemptLists.flatMap((r) => r.data))
        setOpenAlerts(eventLists.reduce((s, r) => s + r.data.length, 0))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  const uniqueStudents = new Set(attempts.map((a) => a.student_id)).size
  const liveNow = attempts.filter((a) => a.attempt_status === 'in_progress').length
  const published = exams.filter((e) => e.status === 'published').length

  const stats = [
    {
      icon: BookOpenCheck,
      label: 'Your exams',
      value: exams.length,
      sub: `${published} published`,
      tile: 'from-blue-500/15 to-blue-600/15',
      iconColor: 'text-blue-600',
      bar: 'from-blue-500 to-blue-600',
    },
    {
      icon: Users,
      label: 'Students monitored',
      value: uniqueStudents,
      sub: `${attempts.length} total attempts`,
      tile: 'from-violet-500/15 to-violet-600/15',
      iconColor: 'text-violet-600',
      bar: 'from-violet-500 to-violet-600',
    },
    {
      icon: BellRing,
      label: 'Open alerts',
      value: openAlerts,
      sub: openAlerts > 0 ? 'Needs review' : 'All clear',
      tile: openAlerts > 0 ? 'from-amber-500/15 to-orange-500/15' : 'from-emerald-500/15 to-emerald-600/15',
      iconColor: openAlerts > 0 ? 'text-amber-600' : 'text-emerald-600',
      bar: openAlerts > 0 ? 'from-amber-500 to-orange-500' : 'from-emerald-500 to-emerald-600',
    },
  ]

  const shortcuts = [
    { to: '/faculty/exams/new', label: 'Create exam', icon: PlusCircle, tint: 'from-primary-500/10 to-violet-500/10 text-primary-600' },
    { to: '/monitoring/faculty', label: 'Live monitoring', icon: MonitorPlay, tint: 'from-cyan-500/10 to-sky-500/10 text-cyan-600' },
    { to: '/faculty/reports', label: 'Suspicious reports', icon: FileWarning, tint: 'from-amber-500/10 to-orange-500/10 text-amber-600' },
    { to: '/faculty/results', label: 'Results & analytics', icon: ClipboardList, tint: 'from-emerald-500/10 to-teal-500/10 text-emerald-600' },
  ]

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-violet-600 via-primary-700 to-indigo-800 p-6 text-white shadow-xl shadow-violet-900/20 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 right-32 h-48 w-48 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.18em] text-violet-200">
              <GraduationCap className="h-3.5 w-3.5" /> Faculty portal
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome back, {user?.name?.split(' ')[0]}
            </h1>
            <p className="mt-1.5 max-w-lg text-sm text-violet-100/90">
              {liveNow > 0
                ? `${liveNow} exam${liveNow > 1 ? 's' : ''} live right now — keep an eye on the monitoring feed.`
                : openAlerts > 0
                  ? `${openAlerts} suspicious event${openAlerts > 1 ? 's' : ''} awaiting your review.`
                  : 'Create exams, monitor live sessions, and review results — all from one place.'}
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/20 backdrop-blur">
            <MonitorPlay className="h-5 w-5 text-violet-200" />
            <div>
              <p className="text-sm font-semibold">{liveNow} live</p>
              <p className="text-xs text-violet-200/80">attempts in progress</p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <div
            key={s.label}
            className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg"
          >
            <div className={`absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${s.bar} opacity-70`} />
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{s.label}</p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                  {loading ? '…' : s.value}
                </p>
                <p className="mt-1 text-xs text-slate-500">{s.sub}</p>
              </div>
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${s.tile}`}>
                <s.icon className={`h-5 w-5 ${s.iconColor}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Shortcuts */}
      <div>
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Quick actions</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {shortcuts.map((s) => (
            <Link
              key={s.to}
              to={s.to}
              className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-lg"
            >
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${s.tint}`}>
                <s.icon className="h-5 w-5" />
              </span>
              <span className="flex-1 text-sm font-semibold text-slate-800">{s.label}</span>
              <ChevronRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-primary-500" />
            </Link>
          ))}
        </div>
      </div>

      {/* Recent exams */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <CalendarClock className="h-4 w-4 text-primary-600" /> Your examinations
          </h2>
          <Link to="/faculty/schedule" className="flex items-center gap-1 text-xs font-medium text-primary-700 hover:underline">
            Schedule <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {exams.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No exams yet — create your first one to get started.
          </p>
        ) : (
          <div className="space-y-2">
            {exams.slice(0, 6).map((e) => (
              <Link
                key={e.id}
                to={`/faculty/exams/${e.id}/questions`}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3 transition-colors hover:border-primary-200 hover:bg-primary-50/40"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{e.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {e.duration_minutes} min · {e.total_marks} marks · {new Date(e.start_time).toLocaleDateString()}
                  </p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${
                  e.status === 'published'
                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
                    : e.status === 'closed'
                      ? 'bg-slate-100 text-slate-500 ring-1 ring-slate-300'
                      : 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20'
                }`}>
                  {e.status}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
