import { useEffect, useRef, useState } from 'react'
import { Camera, CameraOff, RefreshCw } from 'lucide-react'
import { Button } from './ui'

interface Props {
  /** Called with a JPEG data URL each time a frame is captured. */
  onCapture: (dataUrl: string) => void
  /** Label on the capture button. */
  captureLabel?: string
  /** Auto-capture interval in ms; 0 = manual only. */
  autoIntervalMs?: number
  /** Show the video preview. */
  showPreview?: boolean
  compact?: boolean
  /** Button style for the capture action. */
  captureVariant?: 'primary' | 'secondary' | 'danger' | 'ghost'
}

export default function WebcamCapture({
  onCapture,
  captureLabel = 'Capture',
  autoIntervalMs = 0,
  showPreview = true,
  compact = false,
  captureVariant = 'secondary',
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const onCaptureRef = useRef(onCapture)
  onCaptureRef.current = onCapture

  useEffect(() => {
    let cancelled = false
    navigator.mediaDevices
      ?.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          setReady(true)
        }
      })
      .catch((e) => setError(e.name === 'NotAllowedError' ? 'Camera permission denied.' : `Camera error: ${e.message}`))
    return () => {
      cancelled = true
      streamRef.current?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  const capture = () => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || video.readyState < 2) return
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')?.drawImage(video, 0, 0)
    onCaptureRef.current(canvas.toDataURL('image/jpeg', 0.8))
  }

  useEffect(() => {
    if (!autoIntervalMs || !ready) return
    const t = setInterval(capture, autoIntervalMs)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoIntervalMs, ready])

  if (error) {
    return (
      <div className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
        <CameraOff className="h-4 w-4" /> {error}
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {showPreview && (
        <div className={`relative aspect-video overflow-hidden rounded-lg bg-slate-900 ${compact ? 'w-40' : 'w-full max-w-md'}`}>
          <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
          {!ready && <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-400">Starting camera…</div>}
        </div>
      )}
      <canvas ref={canvasRef} className="hidden" />
      {!compact && (
        <Button type="button" variant={captureVariant} onClick={capture} disabled={!ready} className="w-full">
          <Camera className="h-4 w-4" /> {captureLabel}
        </Button>
      )}
      {compact && (
        <button onClick={capture} disabled={!ready} className="rounded-lg bg-slate-800 p-1.5 text-white hover:bg-slate-700" title="Refresh frame">
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}
