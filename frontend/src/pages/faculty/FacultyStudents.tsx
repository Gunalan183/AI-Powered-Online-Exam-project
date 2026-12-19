import { useEffect, useState } from 'react'
import api from '../../services/api'
import { Card, EmptyState, PageHeader } from '../../components/ui'
import type { User } from '../../types'

export default function FacultyStudents() {
  const [students, setStudents] = useState<User[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.get<User[]>('/users/directory', { params: { role: 'student' } })
      .then((r) => setStudents(r.data))
      .catch((e) => setError(e.response?.data?.detail ?? e.message))
  }, [])

  return (
    <div>
      <PageHeader title="Students" subtitle={`${students.length} registered student accounts`} />
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <Card className="p-0">
        {students.length === 0 ? (
          <div className="p-6"><EmptyState title="No students" message="Students appear here once they register." /></div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Email</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                  <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">{s.name}</td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-400">{s.email}</td>
                  <td className="px-5 py-3">
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">{s.account_status}</span>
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
