import { useEffect, useState } from 'react'
import api from '../../services/api'
import { Card, EmptyState, PageHeader } from '../../components/ui'
import type { Attempt, Exam as ExamType } from '../../types/exam'

interface AppliedPenalty {
  event_id: string
  event_type: string
  penalty: number
  reason: string
}

interface TrustSummary {
  attempt_trust_score: number | null
  total_warnings: number
  trust_score: {
    initial_score: number
    penalty_points: number
    final_score: number
    risk_level: string
    calculation_details?: { applied_events?: AppliedPenalty[] }
  } | null
  events: {
    id: string
    event_type: string
    severity: string
    confidence: number
    timestamp: string
    review_status: string
  }[]
}

const RISK_STYLE: Record<string, string> = {
  LOW: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  MODERATE: 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  HIGH: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300',
}

export default function ExamHistory() {
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [exams, setExams] = useState<Record<string, ExamType>>({})
  const [openId, setOpenId] = useState<string | null>(null)
  const [details, setDetails] = useState<Record<string, TrustSummary | null>>({})

  useEffect(() => {
    api.get<Attempt[]>('/attempts/mine').then((r) => setAttempts(r.data)).catch(() => {})
    api.get<ExamType[]>('/exams').then((r) => {
      setExams(Object.fromEntries(r.data.map((e) => [e.id, e])))
    }).catch(() => {})
  }, [])

  const toggle = (attemptId: string) => {
    if (openId === attemptId) {
      setOpenId(null)
      return
    }
    setOpenId(attemptId)
    if (details[attemptId] !== undefined) return
    api
      .get<TrustSummary>(`/monitoring/attempts/${attemptId}/trust-summary`)
      .then((r) => setDetails((d) => ({ ...d, [attemptId]: r.data })))
      .catch(() => setDetails((d) => ({ ...d, [attemptId]: null })))
  }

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
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {attempts.map((a) => {
                const detail = details[a.id]
                const open = openId === a.id
                return [
                  <tr key={a.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                    <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">{exams[a.exam_id]?.title ?? `Exam ${a.exam_id.slice(-6)}`}</td>
                    <td className="px-5 py-3 text-slate-600 dark:text-slate-400">{new Date(a.start_time).toLocaleString()}</td>
                    <td className="px-5 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[a.attempt_status] ?? ''}`}>{a.attempt_status}</span>
                    </td>
                    <td className="px-5 py-3 text-slate-600 dark:text-slate-400">{a.trust_score ?? '—'}</td>
                    <td className="px-5 py-3 text-slate-600 dark:text-slate-400">{a.total_warnings}</td>
                    <td className="px-5 py-3 text-right">
                      <button onClick={() => toggle(a.id)} className="text-xs font-medium text-primary-700 hover:underline dark:text-primary-400">
                        {open ? 'Hide' : 'Details'}
                      </button>
                    </td>
                  </tr>,
                  open && (
                    <tr key={`${a.id}-detail`} className="border-b border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/50">
                      <td colSpan={6} className="px-5 py-4">
                        {detail === undefined && <p className="text-xs text-slate-500">Loading…</p>}
                        {detail === null && <p className="text-xs text-slate-500">Trust summary unavailable.</p>}
                        {detail && (
                          <div className="space-y-3 text-xs">
                            {detail.trust_score && (
                              <div className="flex flex-wrap items-center gap-3">
                                <span className="font-semibold text-slate-700 dark:text-slate-200">
                                  Score {detail.trust_score.final_score} / {detail.trust_score.initial_score}
                                </span>
                                <span className={`rounded-full px-2 py-0.5 font-medium ${RISK_STYLE[detail.trust_score.risk_level] ?? ''}`}>
                                  {detail.trust_score.risk_level} suspicion
                                </span>
                                <span className="text-slate-500">
                                  {detail.trust_score.penalty_points} pts penalized
                                </span>
                              </div>
                            )}
                            {detail.trust_score?.calculation_details?.applied_events && detail.trust_score.calculation_details.applied_events.length > 0 && (
                              <div>
                                <p className="mb-1 font-medium text-slate-600 dark:text-slate-300">Penalty breakdown</p>
                                <ul className="space-y-0.5 text-slate-500 dark:text-slate-400">
                                  {detail.trust_score.calculation_details.applied_events.map((p, i) => (
                                    <li key={i}>
                                      {p.event_type}: {p.penalty > 0 ? `−${p.penalty}` : 'no penalty'}
                                      {p.reason === 'cooldown' ? ' (cooldown)' : ''}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            <div>
                              <p className="mb-1 font-medium text-slate-600 dark:text-slate-300">Incident timeline</p>
                              {detail.events.length === 0 ? (
                                <p className="text-slate-500">No suspicious events recorded.</p>
                              ) : (
                                <ul className="space-y-0.5 text-slate-500 dark:text-slate-400">
                                  {detail.events.slice(0, 20).map((e) => (
                                    <li key={e.id}>
                                      {new Date(e.timestamp).toLocaleString()} · {e.event_type} · {e.severity} ·{' '}
                                      {e.review_status}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                            <p className="text-slate-400">
                              Trust score is a monitoring indicator, not proof of misconduct.
                            </p>
                          </div>
                        )}
                      </td>
                    </tr>
                  ),
                ]
              })}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  )
}
