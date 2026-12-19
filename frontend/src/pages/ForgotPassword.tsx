import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { GraduationCap } from 'lucide-react'
import api from '../services/api'
import { Button, Input } from '../components/ui'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await api.post('/auth/forgot-password', { email })
    } finally {
      setSent(true)
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <GraduationCap className="mx-auto h-10 w-10 text-primary-700 dark:text-primary-400" />
          <h1 className="mt-3 text-2xl font-semibold text-slate-900 dark:text-slate-100">Reset password</h1>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          {sent ? (
            <p className="text-sm text-slate-600 dark:text-slate-400">
              If an account exists for that email, a password reset link has been sent.
            </p>
          ) : (
            <form onSubmit={onSubmit}>
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Email</label>
              <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mb-6" />
              <Button type="submit" disabled={submitting} className="w-full">
                {submitting ? 'Sending…' : 'Send reset link'}
              </Button>
            </form>
          )}
          <p className="mt-4 text-center text-sm">
            <Link to="/login" className="text-primary-700 hover:underline dark:text-primary-400">
              Back to sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
