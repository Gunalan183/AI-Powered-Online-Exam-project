import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  BadgeCheck,
  BookOpenCheck,
  CircleAlert,
  GraduationCap,
  Loader2,
  Mail,
  Plus,
  Search,
  UserPlus,
  UserRound,
  X,
} from 'lucide-react'
import api from '../../services/api'
import { Button, EmptyState, Input } from '../../components/ui'
import type { Role, User } from '../../types'

interface Props {
  role: Extract<Role, 'student' | 'faculty'>
  title: string
}

const ROLE_THEME = {
  student: {
    icon: GraduationCap,
    gradient: 'from-cyan-500 to-blue-600',
    shadow: 'shadow-cyan-600/30',
    tile: 'bg-cyan-50 text-cyan-600',
  },
  faculty: {
    icon: BookOpenCheck,
    gradient: 'from-violet-500 to-purple-600',
    shadow: 'shadow-violet-600/30',
    tile: 'bg-violet-50 text-violet-600',
  },
} as const

const AVATAR_COLORS = [
  'from-primary-500 to-blue-600',
  'from-violet-500 to-purple-600',
  'from-emerald-500 to-teal-600',
  'from-amber-500 to-orange-600',
  'from-cyan-500 to-sky-600',
  'from-rose-500 to-pink-600',
]

const labelCls = 'mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500'

export default function UserManagement({ role, title }: Props) {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [query, setQuery] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [formError, setFormError] = useState<string | null>(null)

  const theme = ROLE_THEME[role]

  const load = useCallback(() => {
    setLoading(true)
    api
      .get<User[]>('/users', { params: { role, limit: 200 } })
      .then((res) => setUsers(res.data))
      .catch((err) => setError(err.response?.data?.detail ?? err.message))
      .finally(() => setLoading(false))
  }, [role])

  useEffect(load, [load])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return users
    return users.filter((u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
  }, [users, query])

  const activeCount = users.filter((u) => u.account_status === 'active').length

  const toggleStatus = async (user: User) => {
    setBusyId(user.id)
    try {
      const next = user.account_status === 'active' ? 'inactive' : 'active'
      await api.patch(`/users/${user.id}`, { account_status: next })
      load()
    } finally {
      setBusyId(null)
    }
  }

  const onCreate = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    try {
      await api.post('/users', { ...form, role })
      setForm({ name: '', email: '', password: '' })
      setShowForm(false)
      load()
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setFormError(detail ?? 'Failed to create user')
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${theme.gradient} ${theme.shadow} text-white shadow-lg`}>
            <theme.icon className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">{title}</h1>
            <p className="text-sm text-slate-500">
              {users.length} {role} account{users.length === 1 ? '' : 's'} · {activeCount} active
            </p>
          </div>
        </div>
        <Button onClick={() => setShowForm((s) => !s)}>
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showForm ? 'Close' : `Add ${role}`}
        </Button>
      </div>

      {/* Create form */}
      {showForm && (
        <div className="mb-6 overflow-hidden rounded-2xl border border-violet-200 bg-gradient-to-b from-violet-50/70 to-white shadow-sm">
          <div className="flex items-center gap-2 border-b border-violet-100 px-5 py-3">
            <UserPlus className="h-4 w-4 text-violet-600" />
            <h2 className="text-sm font-semibold text-slate-900">New {role} account</h2>
          </div>
          <form onSubmit={onCreate} className="grid gap-4 p-5 sm:grid-cols-3">
            <div>
              <label className={labelCls}>Full name</label>
              <Input required minLength={2} placeholder="e.g. Jane Doe" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Email</label>
              <Input required type="email" placeholder="name@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Password</label>
              <Input required type="password" minLength={8} placeholder="Min. 8 characters" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            {formError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700 sm:col-span-3">
                {formError}
              </div>
            )}
            <div className="sm:col-span-3">
              <Button type="submit">Create {role} account</Button>
            </div>
          </form>
        </div>
      )}

      {/* Search + stats */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${role}s…`}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm shadow-sm transition-all focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-500/15"
          />
        </div>
        <div className="flex gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-700">
            <BadgeCheck className="h-3.5 w-3.5" /> {activeCount} active
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1.5 text-xs font-bold text-red-700">
            <CircleAlert className="h-3.5 w-3.5" /> {users.length - activeCount} inactive
          </span>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>
      )}

      {/* Users table */}
      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16">
          <Loader2 className="h-6 w-6 animate-spin text-primary-600" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title={users.length === 0 ? `No ${role} accounts yet` : 'No matches'}
          message={users.length === 0 ? 'Create one using the button above.' : 'Try a different search term.'}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-5 py-3.5">Email</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">ID</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u, i) => {
                  const initials = u.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
                  const color = AVATAR_COLORS[i % AVATAR_COLORS.length]
                  const active = u.account_status === 'active'
                  return (
                    <tr
                      key={u.id}
                      className={`group border-b border-slate-100 transition-colors last:border-0 hover:bg-primary-50/40 ${
                        !active ? 'bg-red-50/30' : ''
                      }`}
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-bold text-white shadow-sm ${
                              active ? color : 'from-slate-400 to-slate-500 opacity-60'
                            }`}
                          >
                            {initials}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <p className="font-semibold text-slate-900">{u.name}</p>
                            {active ? (
                              <BadgeCheck className="h-4 w-4 text-emerald-500" />
                            ) : (
                              <CircleAlert className="h-4 w-4 text-red-400" />
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="flex items-center gap-1.5 text-slate-600">
                          <Mail className="h-3.5 w-3.5 text-slate-400" />
                          {u.email}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
                            active ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="flex items-center gap-1 font-mono text-xs text-slate-400">
                          <UserRound className="h-3 w-3" /> …{u.id.slice(-8)}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Button
                          variant={active ? 'secondary' : 'primary'}
                          disabled={busyId === u.id}
                          onClick={() => toggleStatus(u)}
                          className="!px-3 !py-1.5 !text-xs"
                        >
                          {busyId === u.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          {active ? 'Deactivate' : 'Activate'}
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-xs text-slate-500">
            <span>
              Showing <strong className="text-slate-700">{filtered.length}</strong> of {users.length} {role}s
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
