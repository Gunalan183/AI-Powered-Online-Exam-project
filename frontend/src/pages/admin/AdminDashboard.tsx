import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpenCheck,
  ClipboardList,
  FileWarning,
  GraduationCap,
  LayoutDashboard,
  Radio,
  Settings,
  ShieldAlert,
  TrendingUp,
  Users,
} from 'lucide-react'
import api from '../../services/api'
import type { User } from '../../types'

interface AdminAnalytics {
  totals: { exams: number; students: number; faculty: number; attempts: number }
  attempt_status: Record<string, number>
  completion_rate: number
  trust_distribution: Record<string, number>
  avg_trust_score: number | null
  event_type_counts: Record<string, number>
  event_severity_counts: Record<string, number>
  event_review_counts: Record<string, number>
  performance: { results: number; published: number; avg_percentage: number | null }
}

const QUICK_ACTIONS = [
  { to: '/admin/students', label: 'Manage students', desc: 'Create and deactivate student accounts', Icon: GraduationCap, cls: 'from-primary-500/15 to-blue-600/15 text-primary-600' },
  { to: '/admin/faculty', label: 'Manage faculty', desc: 'Faculty accounts and access', Icon: BookOpenCheck, cls: 'from-violet-500/15 to-purple-600/15 text-violet-600' },
  { to: '/admin/examinations', label: 'Examinations', desc: 'All exams across the system', Icon: ClipboardList, cls: 'from-emerald-500/15 to-teal-600/15 text-emerald-600' },
  { to: '/monitoring', label: 'Live monitoring', desc: 'Watch exams in progress', Icon: Radio, cls: 'from-cyan-500/15 to-sky-600/15 text-cyan-600' },
  { to: '/admin/ai-reports', label: 'AI detection reports', desc: 'Suspicious event analytics', Icon: FileWarning, cls: 'from-red-500/15 to-orange-600/15 text-red-600' },
  { to: '/admin/trust-analytics', label: 'Trust analytics', desc: 'Trust score distribution', Icon: ShieldAlert, cls: 'from-amber-500/15 to-yellow-600/15 text-amber-600' },
  { to: '/admin/settings', label: 'System settings', desc: 'Configuration and logs', Icon: Settings, cls: 'from-slate-500/15 to-slate-600/15 text-slate-600' },
]

export default function AdminDashboard() {
  const [users, setUsers] = useState<User[]>([])
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.get<User[]>('/users', { params: { limit: 200 } })
      .then((res) => setUsers(res.data))
      .catch((err) => setError(err.response?.data?.detail ?? err.message))
    api.get<AdminAnalytics>('/monitoring/admin/analytics')
      .then((r) => setAnalytics(r.data))
      .catch(() => {})
  }, [])

  const students = users.filter((u) => u.role === 'student').length
  const faculty = users.filter((u) => u.role === 'faculty').length
  const admins = users.filter((u) => u.role === 'admin').length

  const totalEvents = analytics
    ? Object.values(analytics.event_type_counts).reduce((a, b) => a + b, 0)
    : 0

  const cards = [
    { label: 'Total users', value: users.length, sub: `${students} students · ${faculty} faculty`, cls: 'text-primary-600', tile: 'bg-primary-50 text-primary-600', Icon: Users },
    { label: 'Exams', value: analytics?.totals.exams ?? '—', sub: `${analytics?.totals.attempts ?? '—'} attempts`, cls: 'text-violet-600', tile: 'bg-violet-50 text-violet-600', Icon: ClipboardList },
    { label: 'Completion rate', value: analytics ? `${analytics.completion_rate}%` : '—', sub: 'attempts submitted', cls: 'text-emerald-600', tile: 'bg-emerald-50 text-emerald-600', Icon: TrendingUp },
    { label: 'Suspicious events', value: totalEvents, sub: `${analytics?.event_review_counts?.PENDING ?? 0} pending review`, cls: totalEvents > 0 ? 'text-red-600' : 'text-slate-500', tile: totalEvents > 0 ? 'bg-red-50 text-red-600' : 'bg-slate-100 text-slate-500', Icon: FileWarning },
  ]

  return (
    <div className="mx-auto max-w-6xl">
      {/* Header */}
      <div className="relative mb-6 overflow-hidden rounded-3xl border border-primary-200 bg-gradient-to-br from-primary-600 via-blue-600 to-violet-700 p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 right-32 h-40 w-40 rounded-full bg-violet-400/20 blur-2xl" />
        <div className="relative flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur">
            <LayoutDashboard className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Admin dashboard</h1>
            <p className="mt-0.5 text-sm text-primary-100">
              System overview{analytics ? ` · avg trust ${analytics.avg_trust_score ?? '—'}` : ''} · avg score {analytics?.performance.avg_percentage ?? '—'}%
            </p>
          </div>
          <div className="ml-auto hidden items-center gap-4 sm:flex">
            <div className="text-right">
              <p className="text-2xl font-bold">{admins}</p>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-primary-200">Admins</p>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>
      )}

      {/* Stat cards */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((s) => (
          <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{s.label}</p>
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${s.tile}`}>
                <s.Icon className="h-4 w-4" />
              </span>
            </div>
            <p className={`mt-2 text-2xl font-bold ${s.cls}`}>{s.value}</p>
            <p className="mt-0.5 text-xs text-slate-400">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Trust + performance strip */}
      {analytics && (
        <div className="mb-6 grid gap-4 lg:grid-cols-3">
          {/* Trust distribution — stacked bar */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-100 bg-gradient-to-r from-amber-50 to-orange-50 px-5 py-3.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
                <ShieldAlert className="h-4 w-4" />
              </span>
              <h2 className="text-sm font-semibold text-slate-900">Trust distribution</h2>
            </div>
            <div className="p-5">
              {(() => {
                const levels = (['LOW', 'MODERATE', 'HIGH'] as const).map((lvl) => ({
                  lvl,
                  count: analytics.trust_distribution[lvl] ?? 0,
                  color: lvl === 'LOW' ? 'bg-emerald-500' : lvl === 'MODERATE' ? 'bg-amber-500' : 'bg-red-500',
                  text: lvl === 'LOW' ? 'text-emerald-600' : lvl === 'MODERATE' ? 'text-amber-600' : 'text-red-600',
                  soft: lvl === 'LOW' ? 'bg-emerald-50' : lvl === 'MODERATE' ? 'bg-amber-50' : 'bg-red-50',
                }))
                const total = levels.reduce((s, l) => s + l.count, 0)
                return (
                  <>
                    {/* Stacked bar */}
                    <div className="flex h-6 overflow-hidden rounded-full bg-slate-100">
                      {levels.map((l) =>
                        l.count > 0 ? (
                          <div
                            key={l.lvl}
                            className={`flex h-full items-center justify-center text-[10px] font-bold text-white transition-all duration-700 ${l.color}`}
                            style={{ width: `${(l.count / Math.max(total, 1)) * 100}%` }}
                            title={`${l.lvl}: ${l.count}`}
                          >
                            {l.count}
                          </div>
                        ) : null,
                      )}
                      {total === 0 && <div className="flex h-full w-full items-center justify-center text-[10px] font-medium text-slate-400">No data</div>}
                    </div>
                    {/* Legend */}
                    <div className="mt-4 grid grid-cols-3 gap-2">
                      {levels.map((l) => (
                        <div key={l.lvl} className={`rounded-xl ${l.soft} px-3 py-2.5 text-center`}>
                          <p className={`text-lg font-bold ${l.text}`}>{l.count}</p>
                          <p className={`text-[10px] font-bold uppercase tracking-wide ${l.text}`}>
                            {l.lvl} risk
                          </p>
                        </div>
                      ))}
                    </div>
                  </>
                )
              })()}
            </div>
          </div>

          {/* Event severities — bar list */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-100 bg-gradient-to-r from-red-50 to-orange-50 px-5 py-3.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-100 text-red-600">
                <FileWarning className="h-4 w-4" />
              </span>
              <h2 className="text-sm font-semibold text-slate-900">Events by severity</h2>
            </div>
            <div className="space-y-3 p-5">
              {(() => {
                const sevs = (['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const).map((sev) => ({
                  sev,
                  count: analytics.event_severity_counts[sev] ?? 0,
                  bar: sev === 'LOW' ? 'bg-emerald-500' : sev === 'MEDIUM' ? 'bg-amber-500' : sev === 'HIGH' ? 'bg-orange-500' : 'bg-red-500',
                  dot: sev === 'LOW' ? 'bg-emerald-500' : sev === 'MEDIUM' ? 'bg-amber-500' : sev === 'HIGH' ? 'bg-orange-500' : 'bg-red-500',
                }))
                const max = Math.max(1, ...sevs.map((s) => s.count))
                return sevs.map((s) => (
                  <div key={s.sev}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-semibold text-slate-600">
                        <span className={`h-2 w-2 rounded-full ${s.dot}`} />
                        {s.sev}
                      </span>
                      <span className="font-bold text-slate-800">{s.count}</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${s.bar}`}
                        style={{ width: `${(s.count / max) * 100}%` }}
                      />
                    </div>
                  </div>
                ))
              })()}
              <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500">
                <BarChart3 className="h-3.5 w-3.5" />
                {Object.keys(analytics.event_type_counts).length} event types tracked
              </div>
            </div>
          </div>

          {/* Performance */}
          <div className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-emerald-100 bg-gradient-to-r from-emerald-50 to-teal-50 px-5 py-3.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
                <Award className="h-4 w-4" />
              </span>
              <h2 className="text-sm font-semibold text-slate-900">Performance</h2>
            </div>
            <div className="grid grid-cols-2 gap-3 p-4">
              {[
                { label: 'Results', value: analytics.performance.results, Icon: ClipboardList, cls: 'text-primary-600', tile: 'bg-primary-50 text-primary-600' },
                { label: 'Published', value: analytics.performance.published, Icon: TrendingUp, cls: 'text-emerald-600', tile: 'bg-emerald-50 text-emerald-600' },
                { label: 'Avg %', value: analytics.performance.avg_percentage !== null ? `${analytics.performance.avg_percentage}%` : '—', Icon: BarChart3, cls: 'text-violet-600', tile: 'bg-violet-50 text-violet-600' },
                { label: 'Avg trust', value: analytics.avg_trust_score ?? '—', Icon: ShieldAlert, cls: 'text-amber-600', tile: 'bg-amber-50 text-amber-600' },
              ].map((m) => (
                <div key={m.label} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
                  <span className={`mb-2 flex h-8 w-8 items-center justify-center rounded-lg ${m.tile}`}>
                    <m.Icon className="h-4 w-4" />
                  </span>
                  <p className={`text-lg font-bold leading-tight ${m.cls}`}>{m.value}</p>
                  <p className="text-[11px] font-medium text-slate-500">{m.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Quick actions */}
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-500">Quick actions</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {QUICK_ACTIONS.map((a) => (
          <Link
            key={a.to}
            to={a.to}
            className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="flex items-start justify-between">
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${a.cls}`}>
                <a.Icon className="h-5 w-5" />
              </span>
              <ArrowRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-primary-500" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-900">{a.label}</p>
            <p className="mt-0.5 text-xs text-slate-500">{a.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}
