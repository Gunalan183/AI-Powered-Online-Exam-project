import { useAuth } from '../../context/AuthContext'
import { Card, PageHeader } from '../../components/ui'

export default function FacultyDashboard() {
  const { user } = useAuth()
  return (
    <div>
      <PageHeader title="Faculty dashboard" subtitle={`Welcome back, ${user?.name}`} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-sm text-slate-500 dark:text-slate-400">Your exams</p>
          <p className="mt-2 text-3xl font-semibold text-slate-400">—</p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500 dark:text-slate-400">Students monitored</p>
          <p className="mt-2 text-3xl font-semibold text-slate-400">—</p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500 dark:text-slate-400">Open alerts</p>
          <p className="mt-2 text-3xl font-semibold text-slate-400">—</p>
        </Card>
      </div>
      <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
        Use the sidebar to create exams, manage questions, monitor live sessions, and review results.
      </p>
    </div>
  )
}
