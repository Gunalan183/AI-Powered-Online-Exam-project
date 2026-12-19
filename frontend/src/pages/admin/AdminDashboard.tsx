import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpenCheck, GraduationCap, Users } from 'lucide-react'
import api from '../../services/api'
import { Card, PageHeader } from '../../components/ui'
import type { User } from '../../types'

export default function AdminDashboard() {
  const [users, setUsers] = useState<User[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api
      .get<User[]>('/users', { params: { limit: 200 } })
      .then((res) => setUsers(res.data))
      .catch((err) => setError(err.response?.data?.detail ?? err.message))
  }, [])

  const students = users.filter((u) => u.role === 'student').length
  const faculty = users.filter((u) => u.role === 'faculty').length
  const admins = users.filter((u) => u.role === 'admin').length

  const stats = [
    { label: 'Total users', value: users.length, icon: Users },
    { label: 'Students', value: students, icon: GraduationCap },
    { label: 'Faculty', value: faculty, icon: BookOpenCheck },
    { label: 'Admins', value: admins, icon: Users },
  ]

  return (
    <div>
      <PageHeader title="Admin dashboard" subtitle="System overview and quick actions" />
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500 dark:text-slate-400">{s.label}</p>
              <s.icon className="h-5 w-5 text-primary-600" />
            </div>
            <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">{s.value}</p>
          </Card>
        ))}
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Card>
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">User management</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Create accounts and activate or deactivate users.
          </p>
          <div className="mt-4 flex gap-3">
            <Link to="/admin/students" className="inline-flex items-center gap-1 text-sm font-medium text-primary-700 hover:underline dark:text-primary-400">
              Manage students <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/admin/faculty" className="inline-flex items-center gap-1 text-sm font-medium text-primary-700 hover:underline dark:text-primary-400">
              Manage faculty <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Card>
        <Card>
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">Coming in later phases</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Examination statistics, AI detection analytics, and system logs will populate here once
            Phases 3–9 are implemented.
          </p>
        </Card>
      </div>
    </div>
  )
}
