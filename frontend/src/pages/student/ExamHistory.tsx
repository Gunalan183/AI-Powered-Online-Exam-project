import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  Award,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileText,
  History,
  Loader2,
  ShieldAlert,
  Timer,
} from 'lucide-react'
import api from '../../services/api'
import { EmptyState } from '../../components/ui'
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

const RISK_STYLE: Record<string, { badge: string; bar: string; text: string }> = {
  LOW: { badge: 'bg-emerald-100 text-emerald-700', bar: 'bg-emerald-500', text: 'text-emerald-600' },
  MODERATE: { badge: 'bg-amber-100 text-amber-700', bar: 'bg-amber-500', text: 'text-amber-600' },
  HIGH: { badge: 'bg-red-100 text-red-700', bar: 'bg-red-500', text: 'text-red-600' },
}

const STATUS_STYLE: Record<string, { label: string; cls: string; Icon: typeof CheckCircle2 }> = {
  in_progress: { label: 'In progress', cls: 'bg-blue-100 text-blue-700', Icon: Timer },
  submitted: { label: 'Submitted', cls: 'bg-emerald-100 text-emerald-700', Icon: CheckCircle2 },
  auto_submitted: { label: 'Auto-submitted', cls: 'bg-amber-100 text-amber-700', Icon: AlertTriangle },
  terminated: { label: 'Terminated', cls: 'bg-red-100 text-red-700', Icon: ShieldAlert },
}

const SEV_DOT: Record<string, string> = {
  LOW: 'bg-slate-300',
  MEDIUM: 'bg-amber-400',
  HIGH: 'bg-orange-500',
  CRITICAL: 'bg-red-500',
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

  const stats = useMemo(() => {
    const scored = attempts.filter((a) => a.trust_score !== null)
    return {
      total: attempts.length,
      inProgress: attempts.filter((a) => a.attempt_status === 'in_progress').length,
      submitted: attempts.filter((a) => ['submitted', 'auto_submitted'].includes(a.attempt_status)).length,
      avgTrust: scored.length ? Math.round(scored.reduce((s, a) => s + (a.trust_score ?? 0), 0) / scored.length) : null,
      warnings: attempts.reduce((s, a) => s + a.total_warnings, 0),
    }
  }, [attempts])

  return (
    <div className="mx-auto max-w-4xl">
      {/* Header */}
      <div className="mb-6 flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-lg shadow-violet-600/30">
          <History className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Examination history</h1>
          <p className="text-sm text-slate-500">All your past and current attempts</p>
        </div>
      </div>

      {/* Stats */}
      {attempts.length > 0 && (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Total attempts', value: stats.total, cls: 'text-primary-600', tile: 'bg-primary-50 text-primary-600', Icon: FileText },
            { label: 'Submitted', value: stats.submitted, cls: 'text-emerald-600', tile: 'bg-emerald-50 text-emerald-600', Icon: CheckCircle2 },
            { label: 'In progress', value: stats.inProgress, cls: 'text-blue-600', tile: 'bg-blue-50 text-blue-600', Icon: Timer },
            { label: 'Avg trust score', value: stats.avgTrust ?? '—', cls: stats.avgTrust !== null && stats.avgTrust < 80 ? 'text-red-600' : 'text-emerald-600', tile: 'bg-violet-50 text-violet-600', Icon: ShieldAlert },
          ].map((s) => (
            <div key={s.label} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${s.tile}`}>
                <s.Icon className="h-5 w-5" />
              </span>
              <div>
                <p className={`text-xl font-bold ${s.cls}`}>{s.value}</p>
                <p className="text-xs font-medium text-slate-500">{s.label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {attempts.length === 0 ? (
        <EmptyState title="No attempts yet" message="Your exam attempts will be listed here." />
      ) : (
        <div className="space-y-3">
          {attempts.map((a) => {
            const detail = details[a.id]
            const open = openId === a.id
            const st = STATUS_STYLE[a.attempt_status] ?? STATUS_STYLE.submitted
            const risk = detail?.trust_score?.risk_level
            const riskStyle = risk ? RISK_STYLE[risk] : null
            const trustPct = detail?.trust_score
              ? Math.max(0, Math.min(100, (detail.trust_score.final_score / detail.trust_score.initial_score) * 100))
              : a.trust_score !== null
                ? Math.max(0, Math.min(100, a.trust_score))
                : null

            return (
              <div
                key={a.id}
                className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition-all ${
                  open ? 'border-primary-300 ring-1 ring-primary-200' : 'border-slate-200 hover:shadow-md'
                }`}
              >
                {/* Row header */}
                <button onClick={() => toggle(a.id)} className="flex w-full items-center gap-4 p-4 text-left sm:p-5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500/15 to-violet-600/15 text-primary-600">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-semibold text-slate-900">
                        {exams[a.exam_id]?.title ?? `Exam ${a.exam_id.slice(-6)}`}
                      </h3>
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${st.cls}`}>
                        <st.Icon className="h-3 w-3" /> {st.label}
                      </span>
                    </div>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1"><CalendarClock className="h-3 w-3" /> {new Date(a.start_time).toLocaleString()}</span>
                      {a.total_warnings > 0 && (
                        <span className="inline-flex items-center gap-1 text-amber-600">
                          <AlertTriangle className="h-3 w-3" /> {a.total_warnings} warning{a.total_warnings === 1 ? '' : 's'}
                        </span>
                      )}
                    </p>
                  </div>
                  {/* Trust score mini */}
                  <div className="hidden w-32 sm:block">
                    <div className="mb-1 flex justify-between text-[10px] font-semibold uppercase text-slate-400">
                      <span>Trust</span>
                      <span className={riskStyle?.text ?? 'text-slate-500'}>{a.trust_score ?? '—'}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${riskStyle?.bar ?? 'bg-slate-300'}`}
                        style={{ width: `${trustPct ?? 0}%` }}
                      />
                    </div>
                  </div>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
                </button>

                {/* Expanded detail */}
                {open && (
                  <div className="border-t border-slate-100 bg-gradient-to-b from-slate-50/80 to-white px-5 py-4 dark:border-slate-800 dark:from-slate-800/40 dark:to-slate-900 sm:px-6">
                    {detail === undefined && (
                      <p className="flex items-center gap-2 text-xs text-slate-500"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading trust summary…</p>
                    )}
                    {detail === null && <p className="text-xs text-slate-500">Trust summary unavailable.</p>}
                    {detail && (
                      <div className="space-y-4">
                        {detail.trust_score && (
                          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                            <div className="flex items-center gap-2">
                              <Award className="h-4 w-4 text-violet-500" />
                              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                {detail.trust_score.final_score}
                                <span className="text-xs font-normal text-slate-400"> / {detail.trust_score.initial_score}</span>
                              </span>
                            </div>
                            {riskStyle && (
                              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${riskStyle.badge}`}>
                                {detail.trust_score.risk_level} risk
                              </span>
                            )}
                            <span className="text-xs text-slate-500">
                              {detail.trust_score.penalty_points} pts penalized · {detail.total_warnings} warning{detail.total_warnings === 1 ? '' : 's'}
                            </span>
                          </div>
                        )}

                        {detail.trust_score?.calculation_details?.applied_events && detail.trust_score.calculation_details.applied_events.length > 0 && (
                          <div>
                            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                              <Activity className="h-3.5 w-3.5" /> Penalty breakdown
                            </p>
                            <ul className="space-y-1">
                              {detail.trust_score.calculation_details.applied_events.map((p, i) => (
                                <li key={i} className="flex items-center gap-2 rounded-lg bg-white px-3 py-1.5 text-xs text-slate-600 ring-1 ring-slate-100 dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-800">
                                  <span className={`h-1.5 w-1.5 rounded-full ${p.penalty > 0 ? 'bg-red-400' : 'bg-slate-300'}`} />
                                  <span className="font-medium">{p.event_type.replaceAll('_', ' ')}</span>
                                  <span className={p.penalty > 0 ? 'font-bold text-red-500' : 'text-slate-400'}>
                                    {p.penalty > 0 ? `−${p.penalty}` : 'no penalty'}
                                  </span>
                                  {p.reason === 'cooldown' && <span className="text-slate-400">(cooldown)</span>}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div>
                          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                            <Clock className="h-3.5 w-3.5" /> Incident timeline
                          </p>
                          {detail.events.length === 0 ? (
                            <p className="flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" /> No suspicious events recorded.
                            </p>
                          ) : (
                            <ul className="max-h-56 space-y-1 overflow-y-auto pr-1">
                              {detail.events.slice(0, 20).map((e) => (
                                <li key={e.id} className="flex items-center gap-2.5 rounded-lg bg-white px-3 py-1.5 text-xs ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800">
                                  <span className={`h-2 w-2 shrink-0 rounded-full ${SEV_DOT[e.severity] ?? 'bg-slate-300'}`} />
                                  <span className="text-slate-400">{new Date(e.timestamp).toLocaleString()}</span>
                                  <span className="font-medium capitalize text-slate-700 dark:text-slate-300">{e.event_type.replaceAll('_', ' ')}</span>
                                  <span className="ml-auto rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-800">
                                    {e.review_status}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
                          <ShieldAlert className="h-3 w-3" />
                          Trust score is a monitoring indicator, not proof of misconduct.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
