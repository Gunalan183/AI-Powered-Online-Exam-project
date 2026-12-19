import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  CheckCircle2,
  ImagePlus,
  Lightbulb,
  Loader2,
  Lock,
  ScanFace,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import api from '../../services/api'
import WebcamCapture from '../../components/WebcamCapture'

const REQUIRED_SAMPLES = 3

const TIPS = [
  'Face the camera directly — no angled shots',
  'Use even, front-facing lighting',
  'Remove hats, masks, and heavy glasses',
  'Keep a neutral expression',
]

export default function FaceRegistration() {
  const navigate = useNavigate()
  const [frames, setFrames] = useState<string[]>([])
  const [consent, setConsent] = useState(false)
  const [status, setStatus] = useState<'idle' | 'capturing' | 'submitting' | 'done'>('idle')
  const [error, setError] = useState<string | null>(null)

  const onCapture = (dataUrl: string) => {
    setFrames((f) => {
      if (f.length >= REQUIRED_SAMPLES) return f
      return [...f, dataUrl]
    })
  }

  const submit = async () => {
    setError(null)
    setStatus('submitting')
    try {
      await api.post('/consent', { consent_type: 'webcam_biometric', granted: true })
      await api.post('/face/register', { frames, device_info: navigator.userAgent })
      setStatus('done')
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(detail ?? 'Registration failed')
      setStatus('idle')
    }
  }

  if (status === 'done') {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-lg items-center">
        <div className="relative w-full overflow-hidden rounded-3xl border border-emerald-200 bg-white p-10 text-center shadow-sm dark:border-emerald-900/50 dark:bg-slate-900">
          <div className="pointer-events-none absolute -top-20 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full bg-emerald-400/20 blur-3xl" />
          <div className="relative">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 ring-8 ring-emerald-50/50 dark:bg-emerald-950/60 dark:ring-emerald-950/40">
              <CheckCircle2 className="h-10 w-10 text-emerald-500" />
            </div>
            <h2 className="mt-6 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              Face registered
            </h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              Your face profile is enrolled and encrypted. It will be used to verify your identity
              before and during exams.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" /> Identity verification active
            </div>
            <div className="mt-8 flex justify-center gap-3">
              <button
                onClick={() => { setFrames([]); setStatus('idle') }}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Retake
              </button>
              <button
                onClick={() => navigate('/student/exams')}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary-600/30 transition-all hover:brightness-110"
              >
                View exams <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const progress = (frames.length / REQUIRED_SAMPLES) * 100
  const ready = frames.length >= REQUIRED_SAMPLES && consent

  return (
    <div className="mx-auto max-w-4xl">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-violet-600 text-white shadow-lg shadow-primary-600/30">
            <ScanFace className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              Face registration
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Capture {REQUIRED_SAMPLES} clear face images for exam identity verification
            </p>
          </div>
        </div>
        {/* Step indicator */}
        <div className="flex items-center gap-2 text-xs font-medium">
          <span className="flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1.5 text-primary-700 ring-1 ring-primary-600/20 dark:bg-primary-950/60 dark:text-primary-300">
            <Camera className="h-3.5 w-3.5" /> 1 · Capture
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
          <span className={`rounded-full px-3 py-1.5 ring-1 ${consent ? 'bg-violet-50 text-violet-700 ring-violet-600/20 dark:bg-violet-950/60 dark:text-violet-300' : 'bg-slate-100 text-slate-400 ring-slate-200 dark:bg-slate-800 dark:text-slate-500 dark:ring-slate-700'}`}>
            2 · Consent
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
          <span className={`rounded-full px-3 py-1.5 ring-1 ${status === 'submitting' ? 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-950/60 dark:text-amber-300' : 'bg-slate-100 text-slate-400 ring-slate-200 dark:bg-slate-800 dark:text-slate-500 dark:ring-slate-700'}`}>
            3 · Verify
          </span>
        </div>
      </div>

      {error && (
        <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-300">
          <BadgeCheck className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        {/* Camera panel */}
        <section className="overflow-hidden rounded-2xl border border-primary-200 bg-white shadow-sm dark:border-primary-900/50 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Camera className="h-4 w-4 text-primary-600 dark:text-primary-400" /> Live camera
            </h2>
            <span className={`flex items-center gap-1.5 text-xs font-medium ${frames.length >= REQUIRED_SAMPLES ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${frames.length >= REQUIRED_SAMPLES ? 'bg-emerald-500' : 'animate-pulse bg-primary-500'}`} />
              {frames.length >= REQUIRED_SAMPLES ? 'Limit reached' : 'Ready'}
            </span>
          </div>
          <div className="p-5">
            <WebcamCapture
              onCapture={onCapture}
              captureLabel={frames.length >= REQUIRED_SAMPLES ? 'Limit reached' : `Capture ${Math.min(frames.length + 1, REQUIRED_SAMPLES)}/${REQUIRED_SAMPLES}`}
            />
            {/* Progress */}
            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-500 dark:text-slate-400">Samples collected</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">{frames.length}/{REQUIRED_SAMPLES}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary-500 to-violet-500 transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Samples + consent panel */}
        <section className="flex flex-col rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm dark:border-emerald-900/50 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Captured samples</h2>
            {frames.length > 0 && (
              <button
                onClick={() => setFrames([])}
                className="flex items-center gap-1 text-xs font-medium text-red-500 transition-colors hover:text-red-600"
              >
                <Trash2 className="h-3 w-3" /> Clear all
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {Array.from({ length: REQUIRED_SAMPLES }).map((_, i) => {
              const src = frames[i]
              return (
                <div
                  key={i}
                  className={`relative aspect-square overflow-hidden rounded-xl border-2 transition-all ${
                    src
                      ? 'border-emerald-400 shadow-sm'
                      : 'border-dashed border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/40'
                  }`}
                >
                  {src ? (
                    <>
                      <img src={src} alt={`Capture ${i + 1}`} className="h-full w-full object-cover" />
                      <span className="absolute left-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-[10px] font-bold text-white">
                        {i + 1}
                      </span>
                      <button
                        onClick={() => setFrames((fr) => fr.filter((_, j) => j !== i))}
                        className="absolute right-1.5 top-1.5 rounded-full bg-black/60 p-1 text-white backdrop-blur transition-colors hover:bg-red-600"
                        aria-label={`Remove capture ${i + 1}`}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-1 text-slate-300 dark:text-slate-600">
                      <ImagePlus className="h-5 w-5" />
                      <span className="text-[10px] font-medium">#{i + 1}</span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Tips */}
          <div className="mt-4 rounded-xl border border-amber-200/70 bg-amber-50/60 p-3.5 dark:border-amber-900/40 dark:bg-amber-950/30">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
              <Lightbulb className="h-3.5 w-3.5" /> Capture tips
            </p>
            <ul className="mt-2 space-y-1">
              {TIPS.map((t) => (
                <li key={t} className="flex items-start gap-1.5 text-xs text-amber-700/90 dark:text-amber-300/80">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-400" />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          {/* Consent */}
          <label
            className={`mt-4 flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-all ${
              consent
                ? 'border-primary-300 bg-primary-50/60 dark:border-primary-800 dark:bg-primary-950/40'
                : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/30 dark:hover:border-slate-600'
            }`}
          >
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
            />
            <span className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              <span className="font-semibold text-slate-900 dark:text-slate-100">I consent</span> to facial
              biometric processing for identity verification. Embeddings are encrypted at rest and used
              only for exam verification — you can delete them anytime from your profile.
            </span>
          </label>

          <button
            onClick={submit}
            disabled={!ready || status === 'submitting'}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-600/25 transition-all hover:shadow-primary-500/40 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
          >
            {status === 'submitting' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Verifying faces…
              </>
            ) : ready ? (
              <>
                <Lock className="h-4 w-4" /> Register face securely
              </>
            ) : (
              <>
                <Camera className="h-4 w-4" />
                {frames.length < REQUIRED_SAMPLES
                  ? `Capture ${REQUIRED_SAMPLES - frames.length} more sample${REQUIRED_SAMPLES - frames.length > 1 ? 's' : ''}`
                  : 'Accept consent to continue'}
              </>
            )}
          </button>
        </section>
      </div>
    </div>
  )
}
