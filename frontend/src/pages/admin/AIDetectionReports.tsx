import { useEffect, useState } from 'react'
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
import api from '../../services/api'
import { Card, EmptyState, PageHeader } from '../../components/ui'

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

function toRows(counts: Record<string, number>) {
  return Object.entries(counts)
    .map(([name, value]) => ({ name: name.replaceAll('_', ' '), value }))
    .sort((a, b) => b.value - a.value)
}

export default function AIDetectionReports() {
  const [data, setData] = useState<Analytics | null>(null)

  useEffect(() => {
    api.get<Analytics>('/monitoring/admin/analytics').then((r) => setData(r.data)).catch(() => setData(null))
  }, [])

  if (!data) return <EmptyState title="No reports" message="AI detection reports will appear once events are recorded." />

  const typeRows = toRows(data.event_type_counts)
  const severityRows = toRows(data.event_severity_counts).map((r) => ({
    ...r,
    fill: SEVERITY_COLORS[r.name.toUpperCase()] ?? '#94a3b8',
  }))
  const totalEvents = typeRows.reduce((s, r) => s + r.value, 0)

  return (
    <div>
      <PageHeader
        title="AI detection reports"
        subtitle={`${totalEvents} suspicious events across ${data.totals.attempts} attempts`}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">Detections by event type</h2>
          <div className="mt-4 h-72">
            {typeRows.length === 0 ? (
              <p className="text-sm text-slate-500">No detections recorded yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={typeRows} layout="vertical" margin={{ left: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis type="category" dataKey="name" width={160} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#6366f1" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card>
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">Severity distribution</h2>
          <div className="mt-4 h-72">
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
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card>
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">Review pipeline</h2>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={toRows(data.event_review_counts)} dataKey="value" nameKey="name" innerRadius={40} outerRadius={80} label>
                  {toRows(data.event_review_counts).map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">Detection summary</h2>
          <dl className="mt-4 space-y-2 text-sm">
            {typeRows.slice(0, 8).map((r) => (
              <div key={r.name} className="flex justify-between border-b border-slate-100 pb-1.5 dark:border-slate-800">
                <dt className="text-slate-600 dark:text-slate-400">{r.name}</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">{r.value}</dd>
              </div>
            ))}
            {typeRows.length === 0 && <p className="text-slate-500">No data.</p>}
          </dl>
          <p className="mt-4 text-xs text-slate-400">
            Events are deduplicated by cooldown windows and require faculty review before penalties are treated as confirmed.
          </p>
        </Card>
      </div>
    </div>
  )
}
