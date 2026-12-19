import { useEffect, useMemo, useState } from 'react'
import {
  BadgeCheck,
  CircleAlert,
  GraduationCap,
  Mail,
  Search,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import api from '../../services/api'
import { EmptyState } from '../../components/ui'
import type { User } from '../../types'

const AVATAR_COLORS = [
  'from-primary-500 to-blue-600',
  'from-violet-500 to-purple-600',
  'from-emerald-500 to-teal-600',
  'from-amber-500 to-orange-600',
  'from-cyan-500 to-sky-600',
  'from-rose-500 to-pink-600',
]

export default function FacultyStudents() {
  const [students, setStudents] = useState<User[]>([])
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  useEffect(() => {
    api.get<User[]>('/users/directory', { params: { role: 'student' } })
      .then((r) => setStudents(r.data))
      .catch((e) => setError(e.response?.data?.detail ?? e.message))
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return students
    return students.filter((s) => s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q))
  }, [students, query])

  const activeCount = students.filter((s) => s.account_status === 'active').length

  return (
    <div className="mx-auto max-w-6xl">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-sky-600 text-white shadow-lg shadow-cyan-600/30">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Students</h1>
            <p className="text-sm text-slate-500">
              {students.length} registered · {activeCount} active
            </p>
          </div>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or email…"
            className="w-72 rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm shadow-sm transition-all focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-500/15"
          />
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          title={students.length === 0 ? 'No students' : 'No matches'}
          message={students.length === 0 ? 'Students appear here once they register.' : 'Try a different search term.'}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((s, i) => {
            const initials = s.name
              .split(' ')
              .map((w) => w[0])
              .slice(0, 2)
              .join('')
              .toUpperCase()
            const color = AVATAR_COLORS[i % AVATAR_COLORS.length]
            const active = s.account_status === 'active'
            return (
              <div
                key={s.id}
                className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg"
              >
                <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${color}`} />
                <div className="flex items-start gap-4">
                  <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${color} text-sm font-bold text-white shadow-md`}>
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate font-semibold text-slate-900">{s.name}</h3>
                      {active ? (
                        <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-500" aria-label="Active" />
                      ) : (
                        <CircleAlert className="h-4 w-4 shrink-0 text-amber-500" aria-label="Inactive" />
                      )}
                    </div>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500">
                      <Mail className="h-3 w-3 shrink-0" /> {s.email}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${
                      active ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {s.account_status}
                  </span>
                </div>
                <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-400">
                  <UserRound className="h-3.5 w-3.5" />
                  <span className="font-mono">{s.id.slice(-8)}</span>
                  <ShieldCheck className="ml-auto h-3.5 w-3.5 text-emerald-400" />
                  <span>Verified account</span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
