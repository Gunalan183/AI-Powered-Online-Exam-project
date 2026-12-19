import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, ImagePlus, Trash2 } from 'lucide-react'
import api from '../../services/api'
import WebcamCapture from '../../components/WebcamCapture'
import { Button, Card, PageHeader } from '../../components/ui'

const REQUIRED_SAMPLES = 3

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
      <div className="mx-auto max-w-lg">
        <Card className="text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
          <h2 className="mt-4 text-lg font-semibold text-slate-900 dark:text-slate-100">Face registered</h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Your face profile is enrolled and will be used to verify your identity before and during exams.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Button variant="secondary" onClick={() => { setFrames([]); setStatus('idle') }}>Retake</Button>
            <Button onClick={() => navigate('/student/exams')}>View exams</Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Face registration"
        subtitle={`Capture ${REQUIRED_SAMPLES} clear face images. Look straight at the camera in good lighting.`}
      />

      {error && <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>}

      <div className="grid gap-6 sm:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">Camera</h2>
          <WebcamCapture onCapture={onCapture} captureLabel={frames.length >= REQUIRED_SAMPLES ? 'Limit reached' : `Capture ${frames.length + 1}/${REQUIRED_SAMPLES}`} />
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Each capture should show only your face. Remove hats/masks and face the camera directly.
          </p>
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Captured ({frames.length}/{REQUIRED_SAMPLES})</h2>
            {frames.length > 0 && (
              <button onClick={() => setFrames([])} className="text-xs text-red-500 hover:underline">Clear</button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {frames.map((f, i) => (
              <div key={i} className="relative">
                <img src={f} alt={`Capture ${i + 1}`} className="aspect-square w-full rounded-lg object-cover" />
                <button
                  onClick={() => setFrames((fr) => fr.filter((_, j) => j !== i))}
                  className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
            {frames.length < REQUIRED_SAMPLES && (
              <div className="flex aspect-square items-center justify-center rounded-lg border border-dashed border-slate-300 text-slate-300 dark:border-slate-700">
                <ImagePlus className="h-6 w-6" />
              </div>
            )}
          </div>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Embeddings are encrypted at rest and used only for exam identity verification. You can delete
            your face data at any time.
          </p>
          <label className="mt-3 flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
            I consent to facial biometric processing for identity verification.
          </label>
          <Button className="mt-4 w-full" disabled={frames.length < REQUIRED_SAMPLES || !consent || status === 'submitting'} onClick={submit}>
            {status === 'submitting' ? 'Verifying faces…' : 'Register face'}
          </Button>
        </Card>
      </div>
    </div>
  )
}
