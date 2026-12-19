import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Award,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Loader2,
  Percent,
  Send,
  ShieldAlert,
  TrendingUp,
  Users,
} from 'lucide-react'
import api from '../../services/api'
import { Button, EmptyState } from '../../components/ui'
import type { Exam as ExamType, ExamResult } from '../../types/exam'

interface ExamReport {
  attempts_started: number
  attempts_submitted: number
  completion_rate: number
  average_percentage: number | null
  highest_percentage: number | null
  lowest_percentage: number | null
  suspicious_events_total: number
  suspicious_events_by_type: Record<string, number>
  trust_score_distribution: Record<string, number>
}

const TRUST_COLORS: Record<string, string> = {
  LOW: 'bg-emerald-500',
  MODERATE: 'bg-amber-500',
  HIGH: 'bg-red-500',
}
const TRUST_TEXT: Record<string, string> = {
  LOW: 'text-emerald-600',
  MODERATE: 'text-amber-600',
  HIGH: 'text-red-600',
}

export default function ResultsAnalytics() {
  const [exams, setExams] = useState<ExamType[]>([])
  const [examId, setExamId] = useState('')
  const [report, setReport] = useState<ExamReport | null>(null)
  const [results, setResults] = useState<ExamResult[]>([])
  const [publishing, setPublishing] = useState<string | null>(null)

  useEffect(() => {
    api.get<ExamType[]>('/exams').then((r) => {
      setExams(r.data)
      if (r.data.length) setExamId(r.data[0].id)
    }).catch(() => {})
  }, [])

  const load = useCallback(() => {
    if (!examId) return
    api.get<ExamReport>(`/reports/exams/${examId}`).then((r) => setReport(r.data)).catch(() => setReport(null))
    api.get<ExamResult[]>('/results', { params: { exam_id: examId } }).then((r) => setResults(r.data)).catch(() => setResults([]))
  }, [examId])

  useEffect(() => { load() }, [load])

  const publish = async (r: ExamResult) => {
    setPublishing(r.id)
    try {
      await api.post(`/results/${r.id}/publish`)
      load()
    } finally {
      setPublishing(null)
    }
  }

  const selectedExam = exams.find((e) => e.id === examId)

  const trustEntries = useMemo(() => {
    if (!report) return []
    const total = Object.values(report.trust_score_distribution).reduce((a, b) => a + b, 0) || 1
    return Object.entries(report.trust_score_distribution).map(([k, v]) => ({
      key: k,
      value: v,
      pct: (v / total) * 100,
    }))
  }, [report])

  const eventEntries = useMemo(() => {
    if (!report) return []
    const max = Math.max(1, ...Object.values(report.suspicious_events_by_type))
    return Object.entries(report.suspicious_events_by_type)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => ({ key: k.replace(/_/g, ' '), value: v, pct: (v / max) * 100 }))
  }, [report])

  return (
    <div className="mx-auto max-w-6xl">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-primary-600 text-white shadow-lg shadow-primary-600/30">
            <BarChart3 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Results &amp; analytics</h1>
            <p className="text-sm text-slate-500">Exam performance and integrity statistics</p>
          </div>
        </div>
        <div className="relative">
          <select
            value={examId}
            onChange={(e) => setExamId(e.target.value)}
            className="appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-4 pr-9 text-sm font-medium text-slate-700 shadow-sm transition-all focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-500/15"
          >
            {exams.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </div>
      </div>

      {!report ? (
        <EmptyState title="No data" message="Select an exam to view its report." />
      ) : (
        <>
          {/* Stat cards */}
          <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              {
                label: 'Attempts submitted',
                value: `${report.attempts_submitted}/${report.attempts_started}`,
                sub: `${report.completion_rate}% completion`,
                cls: 'text-primary-600', tile: 'bg-primary-50 text-primary-600', Icon: ClipboardList,
              },
              {
                label: 'Average score',
                value: report.average_percentage !== null ? `${report.average_percentage}%` : '—',
                sub: report.highest_percentage !== null ? `High ${report.highest_percentage}% · Low ${report.lowest_percentage}%` : undefined,
                cls: 'text-emerald-600', tile: 'bg-emerald-50 text-emerald-600', Icon: TrendingUp,
              },
              {
                label: 'Results published',
                value: results.filter((r) => r.published).length,
                sub: `of ${results.length} results`,
                cls: 'text-violet-600', tile: 'bg-violet-50 text-violet-600', Icon: Award,
              },
              {
                label: 'Suspicious events',
                value: report.suspicious_events_total,
                sub: 'flagged by AI monitoring',
                cls: report.suspicious_events_total > 0 ? 'text-red-600' : 'text-slate-500',
                tile: report.suspicious_events_total > 0 ? 'bg-red-50 text-red-600' : 'bg-slate-100 text-slate-500',
                Icon: ShieldAlert,
              },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{s.label}</p>
                  <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${s.tile}`}>
                    <s.Icon className="h-4 w-4" />
                  </span>
                </div>
                <p className={`mt-2 text-2xl font-bold ${s.cls}`}>{s.value}</p>
                {s.sub && <p className="mt-0.5 text-xs text-slate-400">{s.sub}</p>}
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Analytics column */}
            <div className="space-y-6 lg:col-span-3 lg:grid lg:grid-cols-3 lg:gap-6 lg:space-y-0">
              {/* Score range */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 bg-gradient-to-r from-emerald-50 to-white px-5 py-3.5">
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Percent className="h-4 w-4 text-emerald-600" /> Score range
                  </h2>
                </div>
                <div className="space-y-3 p-5">
                  {[
                    { label: 'Highest', value: report.highest_percentage, bar: 'bg-emerald-500', text: 'text-emerald-600' },
                    { label: 'Average', value: report.average_percentage, bar: 'bg-primary-500', text: 'text-primary-600' },
                    { label: 'Lowest', value: report.lowest_percentage, bar: 'bg-amber-500', text: 'text-amber-600' },
                  ].map((r) => (
                    <div key={r.label}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span className="font-medium text-slate-600">{r.label}</span>
                        <span className={`font-bold ${r.text}`}>{r.value !== null ? `${r.value}%` : '—'}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div className={`h-full rounded-full ${r.bar} transition-all`} style={{ width: `${r.value ?? 0}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Trust distribution */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 bg-gradient-to-r from-cyan-50 to-white px-5 py-3.5">
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <ShieldAlert className="h-4 w-4 text-cyan-600" /> Trust score distribution
                  </h2>
                </div>
                <div className="space-y-3 p-5">
                  {trustEntries.length === 0 && <p className="text-sm text-slate-400">No attempts yet.</p>}
                  {trustEntries.map((t) => (
                    <div key={t.key}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span className={`font-semibold ${TRUST_TEXT[t.key] ?? 'text-slate-600'}`}>{t.key} risk</span>
                        <span className="font-bold text-slate-700">{t.value} attempt{t.value === 1 ? '' : 's'}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${TRUST_COLORS[t.key] ?? 'bg-slate-400'} transition-all`}
                          style={{ width: `${t.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Events by type */}
              {eventEntries.length > 0 && (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="border-b border-slate-100 bg-gradient-to-r from-red-50 to-white px-5 py-3.5">
                    <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <ShieldAlert className="h-4 w-4 text-red-600" /> Events by type
                    </h2>
                  </div>
                  <div className="space-y-2.5 p-5">
                    {eventEntries.map((ev) => (
                      <div key={ev.key}>
                        <div className="mb-1 flex justify-between text-sm">
                          <span className="capitalize font-medium text-slate-600">{ev.key}</span>
                          <span className="font-bold text-slate-700">{ev.value}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div className="h-full rounded-full bg-gradient-to-r from-red-400 to-orange-500 transition-all" style={{ width: `${ev.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Results table */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-3">
              <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-violet-50 to-white px-5 py-3.5">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Users className="h-4 w-4 text-violet-600" /> Results
                  <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-bold text-violet-700">{results.length}</span>
                </h2>
                {selectedExam && (
                  <span className="text-xs text-slate-400">{selectedExam.title}</span>
                )}
              </div>
              {results.length === 0 ? (
                <div className="p-6">
                  <EmptyState title="No results yet" message="Results appear after students submit." />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/60 text-left text-xs uppercase tracking-wider text-slate-500">
                        <th className="px-5 py-3">Student</th>
                        <th className="px-5 py-3">Marks</th>
                        <th className="px-5 py-3">Score</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {results.map((r) => (
                        <tr key={r.id} className="border-b border-slate-50 transition-colors last:border-0 hover:bg-slate-50/60">
                          <td className="px-5 py-3">
                            <span className="font-mono text-xs text-slate-500">…{r.student_id.slice(-8)}</span>
                          </td>
                          <td className="px-5 py-3 font-medium text-slate-700">
                            {r.marks_obtained}<span className="text-slate-400">/{r.total_marks}</span>
                          </td>
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className={`h-full rounded-full ${r.percentage >= 60 ? 'bg-emerald-500' : r.percentage >= 35 ? 'bg-amber-500' : 'bg-red-500'}`}
                                  style={{ width: `${Math.min(100, r.percentage)}%` }}
                                />
                              </div>
                              <span className="font-bold text-slate-800">{r.percentage}%</span>
                            </div>
                          </td>
                          <td className="px-5 py-3">
                            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
                              r.published ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                            }`}>
                              {r.published ? <CheckCircle2 className="h-3 w-3" /> : <Loader2 className="h-3 w-3" />}
                              {r.published ? 'Published' : 'Draft'}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-right">
                            {!r.published && (
                              <Button variant="secondary" disabled={publishing === r.id} onClick={() => publish(r)}>
                                {publishing === r.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                                Publish
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
