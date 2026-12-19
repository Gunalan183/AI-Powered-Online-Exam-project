import { useCallback, useEffect, useRef, useState } from 'react'
import api, { getToken } from '../../services/api'
import {
  Activity,
  AlertTriangle,
  Camera,
  ChevronDown,
  Clock,
  FileWarning,
  Radio,
  ShieldCheck,
  UserCheck,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react'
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
  recent_events: {
    id: string
    event_type: string
    severity: string
    timestamp: string
    student_id: string
    attempt_id?: string
    evidence_reference?: string | null
  }[]
}

function EvidenceThumb({ eventId }: { eventId: string }) {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    let objectUrl: string | null = null
    let cancelled = false
    api
      .get(`/monitoring/evidence/${eventId}`, { responseType: 'blob' })
      .then((res) => {
        if (cancelled) return
        objectUrl = URL.createObjectURL(res.data)
        setUrl(objectUrl)
      })
      .catch(() => setUrl(null))
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [eventId])

  if (!url) return null
  return (
    <a href={url} target="_blank" rel="noreferrer" className="mt-2 block overflow-hidden rounded-lg border border-slate-200">
      <img src={url} alt="Event evidence" className="max-h-28 w-full object-cover" />
    </a>
  )
}

const STATUS_META: Record<string, { label: string; dot: string; pill: string }> = {
  in_progress: { label: 'Live', dot: 'bg-emerald-500', pill: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' },
  submitted: { label: 'Submitted', dot: 'bg-blue-500', pill: 'bg-blue-50 text-blue-700 ring-blue-600/20' },
  auto_submitted: { label: 'Auto-submitted', dot: 'bg-amber-500', pill: 'bg-amber-50 text-amber-700 ring-amber-600/20' },
  terminated: { label: 'Terminated', dot: 'bg-red-500', pill: 'bg-red-50 text-red-700 ring-red-600/20' },
}

const SEVERITY_STYLE: Record<string, string> = {
  HIGH: 'border-l-red-500 bg-red-50/70',
  MEDIUM: 'border-l-amber-500 bg-amber-50/60',
  LOW: 'border-l-slate-300 bg-slate-50',
  CRITICAL: 'border-l-red-600 bg-red-100/70',
}

function trustMeta(score: number | null) {
  if (score === null) return { label: '—', bar: 'bg-slate-200', text: 'text-slate-400', ring: 'ring-slate-200' }
  if (score >= 80) return { label: String(score), bar: 'bg-emerald-500', text: 'text-emerald-600', ring: 'ring-emerald-500/30' }
  if (score >= 50) return { label: String(score), bar: 'bg-amber-500', text: 'text-amber-600', ring: 'ring-amber-500/30' }
  return { label: String(score), bar: 'bg-red-500', text: 'text-red-600', ring: 'ring-red-500/30' }
}

function initials(name: string) {
  return name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
}

export default function LiveExamMonitoring() {
  const [exams, setExams] = useState<ExamType[]>([])
  const [examId, setExamId] = useState<string>('')
  const [data, setData] = useState<LiveData | null>(null)
  const [wsLive, setWsLive] = useState(false)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
  const feedRef = useRef<HTMLDivElement>(null)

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
    api.get<LiveData>(`/monitoring/live/${examId}`)
      .then((r) => {
        setData(r.data)
        setLastUpdate(new Date())
      })
      .catch(() => setData(null))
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
    ws.onopen = () => setWsLive(true)
    ws.onclose = () => setWsLive(false)
    ws.onerror = () => setWsLive(false)
    ws.onmessage = () => load()
    return () => ws.close()
  }, [examId, load])

  const activePct = data && data.total_assigned > 0 ? Math.round((data.active_attempts / data.total_assigned) * 100) : 0

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-600/30">
            <Radio className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-slate-900">Live monitoring</h1>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-600/20">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                Live
              </span>
            </div>
            <p className="mt-0.5 text-sm text-slate-500">
              {data?.exam_title ?? 'Select an exam'} · WebSocket feed {wsLive ? 'connected' : 'reconnecting…'}
              {lastUpdate && <span className="text-slate-400"> · updated {lastUpdate.toLocaleTimeString()}</span>}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <select
              value={examId}
              onChange={(e) => setExamId(e.target.value)}
              className="appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-4 pr-10 text-sm font-medium text-slate-700 shadow-sm transition-all focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-500/15"
            >
              {exams.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
              {exams.length === 0 && <option value="">No published exams</option>}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          </div>
          <div
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${
              wsLive ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
            }`}
            title={wsLive ? 'Receiving live push updates' : 'Polling fallback active'}
          >
            {wsLive ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {wsLive ? 'Realtime' : 'Polling'}
          </div>
        </div>
      </div>

      {!data ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-20 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
            <Activity className="h-7 w-7 text-slate-400" />
          </div>
          <p className="mt-4 text-sm font-semibold text-slate-700">No live data</p>
          <p className="mt-1 text-xs text-slate-500">Select a published exam or wait for attempts to start.</p>
        </div>
      ) : (
        <>
          {/* Stat cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                icon: Users, label: 'Assigned', value: data.total_assigned,
                tile: 'from-blue-500/15 to-blue-600/15', iconColor: 'text-blue-600',
              },
              {
                icon: UserCheck, label: 'Active now', value: data.active_attempts,
                tile: 'from-emerald-500/15 to-emerald-600/15', iconColor: 'text-emerald-600',
              },
              {
                icon: ShieldCheck, label: 'Submitted', value: data.submitted,
                tile: 'from-violet-500/15 to-violet-600/15', iconColor: 'text-violet-600',
              },
              {
                icon: AlertTriangle, label: 'Events today', value: data.recent_events.length,
                tile: data.recent_events.length > 0 ? 'from-red-500/15 to-red-600/15' : 'from-slate-400/15 to-slate-500/15',
                iconColor: data.recent_events.length > 0 ? 'text-red-600' : 'text-slate-500',
              },
            ].map((s) => (
              <div key={s.label} className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{s.label}</p>
                    <p className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900">{s.value}</p>
                  </div>
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${s.tile}`}>
                    <s.icon className={`h-5 w-5 ${s.iconColor}`} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Participation bar */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-500">Participation</span>
              <span className="font-semibold text-slate-700">{activePct}% active</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-500 transition-all duration-700"
                style={{ width: `${activePct}%` }}
              />
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {/* Students feed */}
            <div className="space-y-3 lg:col-span-2">
              {data.students.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
                  <Users className="h-8 w-8 text-slate-300" />
                  <p className="mt-3 text-sm font-semibold text-slate-700">No attempts yet</p>
                  <p className="mt-1 text-xs text-slate-500">Students will appear here once they start the exam.</p>
                </div>
              ) : (
                data.students.map((s) => {
                  const st = STATUS_META[s.attempt_status] ?? STATUS_META.terminated
                  const tm = trustMeta(s.trust_score)
                  return (
                    <div
                      key={s.attempt_id}
                      className="group rounded-2xl border border-slate-200 bg-white p-4 transition-all hover:border-primary-200 hover:shadow-md"
                    >
                      <div className="flex items-center gap-4">
                        {/* Avatar */}
                        <div className="relative">
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-violet-600 text-xs font-bold text-white">
                            {initials(s.student_name)}
                          </div>
                          <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full ring-2 ring-white ${st.dot}`} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-semibold text-slate-900">{s.student_name}</p>
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1 ${st.pill}`}>
                              {st.label}
                            </span>
                          </div>
                          <p className="mt-0.5 flex items-center gap-3 text-xs text-slate-500">
                            <span className="flex items-center gap-1">
                              <Camera className={`h-3 w-3 ${s.face_verification_status === 'verified' ? 'text-emerald-500' : 'text-slate-400'}`} />
                              {s.face_verification_status}
                            </span>
                            {s.total_warnings > 0 && (
                              <span className="flex items-center gap-1 text-amber-600">
                                <FileWarning className="h-3 w-3" /> {s.total_warnings} warning{s.total_warnings === 1 ? '' : 's'}
                              </span>
                            )}
                          </p>
                        </div>

                        {/* Trust score */}
                        <div className="text-right">
                          <div className={`text-xl font-bold ${tm.text}`}>{tm.label}</div>
                          <div className="mt-1 h-1.5 w-16 overflow-hidden rounded-full bg-slate-100 ml-auto">
                            <div className={`h-full rounded-full ${tm.bar}`} style={{ width: `${s.trust_score ?? 0}%` }} />
                          </div>
                          <p className="mt-1 text-[10px] uppercase tracking-wide text-slate-400">trust</p>
                        </div>
                      </div>

                      {s.latest_event && (
                        <div className="mt-3 flex items-center gap-2 rounded-lg border-l-2 border-amber-400 bg-amber-50/70 px-3 py-2 text-xs text-amber-800">
                          <Clock className="h-3.5 w-3.5 shrink-0" />
                          <span className="font-medium">{s.latest_event.event_type.replaceAll('_', ' ')}</span>
                          <span className="text-amber-600">({s.latest_event.severity})</span>
                          <span className="ml-auto text-amber-600/80">{new Date(s.latest_event.timestamp).toLocaleTimeString()}</span>
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </div>

            {/* Events feed */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <FileWarning className="h-4 w-4 text-amber-500" /> Event feed
                {data.recent_events.length > 0 && (
                  <span className="ml-auto rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">
                    {data.recent_events.length}
                  </span>
                )}
              </h2>
              <div ref={feedRef} className="mt-3 max-h-[36rem] space-y-2 overflow-y-auto pr-1">
                {data.recent_events.length === 0 ? (
                  <div className="flex flex-col items-center py-10 text-center">
                    <ShieldCheck className="h-8 w-8 text-emerald-300" />
                    <p className="mt-2 text-sm font-medium text-slate-600">All clear</p>
                    <p className="text-xs text-slate-400">No suspicious events today.</p>
                  </div>
                ) : (
                  data.recent_events.map((e) => (
                    <div
                      key={e.id}
                      className={`rounded-lg border border-slate-100 border-l-2 p-2.5 text-xs ${SEVERITY_STYLE[e.severity] ?? SEVERITY_STYLE.LOW}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-slate-800">{e.event_type.replaceAll('_', ' ')}</p>
                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          e.severity === 'HIGH' || e.severity === 'CRITICAL' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                        }`}>
                          {e.severity}
                        </span>
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 text-slate-500">
                        <Clock className="h-3 w-3" /> {new Date(e.timestamp).toLocaleTimeString()}
                        {e.evidence_reference && (
                          <span className="ml-auto inline-flex items-center gap-0.5 rounded bg-slate-800/5 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-500">
                            <Camera className="h-2.5 w-2.5" /> evidence
                          </span>
                        )}
                      </p>
                      {e.evidence_reference && <EvidenceThumb eventId={e.id} />}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
