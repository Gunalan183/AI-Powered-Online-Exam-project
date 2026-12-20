import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Award,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  GraduationCap,
  ListChecks,
  Loader2,
  RefreshCcw,
  RotateCcw,
  Search,
  Send,
  Users,
  X,
} from 'lucide-react'
import api from '../../services/api'
import { Button, EmptyState } from '../../components/ui'
import type { User } from '../../types'
import type { Exam as ExamType } from '../../types/exam'

const STATUS_STYLE: Record<string, { cls: string; dot: string; label: string }> = {
  draft: { cls: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400', label: 'Draft' },
  published: { cls: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500', label: 'Published' },
  closed: { cls: 'bg-red-100 text-red-700', dot: 'bg-red-500', label: 'Closed' },
}

type Filter = 'all' | 'live' | 'upcoming' | 'closed'

function toLocalInput(iso: string) {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const labelCls = 'mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500'

export default function ExamSchedule() {
  const navigate = useNavigate()
  const [exams, setExams] = useState<ExamType[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [filter, setFilter] = useState<Filter>('all')

  // Reschedule dialog state
  const [rescheduleFor, setRescheduleFor] = useState<ExamType | null>(null)
  const [rsStart, setRsStart] = useState('')
  const [rsEnd, setRsEnd] = useState('')
  const [rsStudents, setRsStudents] = useState<User[]>([])
  const [rsSelected, setRsSelected] = useState<Set<string>>(new Set())
  const [rsQuery, setRsQuery] = useState('')
  const [rsBusy, setRsBusy] = useState(false)
  const [rsError, setRsError] = useState<string | null>(null)

  const load = useCallback(() => {
    api.get<ExamType[]>('/exams').then((r) => setExams(r.data)).catch((e) => setError(e.response?.data?.detail ?? e.message))
  }, [])

  useEffect(() => { load() }, [load])

  const now = Date.now()
  const isLive = (e: ExamType) => new Date(e.start_time).getTime() <= now && new Date(e.end_time).getTime() > now
  const isUpcoming = (e: ExamType) => new Date(e.start_time).getTime() > now

  const counts = useMemo(
    () => ({
      all: exams.length,
      live: exams.filter(isLive).length,
      upcoming: exams.filter((e) => e.status !== 'closed' && isUpcoming(e)).length,
      closed: exams.filter((e) => e.status === 'closed').length,
    }),
    [exams],
  )

  const filtered = useMemo(() => {
    if (filter === 'live') return exams.filter(isLive)
    if (filter === 'upcoming') return exams.filter((e) => e.status !== 'closed' && isUpcoming(e))
    if (filter === 'closed') return exams.filter((e) => e.status === 'closed')
    return exams
  }, [exams, filter])

  const setStatus = async (exam: ExamType, status: 'published' | 'closed' | 'draft') => {
    setBusy(exam.id)
    try {
      await api.patch(`/exams/${exam.id}`, { status })
      load()
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(detail ?? 'Update failed')
    } finally {
      setBusy(null)
    }
  }

  const openReschedule = (exam: ExamType) => {
    const start = new Date(new Date(exam.end_time).getTime() + 86400000)
    const end = new Date(start.getTime() + exam.duration_minutes * 60000)
    setRsStart(toLocalInput(start.toISOString()))
    setRsEnd(toLocalInput(end.toISOString()))
    setRsSelected(new Set(exam.assigned_student_ids))
    setRsQuery('')
    setRsError(null)
    setRescheduleFor(exam)
    api.get<User[]>('/users/directory', { params: { role: 'student' } })
      .then((r) => setRsStudents(r.data))
      .catch(() => setRsStudents([]))
  }

  const rsFiltered = useMemo(() => {
    const q = rsQuery.trim().toLowerCase()
    if (!q) return rsStudents
    return rsStudents.filter((s) => s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q))
  }, [rsStudents, rsQuery])

  const rsToggle = (id: string) => {
    setRsSelected((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const submitReschedule = async () => {
    if (!rescheduleFor) return
    setRsBusy(true)
    setRsError(null)
    try {
      await api.post(`/exams/${rescheduleFor.id}/reschedule`, {
        start_time: new Date(rsStart).toISOString(),
        end_time: new Date(rsEnd).toISOString(),
        student_ids: [...rsSelected],
      })
      setRescheduleFor(null)
      load()
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setRsError(detail ?? 'Reschedule failed')
    } finally {
      setRsBusy(false)
    }
  }

  const filters: { key: Filter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'live', label: 'Live now' },
    { key: 'upcoming', label: 'Upcoming' },
    { key: 'closed', label: 'Closed' },
  ]

  return (
    <div className="mx-auto max-w-5xl">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-600/30">
            <CalendarClock className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Examination schedule</h1>
            <p className="text-sm text-slate-500">Publish, close, and monitor exam windows</p>
          </div>
        </div>
        <Button variant="secondary" onClick={() => navigate('/faculty/exams/new')}>
          <CalendarDays className="h-4 w-4" /> New exam
        </Button>
      </div>

      {/* Stats */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Total exams', value: counts.all, cls: 'text-primary-600', Icon: FileText, tile: 'bg-primary-50 text-primary-600' },
          { label: 'Live now', value: counts.live, cls: 'text-emerald-600', Icon: CheckCircle2, tile: 'bg-emerald-50 text-emerald-600' },
          { label: 'Upcoming', value: counts.upcoming, cls: 'text-amber-600', Icon: Clock, tile: 'bg-amber-50 text-amber-600' },
          { label: 'Closed', value: counts.closed, cls: 'text-red-600', Icon: CalendarClock, tile: 'bg-red-50 text-red-600' },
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

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>
      )}

      {/* Filters */}
      <div className="mb-4 flex gap-2">
        {filters.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-all ${
              filter === f.key
                ? 'bg-primary-600 text-white shadow-md shadow-primary-600/25'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-slate-300'
            }`}
          >
            {f.label}
            <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-xs ${filter === f.key ? 'bg-white/20' : 'bg-slate-100 text-slate-500'}`}>
              {counts[f.key]}
            </span>
          </button>
        ))}
      </div>

      {/* Exam cards */}
      {filtered.length === 0 ? (
        <EmptyState
          title={filter === 'all' ? 'No exams scheduled' : `No ${filter} exams`}
          message={filter === 'all' ? 'Create an examination first.' : 'Try a different filter.'}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((e) => {
            const st = STATUS_STYLE[e.status] ?? STATUS_STYLE.draft
            const live = isLive(e)
            const start = new Date(e.start_time)
            const end = new Date(e.end_time)
            return (
              <div
                key={e.id}
                className={`group relative overflow-hidden rounded-2xl border bg-white p-5 shadow-sm transition-all hover:shadow-md ${
                  live ? 'border-emerald-300 ring-1 ring-emerald-200' : 'border-slate-200'
                }`}
              >
                {live && <div className="absolute inset-y-0 left-0 w-1.5 bg-emerald-500" />}
                <div className="flex flex-wrap items-center gap-4 pl-2">
                  {/* Date block */}
                  <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-violet-600 text-white shadow-md">
                    <span className="text-lg font-bold leading-none">{start.getDate()}</span>
                    <span className="mt-0.5 text-[10px] font-semibold uppercase">{start.toLocaleString('en', { month: 'short' })}</span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-slate-900">{e.title}</h3>
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.cls}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${st.dot} ${e.status === 'published' && live ? 'animate-pulse' : ''}`} />
                        {st.label}
                      </span>
                      {live && (
                        <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                          Live
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="h-3.5 w-3.5" />
                        {start.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        {' → '}
                        {end.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {e.duration_minutes} min</span>
                      <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {e.assigned_student_ids.length} students</span>
                      <span className="inline-flex items-center gap-1"><Award className="h-3.5 w-3.5" /> {e.total_marks} marks</span>
                      <span className="inline-flex items-center gap-1"><ListChecks className="h-3.5 w-3.5" /> {e.question_ids.length} questions</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {e.status !== 'published' && e.status !== 'closed' && (
                      <Button variant="primary" disabled={busy === e.id} onClick={() => setStatus(e, 'published')}>
                        {busy === e.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Publish
                      </Button>
                    )}
                    {e.status === 'published' && (
                      <Button variant="danger" disabled={busy === e.id} onClick={() => setStatus(e, 'closed')}>
                        {busy === e.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Close
                      </Button>
                    )}
                    {e.status === 'closed' && (
                      <>
                        <Button variant="primary" disabled={busy === e.id} onClick={() => openReschedule(e)}>
                          {busy === e.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCcw className="h-4 w-4" />} Reschedule
                        </Button>
                        <Button variant="ghost" disabled={busy === e.id} onClick={() => setStatus(e, 'draft')}>
                          {busy === e.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />} Reopen as draft
                        </Button>
                      </>
                    )}
                    <button
                      onClick={() => navigate(`/faculty/exams/${e.id}/questions`)}
                      className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-primary-600"
                      title="Manage questions"
                    >
                      <GraduationCap className="h-4 w-4" />
                    </button>
                    <ChevronRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-primary-500" />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Reschedule dialog */}
      {rescheduleFor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" onClick={() => !rsBusy && setRescheduleFor(null)}>
          <div
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Reschedule exam</h2>
                <p className="text-sm text-slate-500">
                  Creates a new draft exam from <span className="font-semibold text-slate-700">{rescheduleFor.title}</span> — same questions, new schedule, selected students only.
                </p>
              </div>
              <button onClick={() => setRescheduleFor(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-4 overflow-y-auto p-6 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Opens at</label>
                <input required type="datetime-local" value={rsStart} onChange={(e) => setRsStart(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-500/15" />
              </div>
              <div>
                <label className={labelCls}>Closes at</label>
                <input required type="datetime-local" value={rsEnd} onChange={(e) => setRsEnd(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-500/15" />
              </div>
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between">
                  <label className={labelCls + ' mb-0'}>
                    <span className="flex items-center gap-1"><Users className="h-3 w-3" /> Select students ({rsSelected.size})</span>
                  </label>
                </div>
                <div className="relative mt-2">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={rsQuery}
                    onChange={(e) => setRsQuery(e.target.value)}
                    placeholder="Search students…"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm shadow-sm focus:border-primary-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-primary-500/15"
                  />
                </div>
                <div className="mt-2 max-h-56 space-y-1 overflow-y-auto rounded-xl border border-slate-200 p-2">
                  {rsFiltered.length === 0 && (
                    <p className="px-2 py-4 text-center text-sm text-slate-500">No students found.</p>
                  )}
                  {rsFiltered.map((s) => {
                    const checked = rsSelected.has(s.id)
                    return (
                      <label
                        key={s.id}
                        className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 transition-colors ${checked ? 'bg-primary-50' : 'hover:bg-slate-50'}`}
                      >
                        <input type="checkbox" checked={checked} onChange={() => rsToggle(s.id)} className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500" />
                        <span className="min-w-0 flex-1">
                          <span className={`block truncate text-sm font-medium ${checked ? 'text-primary-800' : 'text-slate-700'}`}>{s.name}</span>
                          <span className="block truncate text-xs text-slate-400">{s.email}</span>
                        </span>
                      </label>
                    )
                  })}
                </div>
              </div>
            </div>

            {rsError && (
              <div className="mx-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{rsError}</div>
            )}

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
              <Button variant="secondary" onClick={() => setRescheduleFor(null)} disabled={rsBusy}>Cancel</Button>
              <Button
                variant="primary"
                disabled={rsBusy || rsSelected.size === 0 || !rsStart || !rsEnd}
                onClick={submitReschedule}
              >
                {rsBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCcw className="h-4 w-4" />}
                {rsBusy ? 'Creating…' : 'Create rescheduled exam'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
