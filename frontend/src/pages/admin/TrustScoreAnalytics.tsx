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

function toRows(counts: Record<string, number>) {
  return Object.entries(counts)
    .map(([name, value]) => ({ name: name.replaceAll('_', ' '), value }))
    .sort((a, b) => b.value - a.value)
}

export default function TrustScoreAnalytics() {
  const [data, setData] = useState<Analytics | null>(null)

  useEffect(() => {
    api.get<Analytics>('/monitoring/admin/analytics').then((r) => setData(r.data)).catch(() => setData(null))
  }, [])

  if (!data) return <EmptyState title="No analytics" message="Trust analytics will appear once the system has activity." />

  const trustRows = Object.entries(data.trust_distribution).map(([name, value]) => ({ name, value }))
  const eventRows = toRows(data.event_type_counts)

  return (
    <div>
      <PageHeader title="Trust score analytics" subtitle="Integrity score distribution and suspicious-event statistics" />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total attempts', value: data.totals.attempts },
          { label: 'Completion rate', value: `${data.completion_rate}%` },
          { label: 'Avg trust score', value: data.avg_trust_score ?? '—' },
          { label: 'Published results', value: `${data.performance.published}/${data.performance.results}` },
        ].map((s) => (
          <Card key={s.label}>
            <p className="text-sm text-slate-500 dark:text-slate-400">{s.label}</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-100">{s.value}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">Trust score distribution</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            LOW ≥80 · MODERATE 50–79 · HIGH &lt;50 (monitoring indicator, not proof of misconduct)
          </p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={trustRows} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90} label>
                  {trustRows.map((r) => (
                    <Cell key={r.name} fill={TRUST_COLORS[r.name] ?? '#94a3b8'} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">Suspicious events by type</h2>
          <div className="mt-4 h-64">
            {eventRows.length === 0 ? (
              <p className="text-sm text-slate-500">No suspicious events recorded yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={eventRows} layout="vertical" margin={{ left: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#6366f1" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card>
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">Attempts by status</h2>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={toRows(data.attempt_status)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#0ea5e9">
                  {toRows(data.attempt_status).map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">Event review status</h2>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={toRows(data.event_review_counts)} dataKey="value" nameKey="name" innerRadius={40} outerRadius={80} label>
                  {toRows(data.event_review_counts).map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  )
}
