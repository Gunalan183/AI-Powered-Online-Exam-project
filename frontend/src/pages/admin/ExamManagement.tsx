import { useEffect, useState } from 'react'
import api from '../../services/api'
import { Card, EmptyState, PageHeader } from '../../components/ui'
import type { Exam as ExamType } from '../../types/exam'

const STATUS_STYLE: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  published: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  closed: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300',
}

export default function ExamManagement() {
  const [exams, setExams] = useState<ExamType[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.get<ExamType[]>('/exams')
      .then((r) => setExams(r.data))
      .catch((e) => setError(e.response?.data?.detail ?? e.message))
  }, [])

  return (
    <div>
      <PageHeader title="Examination management" subtitle="All examinations across the platform" />
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <Card className="p-0">
        {exams.length === 0 && !error ? (
          <div className="p-6"><EmptyState title="No examinations" message="Exams created by faculty will appear here." /></div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500 dark:border-slate-700 dark:text-slate-400">
                <th className="px-5 py-3">Title</th>
                <th className="px-5 py-3">Faculty</th>
                <th className="px-5 py-3">Window</th>
                <th className="px-5 py-3">Students</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {exams.map((e) => (
                <tr key={e.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                  <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">{e.title}</td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-400">{e.faculty_id.slice(-6)}</td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-400">
                    {new Date(e.start_time).toLocaleDateString()} → {new Date(e.end_time).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-400">{e.assigned_student_ids.length}</td>
                  <td className="px-5 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[e.status]}`}>{e.status}</span>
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
