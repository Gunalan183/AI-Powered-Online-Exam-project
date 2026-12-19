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
  Users,
  Video,
  Zap,
} from 'lucide-react'

const FEATURES = [
  {
    icon: ScanEyeIcon,
    title: 'Face Identity Verification',
    text: 'ArcFace embeddings confirm the registered student is the one taking the exam — continuously re-verified on every camera frame.',
    accent: 'from-blue-500/20 to-blue-500/5 text-blue-400',
  },
  {
    icon: MonitorSmartphone,
    title: 'YOLOv8 Object Detection',
    text: 'Real-time detection of phones, extra people, and prohibited objects with annotated evidence captured for review.',
    accent: 'from-violet-500/20 to-violet-500/5 text-violet-400',
  },
  {
    icon: Eye,
    title: 'MediaPipe Gaze & Head Tracking',
    text: 'Per-attempt calibrated gaze baseline flags repeated off-screen looking and excessive head turns automatically.',
    accent: 'from-cyan-500/20 to-cyan-500/5 text-cyan-400',
  },
  {
    icon: GaugeIcon,
    title: 'Transparent Trust Score',
    text: 'Every event applies a configurable penalty. Students and faculty see exactly why a score changed — nothing hidden.',
    accent: 'from-emerald-500/20 to-emerald-500/5 text-emerald-400',
  },
  {
    icon: Radio,
    title: 'Live Monitoring Dashboard',
    text: 'WebSocket-powered real-time feed of in-progress exams, suspicious events, and per-attempt timelines for faculty.',
    accent: 'from-amber-500/20 to-amber-500/5 text-amber-400',
  },
  {
    icon: FileCheck2,
    title: 'Tamper-Evident Results',
    text: 'Server-side deadlines auto-submit exams, MCQ auto-scoring with negative marking, and full audit trails.',
    accent: 'from-rose-500/20 to-rose-500/5 text-rose-400',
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

function ScanEyeIcon(props: React.SVGProps<SVGSVGElement>) {
  return <Eye {...props} />
}
function GaugeIcon(props: React.SVGProps<SVGSVGElement>) {
  return <BarChart3 {...props} />
}

export default function Landing() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 antialiased">
      {/* Ambient background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-primary-600/20 blur-[140px]" />
        <div className="absolute right-[-200px] top-1/3 h-[400px] w-[400px] rounded-full bg-violet-600/15 blur-[120px]" />
        <div className="absolute bottom-0 left-[-200px] h-[400px] w-[400px] rounded-full bg-cyan-600/10 blur-[120px]" />
        <div
          className="absolute inset-0 opacity-[0.15]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(148,163,184,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.12) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
            maskImage: 'radial-gradient(ellipse 80% 60% at 50% 0%, black 40%, transparent 100%)',
          }}
        />
      </div>

      {/* Navbar — liquid glass */}
      <header className="fixed inset-x-0 top-4 z-50 flex justify-center px-4 sm:top-5">
        <div className="relative w-full max-w-6xl">
          {/* glow under the bar */}
          <div className="absolute -inset-x-6 -bottom-6 top-0 rounded-[2rem] bg-gradient-to-r from-primary-500/20 via-violet-500/15 to-cyan-500/20 blur-2xl" />
          <nav className="relative flex h-14 items-center justify-between rounded-2xl border border-white/15 bg-white/[0.07] px-4 shadow-[0_8px_40px_-12px_rgba(0,0,0,0.6)] backdrop-blur-2xl backdrop-saturate-150 sm:px-6">
            {/* specular top highlight */}
            <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/60 to-transparent" />
            <div className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-b from-white/15 via-transparent to-transparent" />

            <div className="relative flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary-400 via-violet-500 to-cyan-400 shadow-lg shadow-primary-500/30 ring-1 ring-white/30">
                <GraduationCap className="h-4.5 w-4.5 text-white" />
              </div>
              <span className="text-[15px] font-bold tracking-tight text-white">
                Exam<span className="bg-gradient-to-r from-primary-300 via-violet-300 to-cyan-300 bg-clip-text text-transparent">AI</span>
              </span>
            </div>
            <div className="relative flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-200 transition-all hover:bg-white/10 hover:text-white"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/25 backdrop-blur-md transition-all hover:bg-white/25 hover:ring-white/40"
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
          <div className="mx-auto mb-8 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-medium text-slate-300 backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            AI proctoring · Real-time monitoring · Trust scoring
          </div>

          <h1 className="mx-auto max-w-4xl text-5xl font-extrabold leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
            Examinations that{' '}
            <span className="bg-gradient-to-r from-primary-400 via-violet-400 to-cyan-400 bg-clip-text text-transparent">
              verify themselves
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-400 sm:text-xl">
            Deep-learning face recognition, object detection, and gaze tracking keep exams honest —
            with transparent trust scores faculty can actually act on.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              to="/register"
              className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-violet-600 px-7 py-3.5 text-sm font-semibold text-white shadow-xl shadow-primary-600/30 transition-all hover:shadow-primary-500/50 hover:brightness-110"
            >
              Start as a student
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-7 py-3.5 text-sm font-semibold text-slate-200 backdrop-blur transition-all hover:border-white/20 hover:bg-white/10"
            >
              <LayoutDashboard className="h-4 w-4" />
              Faculty / Admin portal
            </Link>
          </div>

          <p className="mt-5 text-xs text-slate-500">
            Already enrolled?{' '}
            <Link to="/login" className="text-primary-400 hover:underline">Sign in</Link> — demo accounts: student@test.com · faculty@test.com · admin@test.com
          </p>
        </section>

        {/* Stats strip */}
        <section className="grid grid-cols-2 gap-4 pb-20 sm:grid-cols-4">
          {STATS.map((s) => (
            <div
              key={s.label}
              className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-center backdrop-blur transition-colors hover:border-white/20 hover:bg-white/[0.07]"
            >
              <p className="bg-gradient-to-r from-primary-400 to-violet-400 bg-clip-text text-3xl font-extrabold text-transparent">
                {s.value}
              </p>
              <p className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-500">{s.label}</p>
            </div>
          ))}
        </section>

        {/* Features */}
        <section className="pb-20">
          <div className="mb-12 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-400">Capabilities</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              One pipeline. Every cheating vector covered.
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-slate-400">
              Four AI layers analyze each webcam frame, every event feeds a configurable trust
              engine — and everything lands on a faculty dashboard within seconds.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-white/20 hover:bg-white/[0.06]"
              >
                <div className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r ${f.accent.split(' ').slice(0, 2).join(' ')} opacity-60`} />
                <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${f.accent}`}>
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-white">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="pb-20">
          <div className="mb-12 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-400">Workflow</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              From enrollment to reviewed results
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {STEPS.map((s) => (
              <div
                key={s.step}
                className="relative rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.06] to-white/[0.02] p-6"
              >
                <span className="absolute right-5 top-4 font-mono text-4xl font-bold text-white/[0.06]">
                  {s.step}
                </span>
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5">
                  <s.icon className="h-5 w-5 text-slate-200" />
                </div>
                <h3 className="mt-4 text-base font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{s.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Trust score highlight */}
        <section className="pb-20">
          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-primary-950/60 via-slate-900 to-violet-950/60 p-8 sm:p-12">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary-500/20 blur-[80px]" />
            <div className="grid items-center gap-8 lg:grid-cols-2">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" /> Explainable AI
                </div>
                <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
                  Trust scores students can see, faculty can trust
                </h2>
                <p className="mt-3 text-slate-400">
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
                    <li key={item} className="flex items-start gap-2.5 text-sm text-slate-300">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-6 font-mono text-sm">
                <div className="mb-3 flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/70" />
                  <span className="ml-2 text-xs text-slate-500">trust-summary.json</span>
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
          <p className="mb-6 text-center text-xs font-medium uppercase tracking-[0.2em] text-slate-500">
            Built on a modern stack
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
            {STACK.map((t) => (
              <span key={t} className="flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-300">
                <ChevronRight className="h-3.5 w-3.5 text-slate-700" />
                {t}
              </span>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative border-t border-white/5 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 sm:flex-row">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-slate-500" />
            <span className="text-sm text-slate-500">ExamAI — AI-Powered Online Examination System</span>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="flex items-center gap-1"><Lock className="h-3 w-3" /> JWT auth</span>
            <span className="flex items-center gap-1"><Timer className="h-3 w-3" /> Server-side timing</span>
            <span className="flex items-center gap-1"><Users className="h-3 w-3" /> RBAC</span>
            <span className="flex items-center gap-1"><Zap className="h-3 w-3" /> Real-time</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
