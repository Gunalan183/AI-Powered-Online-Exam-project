import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../services/api'
import { Card, EmptyState, PageHeader } from '../../components/ui'
import type { ExamResult } from '../../types/exam'

export default function ExamResults() {
  const [results, setResults] = useState<ExamResult[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.get<ExamResult[]>('/results/mine')
      .then((r) => setResults(r.data))
      .catch((e) => setError(e.response?.data?.detail ?? e.message))
  }, [])

  return (
    <div>
      <PageHeader title="Results" subtitle="Published examination scores" />
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {results.length === 0 && !error ? (
        <EmptyState title="No published results" message="Results appear here after faculty publishes them." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {results.map((r) => (
            <Card key={r.id}>
              <p className="text-xs uppercase text-slate-400">Exam {r.exam_id.slice(-6)}</p>
              <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-slate-100">{r.percentage}%</p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {r.marks_obtained} / {r.total_marks} marks
              </p>
              <p className="mt-2 text-xs text-slate-400">
                {r.evaluated_at ? `Evaluated ${new Date(r.evaluated_at).toLocaleDateString()}` : ''}
              </p>
            </Card>
          ))}
        </div>
      )}
      <p className="mt-6 text-sm">
        <Link to="/student/history" className="text-primary-700 hover:underline dark:text-primary-400">View attempt history →</Link>
      </p>
    </div>
  )
}
