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
  Activity,
  ClipboardCheck,
  ClipboardList,
  Eye,
  FileWarning,
  Loader2,
  Radar,
  ShieldAlert,
  Target,
  Users,
} from 'lucide-react'
import api from '../../services/api'

interface Analytics {
  totals: { exams: number; students: number; faculty: number; attempts: number }
  event_type_counts: Record<string, number>
  event_severity_counts: Record<string, number>
  event_review_counts: Record<string, number>
  performance: { results: number; published: number; avg_percentage: number | null }
}

const COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']
const SEVERITY_COLORS: Record<string, string> = {
  LOW: '#10b981',
  MEDIUM: '#f59e0b',
  HIGH: '#f97316',
  CRITICAL: '#ef4444',
}
const TYPE_TINTS = [
  'bg-primary-50 text-primary-600',
  'bg-violet-50 text-violet-600',
  'bg-emerald-50 text-emerald-600',
  'bg-amber-50 text-amber-600',
  'bg-cyan-50 text-cyan-600',
  'bg-rose-50 text-rose-600',
]

function toRows(counts: Record<string, number>) {
  return Object.entries(counts)
    .map(([name, value]) => ({ name: name.replaceAll('_', ' '), value }))
    .sort((a, b) => b.value - a.value)
}

export default function AIDetectionReports() {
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
          <ShieldAlert className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 font-semibold text-slate-700">No reports yet</p>
          <p className="mt-1 text-sm text-slate-500">AI detection reports will appear once events are recorded.</p>
        </div>
      </div>
    )
  }

  const typeRows = toRows(data.event_type_counts)
  const severityRows = toRows(data.event_severity_counts).map((r) => ({
    ...r,
    fill: SEVERITY_COLORS[r.name.toUpperCase()] ?? '#94a3b8',
  }))
  const reviewRows = toRows(data.event_review_counts)
  const totalEvents = typeRows.reduce((s, r) => s + r.value, 0)
  const maxType = typeRows[0]?.value ?? 1

  return (
    <div className="mx-auto max-w-7xl">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-lg shadow-violet-600/30">
            <Radar className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">AI detection reports</h1>
            <p className="text-sm text-slate-500">
              {totalEvents} suspicious events across {data.totals.attempts} attempts
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-700">
            <Activity className="h-3.5 w-3.5" /> {data.totals.attempts} attempts
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-100 px-3 py-1.5 text-xs font-semibold text-primary-700">
            <Users className="h-3.5 w-3.5" /> {data.totals.students} students
          </span>
        </div>
      </div>

      {/* Stat row */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Total events', value: totalEvents, cls: 'text-rose-600', tile: 'bg-rose-50 text-rose-600', Icon: ShieldAlert },
          { label: 'Exams', value: data.totals.exams, cls: 'text-primary-600', tile: 'bg-primary-50 text-primary-600', Icon: FileWarning },
          { label: 'Results', value: data.performance.results, cls: 'text-emerald-600', tile: 'bg-emerald-50 text-emerald-600', Icon: ClipboardList },
          { label: 'Published', value: data.performance.published, cls: 'text-violet-600', tile: 'bg-violet-50 text-violet-600', Icon: ClipboardCheck },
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

      {/* Charts row 1 */}
      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <ChartCard title="Detections by event type" icon={<Target className="h-4 w-4 text-primary-600" />} tint="bg-primary-50 text-primary-600">
          <div className="h-72">
            {typeRows.length === 0 ? (
              <p className="text-sm text-slate-500">No detections recorded yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={typeRows} layout="vertical" margin={{ left: 24, right: 12 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', boxShadow: '0 8px 24px rgba(15,23,42,.08)' }}
                    cursor={{ fill: '#f1f5f9' }}
                  />
                  <Bar dataKey="value" fill="#6366f1" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </ChartCard>

        <ChartCard title="Severity distribution" icon={<Eye className="h-4 w-4 text-amber-600" />} tint="bg-amber-50 text-amber-600">
          <div className="h-72">
            {severityRows.length === 0 ? (
              <p className="text-sm text-slate-500">No events recorded yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={severityRows} dataKey="value" nameKey="name" innerRadius={50} outerRadius={95} label>
                    {severityRows.map((r) => (
                      <Cell key={r.name} fill={r.fill} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0' }} />
                  <Legend iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </ChartCard>
      </div>

      {/* Charts row 2 */}
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Review pipeline" icon={<ClipboardCheck className="h-4 w-4 text-emerald-600" />} tint="bg-emerald-50 text-emerald-600">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={reviewRows} dataKey="value" nameKey="name" innerRadius={40} outerRadius={80} label>
                  {reviewRows.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0' }} />
                <Legend iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Top detection types" icon={<Activity className="h-4 w-4 text-rose-600" />} tint="bg-rose-50 text-rose-600">
          <dl className="space-y-2.5">
            {typeRows.slice(0, 8).map((r, i) => (
              <div key={r.name}>
                <div className="flex items-center justify-between text-sm">
                  <dt className="flex items-center gap-2 font-medium text-slate-700">
                    <span className={`flex h-6 w-6 items-center justify-center rounded-lg text-[11px] font-bold ${TYPE_TINTS[i % TYPE_TINTS.length]}`}>
                      {i + 1}
                    </span>
                    {r.name}
                  </dt>
                  <dd className="font-bold text-slate-900">{r.value}</dd>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-primary-500 to-violet-500 transition-all duration-700"
                    style={{ width: `${(r.value / maxType) * 100}%` }}
                  />
                </div>
              </div>
            ))}
            {typeRows.length === 0 && <p className="text-sm text-slate-500">No data.</p>}
          </dl>
          <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
            Events are deduplicated by cooldown windows and require faculty review before penalties are treated as confirmed.
          </p>
        </ChartCard>
      </div>
    </div>
  )
}

function Header() {
  return (
    <div className="mb-6 flex items-center gap-4">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-lg shadow-violet-600/30">
        <Radar className="h-6 w-6" />
      </div>
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">AI detection reports</h1>
        <p className="text-sm text-slate-500">AI detection reports will appear once events are recorded.</p>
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
