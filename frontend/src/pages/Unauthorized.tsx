import { Link } from 'react-router-dom'
import { ArrowLeft, ShieldX } from 'lucide-react'

export default function Unauthorized() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-white to-primary-50 px-4">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 ring-1 ring-red-100">
          <ShieldX className="h-8 w-8 text-red-500" />
        </div>
        <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900">Access denied</h1>
        <p className="mt-2 text-sm text-slate-500">
          Your account does not have permission to view this page.
        </p>
        <Link
          to="/dashboard"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-600 to-primary-700 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-primary-600/25 transition-all hover:shadow-lg hover:shadow-primary-500/30"
        >
          <ArrowLeft className="h-4 w-4" /> Go to dashboard
        </Link>
      </div>
    </div>
  )
}
