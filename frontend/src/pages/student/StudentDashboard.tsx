import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  CalendarClock,
  ChevronRight,
  ClipboardCheck,
  FileText,
  Flame,
  GraduationCap,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Star,
  Timer,
  TrendingUp,
} from 'lucide-react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import type { Attempt, Exam as ExamType, ExamResult } from '../../types/exam'

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  accent,
  tile,
  iconColor,
}: {
  icon: typeof Star
  label: string
  value: string
  sub?: string
  accent: string
  tile: string
  iconColor: string
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-900 dark:hover:shadow-black/40">
      <div className={`absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${accent} opacity-70`} />
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">{value}</p>
          {sub && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sub}</p>}
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${tile} ring-1 ring-slate-900/5 dark:ring-white/10`}>
          <Icon className={`h-5 w-5 ${iconColor}`} />
        </div>
      </div>
    </div>
  )
}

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

  const now = Date.now()
  const inProgress = attempts.filter((a) => a.attempt_status === 'in_progress')
  const upcoming = exams
    .filter((e) => new Date(e.start_time).getTime() > now)
    .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime())
  const publishedResults = results.filter((r) => r.published)
  const trustAttempts = attempts.filter((a) => a.trust_score !== null)
  const avgTrust = trustAttempts.length
    ? Math.round(trustAttempts.reduce((s, a) => s + (a.trust_score ?? 100), 0) / trustAttempts.length)
    : null
  const avgScore = results.length ? Math.round(results.reduce((s, r) => s + r.percentage, 0) / results.length) : null
  const bestScore = results.length ? Math.max(...results.map((r) => r.percentage)) : null

  const trustMeta = (score: number) =>
    score >= 80
      ? { label: 'Low risk', bar: 'from-emerald-400 to-emerald-500', chip: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/60 dark:text-emerald-300' }
      : score >= 50
        ? { label: 'Moderate', bar: 'from-amber-400 to-amber-500', chip: 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-950/60 dark:text-amber-300' }
        : { label: 'High risk', bar: 'from-rose-400 to-rose-500', chip: 'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-950/60 dark:text-rose-300' }

  const examTitle = (id: string) => exams.find((e) => e.id === id)?.title ?? `Exam ${id.slice(-6)}`

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Hero header */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-primary-600 via-primary-700 to-violet-700 p-6 text-white shadow-xl shadow-primary-900/20 sm:p-8 dark:border-slate-800">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 right-32 h-48 w-48 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.18em] text-primary-100">
              <Sparkles className="h-3.5 w-3.5" /> Student portal
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              {greeting}, {user?.name?.split(' ')[0] ?? 'there'}
            </h1>
            <p className="mt-1.5 max-w-lg text-sm text-primary-100/90">
              {inProgress.length > 0
                ? `You have ${inProgress.length} exam${inProgress.length > 1 ? 's' : ''} in progress — pick up right where you left off.`
                : upcoming.length > 0
                  ? `Your next exam starts ${new Date(upcoming[0].start_time).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}.`
                  : 'All caught up — new examinations will appear here once published.'}
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/20 backdrop-blur">
            <GraduationCap className="h-5 w-5 text-primary-100" />
            <div>
              <p className="text-sm font-semibold">{attempts.length} attempt{attempts.length === 1 ? '' : 's'}</p>
              <p className="text-xs text-primary-100/80">{publishedResults.length} result{publishedResults.length === 1 ? '' : 's'} published</p>
            </div>
          </div>
        </div>
      </div>

      {/* Resume banner */}
      {inProgress.map((a) => (
        <Link
          key={a.id}
          to={`/student/exams/${a.exam_id}/take?attempt=${a.id}`}
          className="group flex items-center justify-between gap-4 rounded-2xl border border-primary-300/60 bg-gradient-to-r from-primary-50 to-violet-50 p-5 transition-all hover:shadow-lg hover:shadow-primary-200/50 dark:border-primary-800/60 dark:from-primary-950/60 dark:to-violet-950/60 dark:hover:shadow-black/40"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-600 text-white shadow-lg shadow-primary-600/40">
              <PlayCircle className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary-600 dark:text-primary-400">
                Exam in progress
              </p>
              <p className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">{examTitle(a.exam_id)}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Started {new Date(a.start_time).toLocaleString()}
              </p>
            </div>
          </div>
          <span className="flex items-center gap-1.5 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition-all group-hover:bg-primary-700">
            Resume <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      ))}

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={BookOpenCheck}
          label="Available exams"
          value={String(exams.length)}
          sub={`${upcoming.length} upcoming`}
          accent="from-blue-500 to-blue-600"
          tile="from-blue-500/15 to-blue-600/15"
          iconColor="text-blue-600 dark:text-blue-400"
        />
        <StatCard
          icon={ClipboardCheck}
          label="In progress"
          value={String(inProgress.length)}
          sub={inProgress.length ? 'Resume anytime' : 'None active'}
          accent="from-violet-500 to-violet-600"
          tile="from-violet-500/15 to-violet-600/15"
          iconColor="text-violet-600 dark:text-violet-400"
        />
        <StatCard
          icon={ShieldCheck}
          label="Avg trust score"
          value={avgTrust !== null ? String(avgTrust) : '—'}
          sub={avgTrust !== null ? (avgTrust >= 80 ? 'Low risk' : avgTrust >= 50 ? 'Moderate' : 'High risk') : 'No data yet'}
          accent="from-emerald-500 to-emerald-600"
          tile="from-emerald-500/15 to-emerald-600/15"
          iconColor="text-emerald-600 dark:text-emerald-400"
        />
        <StatCard
          icon={Award}
          label="Avg score"
          value={avgScore !== null ? `${avgScore}%` : '—'}
          sub={bestScore !== null ? `Best: ${Math.round(bestScore)}%` : undefined}
          accent="from-amber-500 to-orange-500"
          tile="from-amber-500/15 to-orange-500/15"
          iconColor="text-amber-600 dark:text-amber-400"
        />
      </div>

      {/* Upcoming exams */}
      {upcoming.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <CalendarClock className="h-4 w-4 text-primary-600 dark:text-primary-400" />
              Upcoming examinations
            </h2>
            <Link to="/student/exams" className="flex items-center gap-1 text-xs font-medium text-primary-700 hover:underline dark:text-primary-400">
              View all <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="space-y-2.5">
            {upcoming.slice(0, 5).map((e) => {
              const start = new Date(e.start_time)
              return (
                <div
                  key={e.id}
                  className="group flex items-center gap-4 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3 transition-colors hover:border-primary-200 hover:bg-primary-50/40 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-primary-800 dark:hover:bg-primary-950/30"
                >
                  <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-white text-center shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                    <span className="text-sm font-bold leading-none text-primary-600 dark:text-primary-400">
                      {start.getDate()}
                    </span>
                    <span className="mt-0.5 text-[9px] font-semibold uppercase text-slate-400">
                      {start.toLocaleString(undefined, { month: 'short' })}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">{e.title}</p>
                    <p className="mt-0.5 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1">
                        <Timer className="h-3 w-3" /> {e.duration_minutes} min
                      </span>
                      <span className="flex items-center gap-1">
                        <FileText className="h-3 w-3" /> {e.total_marks} marks
                      </span>
                    </p>
                  </div>
                  <span className="hidden text-xs text-slate-400 sm:block">
                    {start.toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <Link
                    to={`/student/exams/${e.id}/instructions`}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-700 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
                  >
                    Details
                  </Link>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Trust summaries */}
      {trustAttempts.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Trust score summaries
            </h2>
            <Link to="/student/history" className="flex items-center gap-1 text-xs font-medium text-primary-700 hover:underline dark:text-primary-400">
              Incident details <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Monitoring indicator only — not proof of misconduct.
          </p>
          <div className="space-y-3">
            {trustAttempts.slice(0, 5).map((a) => {
              const score = a.trust_score ?? 100
              const meta = trustMeta(score)
              return (
                <div
                  key={a.id}
                  className="rounded-xl border border-slate-100 p-4 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                      {examTitle(a.exam_id)}
                    </p>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${meta.chip}`}>
                      {score} · {meta.label}
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${meta.bar} transition-all`}
                        style={{ width: `${score}%` }}
                      />
                    </div>
                    <span className="flex shrink-0 items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                      <Flame className="h-3 w-3" /> {a.total_warnings} warning{a.total_warnings === 1 ? '' : 's'}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Available exams */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <TrendingUp className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            Available now
          </h2>
          <Link to="/student/exams" className="flex items-center gap-1 text-xs font-medium text-primary-700 hover:underline dark:text-primary-400">
            All exams <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {exams.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 py-14 text-center dark:border-slate-700">
            <BookOpenCheck className="h-8 w-8 text-slate-300 dark:text-slate-600" />
            <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">No examinations yet</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Available exams will appear here once faculty publish them.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {exams.slice(0, 6).map((e) => (
              <Link
                key={e.id}
                to={`/student/exams/${e.id}/instructions`}
                className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 transition-all hover:-translate-y-1 hover:border-primary-300 hover:shadow-xl hover:shadow-primary-100/60 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-primary-800 dark:hover:shadow-black/40"
              >
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary-500 via-violet-500 to-cyan-500 opacity-0 transition-opacity group-hover:opacity-100" />
                <div className="flex items-start justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500/15 to-violet-500/15 text-primary-600 ring-1 ring-primary-500/20 dark:text-primary-400">
                    <FileText className="h-5 w-5" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-300 transition-all group-hover:translate-x-1 group-hover:text-primary-500" />
                </div>
                <h3 className="mt-4 line-clamp-2 text-sm font-semibold leading-snug text-slate-900 dark:text-slate-100">
                  {e.title}
                </h3>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <Timer className="mr-1 inline h-3 w-3" />{e.duration_minutes} min
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {e.total_marks} marks
                  </span>
                  {e.status === 'published' && (
                    <span className="rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      Published
                    </span>
                  )}
                </div>
                <p className="mt-3 text-xs text-slate-400">
                  {new Date(e.start_time).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
