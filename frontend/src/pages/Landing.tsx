import { Link } from 'react-router-dom'
import { ArrowRight, Camera, GraduationCap, ShieldCheck, Users } from 'lucide-react'

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'AI Proctoring',
    text: 'Face recognition, phone detection, and gaze tracking powered by real deep-learning models.',
  },
  {
    icon: Users,
    title: 'Role-Based Access',
    text: 'Dedicated dashboards for administrators, faculty, and students with strict RBAC.',
  },
  {
    icon: Camera,
    title: 'Live Monitoring',
    text: 'Real-time webcam monitoring with trust scores and suspicious-activity timelines.',
  },
]

export default function Landing() {
  return (
    <div className="min-h-screen bg-white dark:bg-slate-950">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <div className="flex items-center gap-2">
          <GraduationCap className="h-6 w-6 text-primary-700 dark:text-primary-400" />
          <span className="text-lg font-semibold text-slate-900 dark:text-slate-100">ExamAI</span>
        </div>
        <nav className="flex items-center gap-3">
          <Link to="/login" className="text-sm font-medium text-slate-600 hover:text-primary-700 dark:text-slate-300">
            Sign in
          </Link>
          <Link
            to="/register"
            className="rounded-lg bg-primary-700 px-4 py-2 text-sm font-medium text-white hover:bg-primary-800"
          >
            Get started
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-6">
        <section className="py-20 text-center">
          <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-5xl">
            AI-powered online examinations with intelligent cheating detection
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600 dark:text-slate-400">
            Verify student identity with deep-learning face recognition, monitor exams in real time,
            and quantify integrity with transparent trust scores.
          </p>
          <div className="mt-8 flex items-center justify-center gap-4">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-lg bg-primary-700 px-6 py-3 text-sm font-medium text-white hover:bg-primary-800"
            >
              Register as student <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="rounded-lg border border-slate-300 px-6 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Faculty / Admin login
            </Link>
          </div>
        </section>

        <section className="grid gap-6 pb-20 sm:grid-cols-3">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-slate-200 p-6 dark:border-slate-800"
            >
              <f.icon className="h-8 w-8 text-primary-700 dark:text-primary-400" />
              <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-slate-100">{f.title}</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{f.text}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  )
}
