import { useAuth } from '../../context/AuthContext'
import { Card, PageHeader } from '../../components/ui'

export default function StudentProfile() {
  const { user } = useAuth()
  return (
    <div>
      <PageHeader title="Profile" subtitle="Your account information" />
      <Card className="max-w-xl">
        <dl className="space-y-4 text-sm">
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Name</dt>
            <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">{user?.name}</dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Email</dt>
            <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">{user?.email}</dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Role</dt>
            <dd className="mt-1 font-medium capitalize text-slate-900 dark:text-slate-100">{user?.role}</dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Account status</dt>
            <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">{user?.account_status}</dd>
          </div>
        </dl>
      </Card>
    </div>
  )
}
