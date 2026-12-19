import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { CheckCircle2, XCircle } from 'lucide-react'
import api from '../../services/api'
import WebcamCapture from '../../components/WebcamCapture'
import { Button, Card, PageHeader } from '../../components/ui'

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
      <PageHeader title="Face verification" subtitle="Confirm your identity before entering the exam" />
      <Card className="text-center">
        <WebcamCapture onCapture={onCapture} captureLabel={verifying ? 'Verifying…' : 'Verify my face'} />
        {verifying && <p className="mt-3 text-sm text-slate-500">Comparing with your enrolled face…</p>}
        {result && (
          <div className={`mt-4 flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm ${result.verified ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300'}`}>
            {result.verified ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
            {result.verified
              ? `Identity verified (similarity ${((result.similarity ?? 0) * 100).toFixed(0)}%) — entering exam…`
              : `Verification failed: ${result.detail ?? result.reason ?? 'unknown'}. Try again in good light.`}
          </div>
        )}
        <Button variant="secondary" className="mt-4" onClick={() => navigate(`/student/exams/${examId}/instructions`)}>
          Back to instructions
        </Button>
      </Card>
      <p className="mt-4 text-center text-xs text-slate-400">
        Face matching assists verification but is not proof of identity. Liveness checks and continuous monitoring apply during the exam.
      </p>
    </div>
  )
}
