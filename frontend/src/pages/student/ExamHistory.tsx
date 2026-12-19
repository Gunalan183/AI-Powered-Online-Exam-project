import { useEffect, useState } from 'react'
import api from '../../services/api'
import { Card, EmptyState, PageHeader } from '../../components/ui'
import type { Attempt, Exam as ExamType } from '../../types/exam'

export default function ExamHistory() {
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [exams, setExams] = useState<Record<string, ExamType>>({})

  useEffect(() => {
    api.get<Attempt[]>('/attempts/mine').then((r) => setAttempts(r.data)).catch(() => {})
    api.get<ExamType[]>('/exams').then((r) => {
      setExams(Object.fromEntries(r.data.map((e) => [e.id, e])))
    }).catch(() => {})
  }, [])

  const STATUS_STYLE: Record<string, string> = {
    in_progress: 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
    submitted: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
    auto_submitted: 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
    terminated: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300',
  }

  return (
    <div>
      <PageHeader title="Examination history" subtitle="All your past and current attempts" />
      <Card className="p-0">
        {attempts.length === 0 ? (
          <div className="p-6"><EmptyState title="No attempts yet" message="Your exam attempts will be listed here." /></div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500 dark:border-slate-700 dark:text-slate-400">
                <th className="px-5 py-3">Exam</th>
                <th className="px-5 py-3">Started</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Trust score</th>
                <th className="px-5 py-3">Warnings</th>
              </tr>
            </thead>
            <tbody>
              {attempts.map((a) => (
                <tr key={a.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                  <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">{exams[a.exam_id]?.title ?? `Exam ${a.exam_id.slice(-6)}`}</td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-400">{new Date(a.start_time).toLocaleString()}</td>
                  <td className="px-5 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[a.attempt_status] ?? ''}`}>{a.attempt_status}</span>
                  </td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-400">{a.trust_score ?? '—'}</td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-400">{a.total_warnings}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  )
}
