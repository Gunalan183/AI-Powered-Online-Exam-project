import { useCallback, useEffect, useState } from 'react'
import api from '../../services/api'
import { Button, Card, EmptyState, PageHeader } from '../../components/ui'
import type { Exam as ExamType } from '../../types/exam'

const STATUS_STYLE: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  published: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  closed: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300',
}

export default function ExamSchedule() {
  const [exams, setExams] = useState<ExamType[]>([])
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(() => {
    api.get<ExamType[]>('/exams').then((r) => setExams(r.data)).catch((e) => setError(e.response?.data?.detail ?? e.message))
  }, [])

  useEffect(() => { load() }, [load])

  const setStatus = async (exam: ExamType, status: 'published' | 'closed' | 'draft') => {
    try {
      await api.patch(`/exams/${exam.id}`, { status })
      load()
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(detail ?? 'Update failed')
    }
  }

  return (
    <div>
      <PageHeader title="Examination schedule" subtitle="Publish, close, and monitor exam windows" />
      {error && <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>}
      <Card className="p-0">
        {exams.length === 0 ? (
          <div className="p-6"><EmptyState title="No exams scheduled" message="Create an examination first." /></div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
                <th className="px-5 py-3">Title</th>
                <th className="px-5 py-3">Window</th>
                <th className="px-5 py-3">Duration</th>
                <th className="px-5 py-3">Students</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {exams.map((e) => (
                <tr key={e.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                  <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">{e.title}</td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-400">
                    {new Date(e.start_time).toLocaleString()} → {new Date(e.end_time).toLocaleString()}
                  </td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-400">{e.duration_minutes} min</td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-400">{e.assigned_student_ids.length}</td>
                  <td className="px-5 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[e.status]}`}>{e.status}</span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      {e.status !== 'published' && e.status !== 'closed' && (
                        <Button variant="secondary" onClick={() => setStatus(e, 'published')}>Publish</Button>
                      )}
                      {e.status === 'published' && (
                        <Button variant="secondary" onClick={() => setStatus(e, 'closed')}>Close</Button>
                      )}
                      {e.status === 'closed' && (
                        <Button variant="ghost" onClick={() => setStatus(e, 'draft')}>Reopen as draft</Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  )
}
