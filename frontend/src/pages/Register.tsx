import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { GraduationCap } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { Button, Input } from '../components/ui'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    setSubmitting(true)
    try {
      await register(name, email, password)
      navigate('/student/dashboard', { replace: true })
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(detail ?? 'Registration failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10 dark:bg-slate-950">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <GraduationCap className="mx-auto h-10 w-10 text-primary-700 dark:text-primary-400" />
          <h1 className="mt-3 text-2xl font-semibold text-slate-900 dark:text-slate-100">Create student account</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Faculty and admin accounts are created by administrators
          </p>
        </div>

        <form onSubmit={onSubmit} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          {error && (
            <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
              {error}
            </div>
          )}
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Full name</label>
          <Input required minLength={2} value={name} onChange={(e) => setName(e.target.value)} className="mb-4" />
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Email</label>
          <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mb-4" />
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Password</label>
          <Input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="mb-4" />
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Confirm password</label>
          <Input type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} className="mb-6" />
          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? 'Creating account…' : 'Register'}
          </Button>
          <p className="mt-4 text-center text-sm text-slate-500 dark:text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="text-primary-700 hover:underline dark:text-primary-400">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  )
}
