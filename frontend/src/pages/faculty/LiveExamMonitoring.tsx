import { useCallback, useEffect, useState } from 'react'
import api, { getToken } from '../../services/api'
import { Card, EmptyState, PageHeader } from '../../components/ui'
import type { Exam as ExamType } from '../../types/exam'

interface LiveStudent {
  attempt_id: string
  student_id: string
  student_name: string
  attempt_status: string
  face_verification_status: string
  trust_score: number | null
  total_warnings: number
  latest_event: { event_type: string; severity: string; timestamp: string } | null
}

interface LiveData {
  exam_title: string
  total_assigned: number
  active_attempts: number
  submitted: number
  students: LiveStudent[]
  recent_events: { id: string; event_type: string; severity: string; timestamp: string; student_id: string }[]
}

const STATUS_DOT: Record<string, string> = {
  in_progress: 'bg-emerald-500',
  submitted: 'bg-blue-500',
  auto_submitted: 'bg-amber-500',
  terminated: 'bg-red-500',
}

export default function LiveExamMonitoring() {
  const [exams, setExams] = useState<ExamType[]>([])
  const [examId, setExamId] = useState<string>('')
  const [data, setData] = useState<LiveData | null>(null)

  useEffect(() => {
    api.get<ExamType[]>('/exams', { params: { status: 'published' } })
      .then((r) => {
        setExams(r.data)
        if (r.data.length) setExamId(r.data[0].id)
      })
      .catch(() => {})
  }, [])

  const load = useCallback(() => {
    if (!examId) return
    api.get<LiveData>(`/monitoring/live/${examId}`).then((r) => setData(r.data)).catch(() => setData(null))
  }, [examId])

  useEffect(() => {
    load()
    const t = setInterval(load, 15000) // fallback if the socket drops
    return () => clearInterval(t)
  }, [load])

  // Live updates: the backend pushes a message whenever a suspicious event is
  // recorded or reviewed; we then refresh the snapshot.
  useEffect(() => {
    const token = getToken()
    if (!examId || !token) return
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws'
    const ws = new WebSocket(
      `${proto}://${window.location.host}/api/monitoring/ws/${examId}?token=${encodeURIComponent(token)}`,
    )
    ws.onmessage = () => load()
    return () => ws.close()
  }, [examId, load])

  return (
    <div>
      <PageHeader
        title="Live examination monitoring"
        subtitle="Real-time attempt status and AI events (refreshes every 5s)"
        action={
          <select
            value={examId}
            onChange={(e) => setExamId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
          >
            {exams.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
          </select>
        }
      />

      {!data ? (
        <EmptyState title="No live data" message="Select a published exam or wait for attempts to start." />
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-4">
            {[
              { label: 'Assigned', value: data.total_assigned },
              { label: 'Active attempts', value: data.active_attempts },
              { label: 'Submitted', value: data.submitted },
              { label: 'Trust alerts (today)', value: data.recent_events.length },
            ].map((s) => (
              <Card key={s.label}>
                <p className="text-sm text-slate-500 dark:text-slate-400">{s.label}</p>
                <p className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-100">{s.value}</p>
              </Card>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="space-y-3 lg:col-span-2">
              {data.students.length === 0 && <EmptyState title="No attempts yet" message="Students will appear here once they start the exam." />}
              {data.students.map((s) => (
                <Card key={s.attempt_id}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className={`h-2.5 w-2.5 rounded-full ${STATUS_DOT[s.attempt_status] ?? 'bg-slate-400'}`} />
                      <div>
                        <p className="font-medium text-slate-900 dark:text-slate-100">{s.student_name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {s.attempt_status} · face: {s.face_verification_status}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                        {s.trust_score !== null ? s.trust_score : '—'}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{s.total_warnings} warnings</p>
                    </div>
                  </div>
                  {s.latest_event && (
                    <p className="mt-2 rounded-lg bg-amber-50 px-3 py-1.5 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                      Latest: {s.latest_event.event_type} ({s.latest_event.severity}) — {new Date(s.latest_event.timestamp).toLocaleTimeString()}
                    </p>
                  )}
                </Card>
              ))}
            </div>

            <Card>
              <h2 className="font-semibold text-slate-900 dark:text-slate-100">Recent events</h2>
              <div className="mt-3 max-h-[32rem] space-y-2 overflow-y-auto">
                {data.recent_events.length === 0 && <p className="text-sm text-slate-500">No suspicious events today.</p>}
                {data.recent_events.map((e) => (
                  <div key={e.id} className="rounded-lg border border-slate-200 p-2 text-xs dark:border-slate-700">
                    <p className="font-medium text-slate-800 dark:text-slate-200">{e.event_type}</p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {e.severity} · {new Date(e.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
