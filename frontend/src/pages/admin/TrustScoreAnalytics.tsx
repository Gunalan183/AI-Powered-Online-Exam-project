import { useEffect, useState, type ReactNode } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ClipboardCheck,
  HeartPulse,
  Loader2,
  ShieldCheck,
  ShieldQuestion,
  Timer,
  TrendingUp,
} from 'lucide-react'
import api from '../../services/api'

interface Analytics {
  totals: { exams: number; students: number; faculty: number; attempts: number }
  attempt_status: Record<string, number>
  completion_rate: number
  trust_distribution: { LOW: number; MODERATE: number; HIGH: number }
  avg_trust_score: number | null
  event_type_counts: Record<string, number>
  event_severity_counts: Record<string, number>
  event_review_counts: Record<string, number>
  performance: { results: number; published: number; avg_percentage: number | null }
}

const PIE_COLORS = ['#10b981', '#f59e0b', '#ef4444', '#6366f1', '#0ea5e9', '#8b5cf6']
const TRUST_COLORS: Record<string, string> = {
  LOW: '#10b981',
  MODERATE: '#f59e0b',
  HIGH: '#ef4444',
}
const TRUST_META: Record<string, { label: string; cls: string; desc: string }> = {
  LOW: { label: 'LOW risk', cls: 'text-emerald-600', desc: '≥80 — clean record' },
  MODERATE: { label: 'MODERATE', cls: 'text-amber-600', desc: '50–79 — review advised' },
  HIGH: { label: 'HIGH risk', cls: 'text-red-600', desc: '<50 — flagged' },
}
const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: '1px solid #e2e8f0',
  boxShadow: '0 8px 24px rgba(15,23,42,.08)',
  fontSize: 12,
}

function toRows(counts: Record<string, number>) {
  return Object.entries(counts)
    .map(([name, value]) => ({ name: name.replaceAll('_', ' '), value }))
    .sort((a, b) => b.value - a.value)
}

export default function TrustScoreAnalytics() {
  const [data, setData] = useState<Analytics | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<Analytics>('/monitoring/admin/analytics')
      .then((r) => setData(r.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-400">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-4xl">
        <Header />
        <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white p-10 text-center">
          <ShieldQuestion className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 font-semibold text-slate-700">No analytics yet</p>
          <p className="mt-1 text-sm text-slate-500">Trust analytics will appear once the system has activity.</p>
        </div>
      </div>
    )
  }

  const trustRows = Object.entries(data.trust_distribution).map(([name, value]) => ({ name, value }))
  const trustTotal = Math.max(1, trustRows.reduce((s, r) => s + r.value, 0))
  const eventRows = toRows(data.event_type_counts)
  const maxEvent = eventRows[0]?.value ?? 1

  return (
    <div className="mx-auto max-w-7xl">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-600/30">
            <HeartPulse className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Trust score analytics</h1>
            <p className="text-sm text-slate-500">Integrity score distribution and suspicious-event statistics</p>
          </div>
        </div>
        <div className="flex gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-700">
            <TrendingUp className="h-3.5 w-3.5" /> {data.completion_rate}% completion
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1.5 text-xs font-semibold text-violet-700">
            <ShieldCheck className="h-3.5 w-3.5" /> avg trust {data.avg_trust_score ?? '—'}
          </span>
        </div>
      </div>

      {/* Stat row */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Total attempts', value: data.totals.attempts, cls: 'text-primary-600', tile: 'bg-primary-50 text-primary-600', Icon: ClipboardCheck },
          { label: 'Completion rate', value: `${data.completion_rate}%`, cls: 'text-emerald-600', tile: 'bg-emerald-50 text-emerald-600', Icon: Timer },
          { label: 'Avg trust score', value: data.avg_trust_score ?? '—', cls: 'text-violet-600', tile: 'bg-violet-50 text-violet-600', Icon: HeartPulse },
          { label: 'Published results', value: `${data.performance.published}/${data.performance.results}`, cls: 'text-amber-600', tile: 'bg-amber-50 text-amber-600', Icon: TrendingUp },
        ].map((s) => (
          <div key={s.label} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${s.tile}`}>
              <s.Icon className="h-5 w-5" />
            </span>
            <div>
              <p className={`text-xl font-bold ${s.cls}`}>{s.value}</p>
              <p className="text-xs font-medium text-slate-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Trust distribution panel */}
      <div className="mb-4 rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <HeartPulse className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-semibold text-slate-900">Trust score distribution</h2>
            <p className="text-xs text-slate-500">Monitoring indicator, not proof of misconduct</p>
          </div>
        </div>
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={trustRows} dataKey="value" nameKey="name" innerRadius={45} outerRadius={85} label>
                  {trustRows.map((r) => (
                    <Cell key={r.name} fill={TRUST_COLORS[r.name] ?? '#94a3b8'} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-col justify-center gap-3">
            {trustRows.map((r) => {
              const meta = TRUST_META[r.name] ?? { label: r.name, cls: 'text-slate-600', desc: '' }
              const pct = Math.round((r.value / trustTotal) * 100)
              return (
                <div key={r.name}>
                  <div className="flex items-center justify-between text-sm">
                    <span className={`font-semibold ${meta.cls}`}>{meta.label}</span>
                    <span className="text-slate-500">
                      {r.value} attempt{r.value === 1 ? '' : 's'} · {pct}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${pct}%`, backgroundColor: TRUST_COLORS[r.name] ?? '#94a3b8' }}
                    />
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-400">{meta.desc}</p>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Suspicious events by type" icon={<ShieldQuestion className="h-4 w-4 text-rose-600" />} tint="bg-rose-50 text-rose-600">
          <div className="h-64">
            {eventRows.length === 0 ? (
              <p className="text-sm text-slate-500">No suspicious events recorded yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={eventRows} layout="vertical" margin={{ left: 24, right: 12 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: '#f1f5f9' }} />
                  <Bar dataKey="value" fill="#ef4444" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
          {/* Mini ranked list */}
          {eventRows.length > 0 && (
            <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
              {eventRows.slice(0, 4).map((r) => (
                <div key={r.name} className="flex items-center gap-2 text-xs">
                  <span className="w-24 truncate font-medium text-slate-600">{r.name}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-500"
                      style={{ width: `${(r.value / maxEvent) * 100}%` }}
                    />
                  </div>
                  <span className="w-6 text-right font-bold text-slate-700">{r.value}</span>
                </div>
              ))}
            </div>
          )}
        </ChartCard>

        <ChartCard title="Attempts by status" icon={<ClipboardCheck className="h-4 w-4 text-sky-600" />} tint="bg-sky-50 text-sky-600">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={toRows(data.attempt_status)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: '#f1f5f9' }} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {toRows(data.attempt_status).map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Event review status" icon={<ClipboardCheck className="h-4 w-4 text-violet-600" />} tint="bg-violet-50 text-violet-600">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={toRows(data.event_review_counts)} dataKey="value" nameKey="name" innerRadius={40} outerRadius={80} label>
                  {toRows(data.event_review_counts).map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Severity breakdown" icon={<ShieldQuestion className="h-4 w-4 text-amber-600" />} tint="bg-amber-50 text-amber-600">
          <div className="grid h-56 content-center gap-3">
            {toRows(data.event_severity_counts).length === 0 ? (
              <p className="text-sm text-slate-500">No events recorded yet.</p>
            ) : (
              toRows(data.event_severity_counts).map((r) => {
                const fill =
                  r.name.toUpperCase() === 'CRITICAL'
                    ? '#ef4444'
                    : r.name.toUpperCase() === 'HIGH'
                      ? '#f97316'
                      : r.name.toUpperCase() === 'MEDIUM'
                        ? '#f59e0b'
                        : '#10b981'
                const pct = Math.round((r.value / Math.max(1, eventRows.reduce((s, x) => s + x.value, 0))) * 100)
                return (
                  <div key={r.name} className="flex items-center gap-3">
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: fill }} />
                    <span className="w-20 text-sm font-medium capitalize text-slate-600">{r.name.toLowerCase()}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, backgroundColor: fill }} />
                    </div>
                    <span className="w-8 text-right text-sm font-bold text-slate-800">{r.value}</span>
                  </div>
                )
              })
            )}
          </div>
        </ChartCard>
      </div>
    </div>
  )
}

function Header() {
  return (
    <div className="mb-6 flex items-center gap-4">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-600/30">
        <HeartPulse className="h-6 w-6" />
      </div>
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Trust score analytics</h1>
        <p className="text-sm text-slate-500">Integrity score distribution and suspicious-event statistics</p>
      </div>
    </div>
  )
}

function ChartCard({ title, icon, tint, children }: { title: string; icon: ReactNode; tint: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tint}`}>{icon}</span>
        <h2 className="font-semibold text-slate-900">{title}</h2>
      </div>
      <div className="p-5">{children}</div>
    </div>
  )
}
