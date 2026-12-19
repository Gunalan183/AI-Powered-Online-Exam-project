import { useCallback, useEffect, useState } from 'react'
import api from '../../services/api'
import { Button, Card, EmptyState, PageHeader } from '../../components/ui'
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

export default function ResultsAnalytics() {
  const [exams, setExams] = useState<ExamType[]>([])
  const [examId, setExamId] = useState('')
  const [report, setReport] = useState<ExamReport | null>(null)
  const [results, setResults] = useState<ExamResult[]>([])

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
    await api.post(`/results/${r.id}/publish`)
    load()
  }

  return (
    <div>
      <PageHeader
        title="Results & analytics"
        subtitle="Exam performance and integrity statistics"
        action={
          <select value={examId} onChange={(e) => setExamId(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100">
            {exams.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
          </select>
        }
      />

      {!report ? (
        <EmptyState title="No data" message="Select an exam to view its report." />
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: 'Attempts submitted', value: `${report.attempts_submitted}/${report.attempts_started}` },
              { label: 'Completion rate', value: `${report.completion_rate}%` },
              { label: 'Average score', value: report.average_percentage !== null ? `${report.average_percentage}%` : '—' },
              { label: 'Suspicious events', value: report.suspicious_events_total },
            ].map((s) => (
              <Card key={s.label}>
                <p className="text-sm text-slate-500 dark:text-slate-400">{s.label}</p>
                <p className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-100">{s.value}</p>
              </Card>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <h2 className="font-semibold text-slate-900 dark:text-slate-100">Score range</h2>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-slate-500">Highest</dt><dd className="font-medium">{report.highest_percentage ?? '—'}%</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Average</dt><dd className="font-medium">{report.average_percentage ?? '—'}%</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Lowest</dt><dd className="font-medium">{report.lowest_percentage ?? '—'}%</dd></div>
              </dl>
              <h3 className="mt-5 font-medium text-slate-900 dark:text-slate-100">Trust score distribution</h3>
              <dl className="mt-2 space-y-1 text-sm">
                {Object.entries(report.trust_score_distribution).map(([k, v]) => (
                  <div key={k} className="flex justify-between"><dt className="text-slate-500">{k} risk</dt><dd>{v} attempts</dd></div>
                ))}
              </dl>
              {Object.keys(report.suspicious_events_by_type).length > 0 && (
                <>
                  <h3 className="mt-5 font-medium text-slate-900 dark:text-slate-100">Events by type</h3>
                  <dl className="mt-2 space-y-1 text-sm">
                    {Object.entries(report.suspicious_events_by_type).map(([k, v]) => (
                      <div key={k} className="flex justify-between"><dt className="text-slate-500">{k}</dt><dd>{v}</dd></div>
                    ))}
                  </dl>
                </>
              )}
            </Card>

            <Card className="p-0">
              <div className="border-b border-slate-200 px-5 py-3 dark:border-slate-700">
                <h2 className="font-semibold text-slate-900 dark:text-slate-100">Results ({results.length})</h2>
              </div>
              {results.length === 0 ? (
                <div className="p-6"><EmptyState title="No results yet" message="Results appear after students submit." /></div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500 dark:border-slate-700 dark:text-slate-400">
                      <th className="px-5 py-2">Student</th>
                      <th className="px-5 py-2">Marks</th>
                      <th className="px-5 py-2">%</th>
                      <th className="px-5 py-2">Status</th>
                      <th className="px-5 py-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((r) => (
                      <tr key={r.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                        <td className="px-5 py-2 text-slate-700 dark:text-slate-300">{r.student_id.slice(-6)}</td>
                        <td className="px-5 py-2">{r.marks_obtained}/{r.total_marks}</td>
                        <td className="px-5 py-2 font-medium">{r.percentage}%</td>
                        <td className="px-5 py-2">
                          <span className={`rounded-full px-2 py-0.5 text-xs ${r.published ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300'}`}>
                            {r.published ? 'published' : 'draft'}
                          </span>
                        </td>
                        <td className="px-5 py-2 text-right">
                          {!r.published && <Button variant="secondary" onClick={() => publish(r)}>Publish</Button>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
