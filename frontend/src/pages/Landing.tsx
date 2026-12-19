import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Eye,
  FileCheck2,
  GraduationCap,
  LayoutDashboard,
  Lock,
  MonitorSmartphone,
  Radio,
  ShieldCheck,
  Sparkles,
  Timer,
  UserCheck,
  Video,
  Zap,
} from 'lucide-react'

const FEATURES = [
  {
    icon: Eye,
    title: 'Face Identity Verification',
    text: 'ArcFace embeddings confirm the registered student is the one taking the exam — continuously re-verified on every camera frame.',
    accent: 'from-blue-500/10 to-blue-500/5 text-blue-600',
    bar: 'from-blue-500 to-blue-600',
  },
  {
    icon: MonitorSmartphone,
    title: 'YOLOv8 Object Detection',
    text: 'Real-time detection of phones, extra people, and prohibited objects with annotated evidence captured for review.',
    accent: 'from-violet-500/10 to-violet-500/5 text-violet-600',
    bar: 'from-violet-500 to-violet-600',
  },
  {
    icon: ScanFaceIcon,
    title: 'Gaze & Head Tracking',
    text: 'Per-attempt calibrated gaze baseline flags repeated off-screen looking and excessive head turns automatically.',
    accent: 'from-cyan-500/10 to-cyan-500/5 text-cyan-600',
    bar: 'from-cyan-500 to-cyan-600',
  },
  {
    icon: BarChart3,
    title: 'Transparent Trust Score',
    text: 'Every event applies a configurable penalty. Students and faculty see exactly why a score changed — nothing hidden.',
    accent: 'from-emerald-500/10 to-emerald-500/5 text-emerald-600',
    bar: 'from-emerald-500 to-emerald-600',
  },
  {
    icon: Radio,
    title: 'Live Monitoring Dashboard',
    text: 'WebSocket-powered real-time feed of in-progress exams, suspicious events, and per-attempt timelines for faculty.',
    accent: 'from-amber-500/10 to-amber-500/5 text-amber-600',
    bar: 'from-amber-500 to-orange-500',
  },
  {
    icon: FileCheck2,
    title: 'Tamper-Evident Results',
    text: 'Server-side deadlines auto-submit exams, MCQ auto-scoring with negative marking, and full audit trails.',
    accent: 'from-rose-500/10 to-rose-500/5 text-rose-600',
    bar: 'from-rose-500 to-rose-600',
  },
]

const STEPS = [
  {
    icon: UserCheck,
    step: '01',
    title: 'Enroll & Calibrate',
    text: 'Students register their face once. Each exam starts with a short gaze/head-pose calibration for a personalized baseline.',
  },
  {
    icon: Video,
    step: '02',
    title: 'AI Proctoring Runs',
    text: 'During the exam, face identity, object detection, gaze tracking, and tab-switch signals are evaluated every few seconds.',
  },
  {
    icon: ClipboardCheck,
    step: '03',
    title: 'Review & Score',
    text: 'Faculty review flagged events with annotated photo evidence, confirm or dismiss them, and trust scores update instantly.',
  },
]

const STATS = [
  { value: '4', label: 'AI detection layers' },
  { value: '11', label: 'Tracked event types' },
  { value: '100', label: 'Point trust baseline' },
  { value: '<5s', label: 'Frame analysis latency' },
]

const STACK = ['React', 'TypeScript', 'FastAPI', 'MongoDB', 'YOLOv8', 'MediaPipe', 'WebSockets', 'PyTorch']

function ScanFaceIcon(props: React.SVGProps<SVGSVGElement>) {
  return <Eye {...props} />
}

export default function Landing() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 antialiased">
      {/* Ambient background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 ml-[-400px] h-[520px] w-[820px] animate-drift rounded-full bg-gradient-to-br from-primary-300/70 via-blue-200/60 to-transparent blur-[90px]" />
        <div className="absolute right-[-120px] top-[15%] h-[380px] w-[380px] animate-drift rounded-full bg-gradient-to-br from-violet-300/70 to-fuchsia-200/50 blur-[80px] [animation-delay:-8s] [animation-duration:22s]" />
        <div className="absolute bottom-[5%] left-[-120px] h-[380px] w-[380px] animate-drift rounded-full bg-gradient-to-br from-cyan-300/70 to-sky-200/50 blur-[80px] [animation-delay:-14s] [animation-duration:26s]" />
        <div className="absolute left-[12%] top-[50%] h-[240px] w-[240px] animate-drift rounded-full bg-gradient-to-br from-fuchsia-300/60 to-pink-200/40 blur-[70px] [animation-delay:-5s] [animation-duration:19s]" />
        <div className="absolute right-[20%] top-[55%] h-[200px] w-[200px] animate-drift rounded-full bg-gradient-to-br from-amber-200/60 to-orange-200/40 blur-[70px] [animation-delay:-11s] [animation-duration:24s]" />
        <div
          className="absolute inset-0 opacity-70"
          style={{
            backgroundImage:
              'linear-gradient(rgba(100,116,139,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(100,116,139,0.12) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
            maskImage: 'radial-gradient(ellipse 85% 65% at 50% 20%, black 30%, transparent 100%)',
          }}
        />
        {/* Soft radial vignette */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_60%,rgba(248,250,252,0.65)_100%)]" />
      </div>

      {/* Navbar — floating glass */}
      <header className="fixed inset-x-0 top-4 z-50 flex justify-center px-4 sm:top-5">
        <div className="relative w-full max-w-6xl">
          <div className="absolute -inset-x-6 -bottom-6 top-0 rounded-[2rem] bg-gradient-to-r from-primary-400/20 via-violet-400/15 to-cyan-400/20 blur-2xl" />
          <nav className="relative flex h-14 items-center justify-between rounded-2xl border border-slate-200/80 bg-white/80 px-4 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.25)] backdrop-blur-xl backdrop-saturate-150 sm:px-6">
            <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent" />
            <div className="relative flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary-500 via-violet-500 to-cyan-500 shadow-md shadow-primary-500/30 ring-1 ring-white">
                <GraduationCap className="h-4.5 w-4.5 text-white" />
              </div>
              <span className="text-[15px] font-bold tracking-tight text-slate-900">
                Exam<span className="bg-gradient-to-r from-primary-600 to-violet-600 bg-clip-text text-transparent">AI</span>
              </span>
            </div>
            <div className="relative flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-slate-900/20 transition-all hover:bg-slate-800"
              >
                Get started
              </Link>
            </div>
          </nav>
        </div>
      </header>

      <main className="relative mx-auto max-w-6xl px-6">
        {/* Hero */}
        <section className="pb-20 pt-32 text-center sm:pt-40">
          <div className="mx-auto mb-8 inline-flex items-center gap-2 rounded-full border border-primary-200 bg-white/80 px-4 py-1.5 text-xs font-medium text-slate-600 shadow-sm backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            AI proctoring · Real-time monitoring · Trust scoring
          </div>

          <h1 className="mx-auto max-w-4xl text-4xl font-extrabold leading-[1.12] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
            Examinations that{' '}
            <span className="bg-gradient-to-r from-primary-600 via-violet-600 to-cyan-600 bg-clip-text text-transparent">
              verify themselves
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Deep-learning face recognition, object detection, and gaze tracking keep exams honest —
            with transparent trust scores faculty can actually act on.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              to="/register"
              className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-600 to-violet-600 px-7 py-3.5 text-sm font-semibold text-white shadow-xl shadow-primary-600/30 transition-all hover:shadow-primary-500/50 hover:brightness-105"
            >
              Start as a student
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-7 py-3.5 text-sm font-semibold text-slate-700 shadow-sm transition-all hover:border-slate-400 hover:bg-slate-50"
            >
              <LayoutDashboard className="h-4 w-4" />
              Faculty / Admin portal
            </Link>
          </div>
        </section>

        {/* Stats strip */}
        <section className="grid grid-cols-2 gap-4 pb-20 sm:grid-cols-4">
          {STATS.map((s) => (
            <div
              key={s.label}
              className="rounded-2xl border border-slate-200 bg-white/80 p-5 text-center shadow-sm backdrop-blur transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <p className="bg-gradient-to-r from-primary-600 to-violet-600 bg-clip-text text-3xl font-extrabold text-transparent">
                {s.value}
              </p>
              <p className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-500">{s.label}</p>
            </div>
          ))}
        </section>

        {/* Features */}
        <section className="pb-20">
          <div className="mb-12 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-600">Capabilities</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              One pipeline. Every cheating vector covered.
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-slate-600">
              Four AI layers analyze each webcam frame, every event feeds a configurable trust
              engine — and everything lands on a faculty dashboard within seconds.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-xl"
              >
                <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${f.bar} opacity-0 transition-opacity group-hover:opacity-100`} />
                <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${f.accent}`}>
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="pb-20">
          <div className="mb-12 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-600">Workflow</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              From enrollment to reviewed results
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {STEPS.map((s) => (
              <div
                key={s.step}
                className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <span className="absolute right-5 top-4 font-mono text-4xl font-bold text-slate-100">
                  {s.step}
                </span>
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <s.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Trust score highlight */}
        <section className="pb-20">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-700 via-primary-800 to-violet-800 p-8 text-white shadow-2xl shadow-primary-900/20 sm:p-12">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-[80px]" />
            <div className="grid items-center gap-8 lg:grid-cols-2">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/40 bg-emerald-400/15 px-3 py-1 text-xs font-medium text-emerald-200">
                  <ShieldCheck className="h-3.5 w-3.5" /> Explainable AI
                </div>
                <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
                  Trust scores students can see, faculty can trust
                </h2>
                <p className="mt-3 text-primary-100">
                  Every penalty is configurable per event type — face mismatch, phone detection,
                  gaze deviation, head turns, tab switches — and the full event timeline ships with
                  each attempt report.
                </p>
                <ul className="mt-5 space-y-2.5">
                  {[
                    'Server-side deadlines — no client-side cheating the clock',
                    'Cooldown dedup so noisy signals don\u2019t double-penalize',
                    'Faculty confirm/dismiss review with automatic score recalculation',
                    'Encrypted face embeddings + versioned consent records',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-primary-50">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-white/15 bg-slate-950/50 p-6 font-mono text-sm backdrop-blur">
                <div className="mb-3 flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
                  <span className="ml-2 text-xs text-slate-400">trust-summary.json</span>
                </div>
                <pre className="overflow-x-auto text-xs leading-relaxed text-slate-300">
{`{
  "trust_score": 72.5,
  "risk_level": "MODERATE",
  "penalties": {
    "BROWSER_TAB_SWITCH": 5.0,
    "REPEATED_GAZE_DEVIATION": 8.0
  },
  "events_reviewed": 2,
  "events_pending": 1
}`}
                </pre>
              </div>
            </div>
          </div>
        </section>

        {/* Stack strip */}
        <section className="pb-16">
          <p className="mb-6 text-center text-xs font-medium uppercase tracking-[0.2em] text-slate-400">
            Built on a modern stack
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
            {STACK.map((t) => (
              <span key={t} className="flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-700">
                <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
                {t}
              </span>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative border-t border-slate-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 sm:flex-row">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-slate-400" />
            <span className="text-sm text-slate-500">ExamAI — AI-Powered Online Examination System</span>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-400">
            <span className="flex items-center gap-1"><Lock className="h-3 w-3" /> JWT auth</span>
            <span className="flex items-center gap-1"><Timer className="h-3 w-3" /> Server-side timing</span>
            <span className="flex items-center gap-1"><ShieldCheck className="h-3 w-3" /> RBAC</span>
            <span className="flex items-center gap-1"><Zap className="h-3 w-3" /> Real-time</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
