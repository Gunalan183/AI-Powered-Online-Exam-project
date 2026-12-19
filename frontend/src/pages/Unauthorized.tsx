import { Link } from 'react-router-dom'
import { ShieldX } from 'lucide-react'

export default function Unauthorized() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
      <div className="w-full max-w-md text-center">
        <ShieldX className="mx-auto h-12 w-12 text-red-500" />
        <h1 className="mt-4 text-2xl font-semibold text-slate-900 dark:text-slate-100">Access denied</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Your account does not have permission to view this page.
        </p>
        <Link
          to="/dashboard"
          className="mt-6 inline-block rounded-lg bg-primary-700 px-5 py-2 text-sm font-medium text-white hover:bg-primary-800"
        >
          Go to dashboard
        </Link>
      </div>
    </div>
  )
}
