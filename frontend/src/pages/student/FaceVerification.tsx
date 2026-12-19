import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Fingerprint,
  Loader2,
  ScanFace,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react'
import api from '../../services/api'
import WebcamCapture from '../../components/WebcamCapture'

export default function FaceVerification() {
  const { examId } = useParams()
  const [params] = useSearchParams()
  const attemptParam = params.get('attempt') ? `?attempt=${params.get('attempt')}` : ''
  const navigate = useNavigate()
  const [verifying, setVerifying] = useState(false)
  const [result, setResult] = useState<{ verified: boolean; reason?: string; similarity?: number; detail?: string } | null>(null)

  const onCapture = async (dataUrl: string) => {
    setVerifying(true)
    setResult(null)
    try {
      const res = await api.post('/face/verify', { frame: dataUrl })
      setResult(res.data)
      if (res.data.verified) {
        setTimeout(() => navigate(`/student/exams/${examId}/take${attemptParam}`), 1200)
      }
    } catch {
      setResult({ verified: false, reason: 'request_failed' })
    } finally {
      setVerifying(false)
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      {/* Back link */}
      <button
        onClick={() => navigate(`/student/exams/${examId}/instructions`)}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" /> Back to instructions
      </button>

      {/* Header */}
      <div className="mb-6 flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-600/30">
          <ScanFace className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Face verification</h1>
          <p className="text-sm text-slate-500">Confirm your identity before entering the exam</p>
        </div>
      </div>

      {/* Card */}
      <div className="overflow-hidden rounded-3xl border border-cyan-200 bg-white shadow-sm dark:border-cyan-900/50 dark:bg-slate-900">
        <div className="border-b border-cyan-100 bg-gradient-to-r from-cyan-50 to-blue-50/60 px-6 py-4 dark:border-cyan-900/40 dark:from-cyan-950/40 dark:to-blue-950/20">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-md">
              <Fingerprint className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Identity check</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Position your face in the frame and capture</p>
            </div>
            {verifying && (
              <span className="ml-auto flex items-center gap-1.5 rounded-full bg-blue-100 px-2.5 py-1 text-[11px] font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                <Loader2 className="h-3 w-3 animate-spin" /> VERIFYING
              </span>
            )}
          </div>
        </div>

        <div className="p-6">
          <WebcamCapture
            onCapture={onCapture}
            captureLabel={verifying ? 'Verifying…' : 'Verify my face'}
            captureVariant="primary"
          />

          {verifying && (
            <div className="mt-4 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Sparkles className="h-4 w-4 animate-pulse text-cyan-500" />
              Comparing with your enrolled face…
            </div>
          )}

          {result && (
            <div
              className={`mt-4 flex items-start gap-3 rounded-2xl border p-4 text-sm ${
                result.verified
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300'
              }`}
            >
              <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                result.verified ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'
              }`}>
                {result.verified ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
              </span>
              <div>
                <p className="font-semibold">
                  {result.verified ? 'Identity verified' : 'Verification failed'}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed">
                  {result.verified
                    ? `Similarity ${((result.similarity ?? 0) * 100).toFixed(0)}% — entering exam…`
                    : `${result.detail ?? result.reason ?? 'unknown'}. Try again in good light.`}
                </p>
              </div>
            </div>
          )}

          <button
            onClick={() => navigate(`/student/exams/${examId}/instructions`)}
            className="mt-5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-all hover:border-slate-300 hover:bg-slate-100"
          >
            ← Back to instructions
          </button>
        </div>
      </div>

      {/* Trust note */}
      <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-violet-200 bg-violet-50/60 px-4 py-3 text-xs leading-relaxed text-violet-800 dark:border-violet-900/50 dark:bg-violet-950/30 dark:text-violet-300">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Face matching assists verification but is not proof of identity. Liveness checks and continuous
          AI monitoring apply during the exam.
        </p>
      </div>

      <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-slate-400">
        <Camera className="h-3.5 w-3.5" /> Camera frames are processed only for verification
      </p>
    </div>
  )
}
