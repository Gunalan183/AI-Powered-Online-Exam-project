import { useCallback, useEffect, useState, type FormEvent } from 'react'
import api from '../../services/api'
import { Button, Card, EmptyState, Input, PageHeader } from '../../components/ui'
import type { Role, User } from '../../types'

interface Props {
  role: Extract<Role, 'student' | 'faculty'>
  title: string
}

export default function UserManagement({ role, title }: Props) {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [formError, setFormError] = useState<string | null>(null)

  const load = useCallback(() => {
    setLoading(true)
    api
      .get<User[]>('/users', { params: { role, limit: 200 } })
      .then((res) => setUsers(res.data))
      .catch((err) => setError(err.response?.data?.detail ?? err.message))
      .finally(() => setLoading(false))
  }, [role])

  useEffect(load, [load])

  const toggleStatus = async (user: User) => {
    const next = user.account_status === 'active' ? 'inactive' : 'active'
    await api.patch(`/users/${user.id}`, { account_status: next })
    load()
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
    <div>
      <PageHeader
        title={title}
        subtitle={`${users.length} ${role} account${users.length === 1 ? '' : 's'}`}
        action={
          <Button onClick={() => setShowForm((s) => !s)}>{showForm ? 'Cancel' : `Add ${role}`}</Button>
        }
      />

      {showForm && (
        <Card className="mb-6">
          <form onSubmit={onCreate} className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Name</label>
              <Input required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Email</label>
              <Input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Password</label>
              <Input required type="password" minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            {formError && <p className="text-sm text-red-600 sm:col-span-3">{formError}</p>}
            <div className="sm:col-span-3">
              <Button type="submit">Create {role} account</Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="p-0">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading…</p>
        ) : error ? (
          <p className="p-6 text-sm text-red-600">{error}</p>
        ) : users.length === 0 ? (
          <div className="p-6">
            <EmptyState title={`No ${role} accounts yet`} message="Create one using the button above." />
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Email</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                  <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">{u.name}</td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-400">{u.email}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        u.account_status === 'active'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300'
                      }`}
                    >
                      {u.account_status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Button variant="secondary" onClick={() => toggleStatus(u)}>
                      {u.account_status === 'active' ? 'Deactivate' : 'Activate'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  )
}
