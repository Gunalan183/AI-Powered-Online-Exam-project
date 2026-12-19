import { useEffect, useMemo, useState } from 'react'
import {
  Award,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  GraduationCap,
  ListChecks,
  Search,
  Users,
} from 'lucide-react'
import api from '../../services/api'
import { EmptyState } from '../../components/ui'
import type { Exam as ExamType } from '../../types/exam'
import type { User } from '../../types'

const STATUS_STYLE: Record<string, { label: string; cls: string; dot: string }> = {
  draft: { label: 'Draft', cls: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' },
  published: { label: 'Published', cls: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
  closed: { label: 'Closed', cls: 'bg-red-100 text-red-700', dot: 'bg-red-500' },
}

const AVATAR_COLORS = [
  'from-primary-500 to-blue-600',
  'from-violet-500 to-purple-600',
  'from-emerald-500 to-teal-600',
  'from-amber-500 to-orange-600',
  'from-cyan-500 to-sky-600',
  'from-rose-500 to-pink-600',
]

type Filter = 'all' | 'published' | 'draft' | 'closed'

export default function ExamManagement() {
  const [exams, setExams] = useState<ExamType[]>([])
  const [faculty, setFaculty] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  useEffect(() => {
    api.get<ExamType[]>('/exams')
      .then((r) => setExams(r.data))
      .catch((e) => setError(e.response?.data?.detail ?? e.message))
    api.get<User[]>('/users', { params: { role: 'faculty', limit: 200 } })
      .then((r) => setFaculty(Object.fromEntries(r.data.map((u) => [u.id, u.name]))))
      .catch(() => {})
  }, [])

  const counts = useMemo(
    () => ({
      all: exams.length,
      published: exams.filter((e) => e.status === 'published').length,
      draft: exams.filter((e) => e.status === 'draft').length,
      closed: exams.filter((e) => e.status === 'closed').length,
    }),
    [exams],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return exams.filter((e) => {
      if (filter !== 'all' && e.status !== filter) return false
      if (q && !e.title.toLowerCase().includes(q)) return false
      return true
    })
  }, [exams, query, filter])

  const filters: { key: Filter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'published', label: 'Published' },
    { key: 'draft', label: 'Draft' },
    { key: 'closed', label: 'Closed' },
  ]

  return (
    <div className="mx-auto max-w-7xl">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-600/30">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Examination management</h1>
            <p className="text-sm text-slate-500">All examinations across the platform</p>
          </div>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search exams…"
            className="w-64 rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm shadow-sm transition-all focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-500/15"
          />
        </div>
      </div>

      {/* Stats */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Total exams', value: counts.all, cls: 'text-primary-600', tile: 'bg-primary-50 text-primary-600', Icon: FileText },
          { label: 'Published', value: counts.published, cls: 'text-emerald-600', tile: 'bg-emerald-50 text-emerald-600', Icon: CheckCircle2 },
          { label: 'Draft', value: counts.draft, cls: 'text-amber-600', tile: 'bg-amber-50 text-amber-600', Icon: Clock },
          { label: 'Closed', value: counts.closed, cls: 'text-red-600', tile: 'bg-red-50 text-red-600', Icon: CalendarClock },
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
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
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

      {/* Table */}
      {filtered.length === 0 ? (
        <EmptyState
          title={exams.length === 0 ? 'No examinations' : 'No matches'}
          message={exams.length === 0 ? 'Exams created by faculty will appear here.' : 'Try a different search or filter.'}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Examination</th>
                  <th className="px-5 py-3.5">Faculty</th>
                  <th className="px-5 py-3.5">Window</th>
                  <th className="px-5 py-3.5 text-center">Duration</th>
                  <th className="px-5 py-3.5 text-center">Students</th>
                  <th className="px-5 py-3.5 text-center">Questions</th>
                  <th className="px-5 py-3.5 text-center">Marks</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((e, i) => {
                  const st = STATUS_STYLE[e.status] ?? STATUS_STYLE.draft
                  const color = AVATAR_COLORS[i % AVATAR_COLORS.length]
                  const start = new Date(e.start_time)
                  const end = new Date(e.end_time)
                  return (
                    <tr
                      key={e.id}
                      className="group border-b border-slate-100 transition-colors last:border-0 hover:bg-primary-50/40"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${color} text-[11px] font-bold text-white shadow-sm`}>
                            {e.title.slice(0, 2).toUpperCase()}
                          </span>
                          <div>
                            <p className="font-semibold text-slate-900">{e.title}</p>
                            <p className="text-[11px] font-mono text-slate-400">…{e.id.slice(-6)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-1.5 text-slate-600">
                          <BookOpenCheck className="h-3.5 w-3.5 text-slate-400" />
                          {faculty[e.faculty_id] ?? `…${e.faculty_id.slice(-6)}`}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-1.5 text-slate-600">
                          <CalendarClock className="h-3.5 w-3.5 text-slate-400" />
                          {start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} →{' '}
                          {end.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <span className="inline-flex items-center gap-1 text-slate-600">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {e.duration_minutes}m
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                          <Users className="h-3.5 w-3.5 text-slate-400" />
                          {e.assigned_student_ids.length}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <span className="inline-flex items-center gap-1 text-slate-600">
                          <ListChecks className="h-3.5 w-3.5 text-slate-400" />
                          {e.question_ids.length}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <Award className="h-3.5 w-3.5" />
                          {e.total_marks}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${st.cls}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                          {st.label}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-xs text-slate-500">
            <span>
              Showing <strong className="text-slate-700">{filtered.length}</strong> of {exams.length} examinations
            </span>
            <ChevronRight className="h-4 w-4 text-slate-300" />
          </div>
        </div>
      )}
    </div>
  )
}
