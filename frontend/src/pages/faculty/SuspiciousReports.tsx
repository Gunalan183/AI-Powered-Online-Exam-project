import { useCallback, useEffect, useState } from 'react'
import api from '../../services/api'
import WebcamCapture from '../../components/WebcamCapture'
import { Button, Card, EmptyState, PageHeader } from '../../components/ui'
import type { Exam as ExamType } from '../../types/exam'

interface DetectionBox {
  class_name: string
  confidence: number
  bbox: number[]
}

interface DetectionMetadata {
  model?: { model_name?: string; confidence_threshold?: number }
  summary?: {
    mobile_phone_count?: number
    person_count?: number
    detection_count?: number
    classes?: string[]
  }
  detections?: DetectionBox[]
  // Gaze / head-pose tracking metadata (MediaPipe events)
  gaze_status?: string
  gaze_offset_x?: number | null
  baseline_gaze_offset_x?: number | null
  deviation?: number
  direction?: string
  yaw?: number | null
  pitch?: number | null
  consecutive_frames?: number
  error?: string | null
}

interface SuspiciousEvent {
  id: string
  attempt_id: string
  student_id: string
  event_type: string
  confidence: number
  severity: string
  timestamp: string
  evidence_reference: string | null
  metadata: DetectionMetadata | null
  review_status: 'PENDING' | 'CONFIRMED' | 'DISMISSED'
  faculty_feedback: string | null
}

interface ObjectDetectResponse {
  status: string
  model: { model_name?: string; confidence_threshold?: number }
  detections: DetectionBox[]
  summary: NonNullable<DetectionMetadata['summary']>
  overlay_image: string | null
}

function EvidenceImage({ eventId }: { eventId: string }) {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    let objectUrl: string | null = null
    let cancelled = false
    api
      .get(`/monitoring/evidence/${eventId}`, { responseType: 'blob' })
      .then((res) => {
        if (cancelled) return
        objectUrl = URL.createObjectURL(res.data)
        setUrl(objectUrl)
      })
      .catch(() => setUrl(null))
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [eventId])

  if (!url) return null
  return (
    <img
      src={url}
      alt="Annotated webcam evidence"
      className="mt-3 w-full max-w-md rounded-lg border border-slate-200 dark:border-slate-700"
    />
  )
}

const SEV_STYLE: Record<string, string> = {
  LOW: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  MEDIUM: 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  HIGH: 'bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300',
  CRITICAL: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300',
}

export default function SuspiciousReports() {
  const [exams, setExams] = useState<ExamType[]>([])
  const [examId, setExamId] = useState('')
  const [events, setEvents] = useState<SuspiciousEvent[]>([])
  const [filter, setFilter] = useState('')
  const [preview, setPreview] = useState<ObjectDetectResponse | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState<string | null>(null)
  const [previewCameraOn, setPreviewCameraOn] = useState(false)

  useEffect(() => {
    api.get<ExamType[]>('/exams').then((r) => {
      setExams(r.data)
      if (r.data.length) setExamId(r.data[0].id)
    }).catch(() => {})
  }, [])

  const load = useCallback(() => {
    if (!examId) return
    api.get<SuspiciousEvent[]>(`/monitoring/exams/${examId}/events`, { params: filter ? { review_status: filter } : {} })
      .then((r) => setEvents(r.data)).catch(() => setEvents([]))
  }, [examId, filter])

  useEffect(() => { load() }, [load])

  const review = async (e: SuspiciousEvent, status: 'CONFIRMED' | 'DISMISSED') => {
    await api.patch(`/monitoring/events/${e.id}/review`, { review_status: status, faculty_feedback: null })
    load()
  }

  const runDetection = async (dataUrl: string) => {
    setPreviewLoading(true)
    setPreviewError(null)
    try {
      const res = await api.post<ObjectDetectResponse>('/monitoring/object-detect', {
        frame: dataUrl,
        include_overlay: true,
      })
      setPreview(res.data)
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setPreviewError(detail ?? 'Object detection request failed')
    } finally {
      setPreviewLoading(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Suspicious activity reports"
        subtitle="Review AI-flagged events. Scores are monitoring indicators, not proof of misconduct."
        action={
          <div className="flex gap-2">
            <select value={examId} onChange={(e) => setExamId(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100">
              {exams.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
            </select>
            <select value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100">
              <option value="">All statuses</option>
              <option value="PENDING">Pending</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="DISMISSED">Dismissed</option>
            </select>
          </div>
        }
      />
      <Card className="mb-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold text-slate-900 dark:text-slate-100">YOLOv8 detection preview</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Capture a webcam frame to inspect live object detections and the annotated overlay.
            </p>
          </div>
          {preview?.model.model_name && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {preview.model.model_name} · confidence ≥ {((preview.model.confidence_threshold ?? 0) * 100).toFixed(0)}%
            </p>
          )}
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            {!previewCameraOn ? (
              <Button variant="secondary" onClick={() => setPreviewCameraOn(true)}>
                Enable camera preview
              </Button>
            ) : (
              <>
                <WebcamCapture
                  onCapture={runDetection}
                  captureLabel={previewLoading ? 'Analyzing…' : 'Capture frame'}
                />
                <Button
                  variant="ghost"
                  className="mt-2"
                  onClick={() => {
                    setPreviewCameraOn(false)
                    setPreview(null)
                  }}
                >
                  Stop preview
                </Button>
              </>
            )}
          </div>
          <div className="flex min-h-44 items-center justify-center overflow-hidden rounded-lg bg-slate-950">
            {preview?.overlay_image ? (
              <img src={preview.overlay_image} alt="YOLOv8 detection overlay" className="max-h-72 w-full object-contain" />
            ) : (
              <p className="px-4 text-center text-xs text-slate-400">
                {previewLoading ? 'Running YOLOv8 inference…' : 'Detection overlay will appear here'}
              </p>
            )}
          </div>
        </div>
        {previewError && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{previewError}</p>}
        {preview && (
          <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            <p>
              {preview.summary.detection_count ?? 0} objects · {preview.summary.mobile_phone_count ?? 0} phones ·{' '}
              {preview.summary.person_count ?? 0} persons
            </p>
            <p className="mt-1">
              {preview.detections.slice(0, 8).map((d) => `${d.class_name} ${(d.confidence * 100).toFixed(0)}%`).join(' · ') ||
                'No objects detected'}
            </p>
          </div>
        )}
      </Card>
      <div className="space-y-3">
        {events.length === 0 && <EmptyState title="No suspicious events" message="AI detections will appear here for review." />}
        {events.map((e) => (
          <Card key={e.id}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-medium text-slate-900 dark:text-slate-100">{e.event_type}</p>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${SEV_STYLE[e.severity] ?? SEV_STYLE.MEDIUM}`}>{e.severity}</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">{e.review_status}</span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  confidence {(e.confidence * 100).toFixed(0)}% · {new Date(e.timestamp).toLocaleString()} · attempt {e.attempt_id.slice(-6)}
                </p>
              </div>
              {e.review_status === 'PENDING' && (
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => review(e, 'DISMISSED')}>Dismiss</Button>
                  <Button onClick={() => review(e, 'CONFIRMED')}>Confirm</Button>
                </div>
              )}
            </div>
            {e.metadata?.summary && (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                {e.metadata.model?.model_name ?? 'YOLOv8'} · {e.metadata.summary.detection_count ?? 0} objects ·{' '}
                {e.metadata.summary.mobile_phone_count ?? 0} phones · {e.metadata.summary.person_count ?? 0} persons
              </p>
            )}
            {e.metadata?.detections && e.metadata.detections.length > 0 && (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {e.metadata.detections.slice(0, 5).map((d) => `${d.class_name} ${(d.confidence * 100).toFixed(0)}%`).join(' · ')}
              </p>
            )}
            {(e.metadata?.deviation !== undefined || e.metadata?.yaw !== undefined || e.metadata?.gaze_status) && (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                {e.metadata.gaze_status ? `tracking: ${e.metadata.gaze_status}` : null}
                {e.metadata.deviation !== undefined &&
                  ` gaze deviation ${e.metadata.deviation}${e.metadata.direction ? ` (${e.metadata.direction})` : ''}`}
                {e.metadata.yaw !== undefined && e.metadata.yaw !== null && ` · head yaw ${e.metadata.yaw}°`}
                {e.metadata.pitch !== undefined && e.metadata.pitch !== null && ` pitch ${e.metadata.pitch}°`}
                {e.metadata.error ? ` · ${e.metadata.error}` : ''}
              </p>
            )}
            {e.evidence_reference && <EvidenceImage eventId={e.id} />}
          </Card>
        ))}
      </div>
    </div>
  )
}
