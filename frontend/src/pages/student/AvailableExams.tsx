import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarClock } from 'lucide-react'
import api from '../../services/api'
import { Card, EmptyState, PageHeader } from '../../components/ui'
import type { Exam as ExamType } from '../../types/exam'

function windowStatus(e: ExamType) {
  const now = Date.now()
  const start = new Date(e.start_time).getTime()
  const end = new Date(e.end_time).getTime()
  if (now < start) return { label: 'Upcoming', cls: 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300' }
  if (now > end) return { label: 'Closed', cls: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' }
  return { label: 'Open', cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' }
}

export default function AvailableExams() {
  const [exams, setExams] = useState<ExamType[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.get<ExamType[]>('/exams')
      .then((r) => setExams(r.data))
      .catch((e) => setError(e.response?.data?.detail ?? e.message))
  }, [])

  return (
    <div>
      <PageHeader title="My examinations" subtitle="Exams assigned to you by faculty" />
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {exams.length === 0 && !error ? (
        <EmptyState title="No exams available" message="When faculty publish an exam assigned to you, it will appear here." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {exams.map((e) => {
            const w = windowStatus(e)
            return (
              <Card key={e.id}>
                <div className="flex items-start justify-between">
                  <h3 className="font-semibold text-slate-900 dark:text-slate-100">{e.title}</h3>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${w.cls}`}>{w.label}</span>
                </div>
                {e.description && <p className="mt-2 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">{e.description}</p>}
                <p className="mt-3 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  <CalendarClock className="h-3.5 w-3.5" />
                  {new Date(e.start_time).toLocaleString()} — {new Date(e.end_time).toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {e.duration_minutes} min · {e.total_marks} marks{e.negative_marking > 0 ? ` · −${e.negative_marking} negative` : ''}
                </p>
                <Link
                  to={`/student/exams/${e.id}/instructions`}
                  className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary-700 hover:underline dark:text-primary-400"
                >
                  View instructions <ArrowRight className="h-4 w-4" />
                </Link>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
