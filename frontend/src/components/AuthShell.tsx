import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, GraduationCap, ShieldCheck, Video, Zap } from 'lucide-react'

const HIGHLIGHTS = [
  { icon: Video, text: 'AI proctoring with face, gaze & object detection' },
  { icon: ShieldCheck, text: 'Transparent trust scores faculty can act on' },
  { icon: Zap, text: 'Real-time monitoring powered by WebSockets' },
]

export default function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: ReactNode
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-4 py-10 text-slate-900">
      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/4 h-[450px] w-[650px] rounded-full bg-primary-200/60 blur-[120px]" />
        <div className="absolute bottom-0 right-0 h-[350px] w-[450px] rounded-full bg-violet-200/60 blur-[100px]" />
        <div
          className="absolute inset-0 opacity-50"
          style={{
            backgroundImage:
              'linear-gradient(rgba(100,116,139,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(100,116,139,0.08) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
            maskImage: 'radial-gradient(ellipse 70% 60% at 50% 40%, black 30%, transparent 100%)',
          }}
        />
      </div>

      <div className="relative w-full max-w-5xl">
        <Link
          to="/"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" /> Back to home
        </Link>

        <div className="grid overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl shadow-slate-900/10 lg:grid-cols-[1.1fr_1fr]">
          {/* Specular edge */}
          <div className="pointer-events-none absolute inset-x-16 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent" />

          {/* Branding panel */}
          <div className="relative hidden flex-col justify-between bg-gradient-to-br from-primary-700 via-primary-800 to-violet-800 p-10 text-white lg:flex">
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
            <div className="relative">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/30 backdrop-blur">
                  <GraduationCap className="h-5 w-5 text-white" />
                </div>
                <span className="text-lg font-bold tracking-tight">
                  Exam<span className="text-primary-200">AI</span>
                </span>
              </div>

              <h2 className="mt-10 text-3xl font-extrabold leading-tight tracking-tight">
                Examinations that{' '}
                <span className="bg-gradient-to-r from-primary-200 to-cyan-200 bg-clip-text text-transparent">
                  verify themselves
                </span>
              </h2>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-primary-100">
                The platform where every exam is proctored by deep-learning AI — face identity,
                object detection, gaze tracking — with transparent trust scoring.
              </p>
            </div>

            <ul className="relative mt-10 space-y-3.5">
              {HIGHLIGHTS.map((h) => (
                <li key={h.text} className="flex items-center gap-3 text-sm text-primary-50">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/20">
                    <h.icon className="h-3.5 w-3.5 text-primary-200" />
                  </span>
                  {h.text}
                </li>
              ))}
            </ul>

            <div className="relative mt-10 flex items-center gap-2 text-xs text-primary-200">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
              Encrypted biometric storage · Audit logging · RBAC
            </div>
          </div>

          {/* Form panel */}
          <div className="relative overflow-hidden p-8 sm:p-10">
            {/* Decorative background layer */}
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-gradient-to-br from-primary-200/70 to-blue-100/50 blur-3xl" />
              <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-gradient-to-br from-violet-200/70 to-fuchsia-100/50 blur-3xl" />
              <div className="absolute right-10 top-1/3 h-40 w-40 rounded-full bg-gradient-to-br from-cyan-200/60 to-sky-100/40 blur-2xl" />
              <div
                className="absolute inset-0 opacity-50"
                style={{
                  backgroundImage:
                    'radial-gradient(rgba(100,116,139,0.14) 1px, transparent 1px)',
                  backgroundSize: '22px 22px',
                  maskImage: 'radial-gradient(ellipse 90% 80% at 50% 40%, black 20%, transparent 90%)',
                }}
              />
            </div>
            <div className="relative">
            <div className="mb-8 lg:hidden">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 via-violet-500 to-cyan-500 ring-1 ring-white shadow-md">
                  <GraduationCap className="h-4.5 w-4.5 text-white" />
                </div>
                <span className="text-lg font-bold text-slate-900">Exam<span className="text-primary-600">AI</span></span>
              </div>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
            <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>

            <div className="mt-7">{children}</div>
            </div>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          Protected by JWT authentication, role-based access control, and rate limiting.
        </p>
      </div>
    </div>
  )
}
