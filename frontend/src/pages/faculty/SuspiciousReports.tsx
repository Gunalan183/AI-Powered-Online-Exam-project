import { useCallback, useEffect, useState } from 'react'
import api from '../../services/api'
import { Button, Card, EmptyState, PageHeader } from '../../components/ui'
import type { Exam as ExamType } from '../../types/exam'

interface SuspiciousEvent {
  id: string
  attempt_id: string
  student_id: string
  event_type: string
  confidence: number
  severity: string
  timestamp: string
  review_status: 'PENDING' | 'CONFIRMED' | 'DISMISSED'
  faculty_feedback: string | null
}

const SEV_STYLE: Record<string, string> = {
  LOW: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  MEDIUM: 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  HIGH: 'bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300',
  CRITICAL: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300',
}

export default function SuspiciousReports() {
  const [exams, setExams] = useState<ExamType[]>([])
  const [examId, setExamId] = useState('')
  const [events, setEvents] = useState<SuspiciousEvent[]>([])
  const [filter, setFilter] = useState('')

  useEffect(() => {
    api.get<ExamType[]>('/exams').then((r) => {
      setExams(r.data)
      if (r.data.length) setExamId(r.data[0].id)
    }).catch(() => {})
  }, [])

  const load = useCallback(() => {
    if (!examId) return
    api.get<SuspiciousEvent[]>(`/monitoring/exams/${examId}/events`, { params: filter ? { review_status: filter } : {} })
      .then((r) => setEvents(r.data)).catch(() => setEvents([]))
  }, [examId, filter])

  useEffect(() => { load() }, [load])

  const review = async (e: SuspiciousEvent, status: 'CONFIRMED' | 'DISMISSED') => {
    await api.patch(`/monitoring/events/${e.id}/review`, { review_status: status, faculty_feedback: null })
    load()
  }

  return (
    <div>
      <PageHeader
        title="Suspicious activity reports"
        subtitle="Review AI-flagged events. Scores are monitoring indicators, not proof of misconduct."
        action={
          <div className="flex gap-2">
            <select value={examId} onChange={(e) => setExamId(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100">
              {exams.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
            </select>
            <select value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100">
              <option value="">All statuses</option>
              <option value="PENDING">Pending</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="DISMISSED">Dismissed</option>
            </select>
          </div>
        }
      />
      <div className="space-y-3">
        {events.length === 0 && <EmptyState title="No suspicious events" message="AI detections will appear here for review." />}
        {events.map((e) => (
          <Card key={e.id}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-medium text-slate-900 dark:text-slate-100">{e.event_type}</p>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${SEV_STYLE[e.severity] ?? SEV_STYLE.MEDIUM}`}>{e.severity}</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">{e.review_status}</span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  confidence {(e.confidence * 100).toFixed(0)}% · {new Date(e.timestamp).toLocaleString()} · attempt {e.attempt_id.slice(-6)}
                </p>
              </div>
              {e.review_status === 'PENDING' && (
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => review(e, 'DISMISSED')}>Dismiss</Button>
                  <Button onClick={() => review(e, 'CONFIRMED')}>Confirm</Button>
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
