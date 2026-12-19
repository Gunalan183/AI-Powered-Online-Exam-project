import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  CircleSlash,
  Clock,
  Eye,
  FileWarning,
  ScanEye,
  ShieldAlert,
  Video,
  X,
} from 'lucide-react'
import api from '../../services/api'
import WebcamCapture from '../../components/WebcamCapture'
import { Button, EmptyState } from '../../components/ui'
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
    <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
      <p className="border-b border-slate-100 bg-slate-50 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        Webcam evidence
      </p>
      <img src={url} alt="Annotated webcam evidence" className="w-full max-w-md object-contain" />
    </div>
  )
}

const SEV_STYLE: Record<string, { bar: string; badge: string; icon: string }> = {
  LOW: { bar: 'bg-slate-300', badge: 'bg-slate-100 text-slate-600', icon: 'text-slate-400' },
  MEDIUM: { bar: 'bg-amber-400', badge: 'bg-amber-100 text-amber-700', icon: 'text-amber-500' },
  HIGH: { bar: 'bg-orange-500', badge: 'bg-orange-100 text-orange-700', icon: 'text-orange-500' },
  CRITICAL: { bar: 'bg-red-500', badge: 'bg-red-100 text-red-700', icon: 'text-red-500' },
}

const REVIEW_STYLE: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-700',
  CONFIRMED: 'bg-red-100 text-red-700',
  DISMISSED: 'bg-slate-100 text-slate-500',
}

const TYPE_ICONS: Record<string, typeof Eye> = {
  yolo: ScanEye,
  gaze: Eye,
  face: ShieldAlert,
  tab: FileWarning,
}

export default function SuspiciousReports() {
  const [exams, setExams] = useState<ExamType[]>([])
  const [examId, setExamId] = useState('')
  const [events, setEvents] = useState<SuspiciousEvent[]>([])
  const [filter, setFilter] = useState<'' | 'PENDING' | 'CONFIRMED' | 'DISMISSED'>('')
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
    api.get<SuspiciousEvent[]>(`/monitoring/exams/${examId}/events`)
      .then((r) => setEvents(r.data)).catch(() => setEvents([]))
  }, [examId])

  useEffect(() => { load() }, [load])

  const filtered = useMemo(
    () => (filter ? events.filter((e) => e.review_status === filter) : events),
    [events, filter],
  )
  const counts = useMemo(
    () => ({
      all: events.length,
      PENDING: events.filter((e) => e.review_status === 'PENDING').length,
      CONFIRMED: events.filter((e) => e.review_status === 'CONFIRMED').length,
      DISMISSED: events.filter((e) => e.review_status === 'DISMISSED').length,
    }),
    [events],
  )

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

  const filters: { key: typeof filter; label: string }[] = [
    { key: '', label: 'All' },
    { key: 'PENDING', label: 'Pending review' },
    { key: 'CONFIRMED', label: 'Confirmed' },
    { key: 'DISMISSED', label: 'Dismissed' },
  ]

  return (
    <div className="mx-auto max-w-5xl">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-red-500 to-orange-600 text-white shadow-lg shadow-red-600/30">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Suspicious activity reports</h1>
            <p className="text-sm text-slate-500">Review AI-flagged events — indicators for review, not proof of misconduct</p>
          </div>
        </div>
        <div className="relative">
          <select
            value={examId}
            onChange={(e) => setExamId(e.target.value)}
            className="appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-4 pr-9 text-sm font-medium text-slate-700 shadow-sm transition-all focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-500/15"
          >
            {exams.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </div>
      </div>

      {/* Stats */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Total events', value: counts.all, cls: 'text-slate-700', tile: 'bg-slate-100 text-slate-600' },
          { label: 'Pending review', value: counts.PENDING, cls: 'text-amber-600', tile: 'bg-amber-50 text-amber-600' },
          { label: 'Confirmed', value: counts.CONFIRMED, cls: 'text-red-600', tile: 'bg-red-50 text-red-600' },
          { label: 'Dismissed', value: counts.DISMISSED, cls: 'text-slate-500', tile: 'bg-slate-100 text-slate-500' },
        ].map((s) => (
          <div key={s.label} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${s.tile}`}>
              <FileWarning className="h-5 w-5" />
            </span>
            <div>
              <p className={`text-xl font-bold ${s.cls}`}>{s.value}</p>
              <p className="text-xs font-medium text-slate-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* YOLOv8 detection preview */}
      <div className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-slate-100/50 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
              <Video className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">YOLOv8 detection preview</h2>
              <p className="text-xs text-slate-500">Capture a webcam frame to inspect live object detections</p>
            </div>
          </div>
          {preview?.model.model_name && (
            <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-medium text-white">
              {preview.model.model_name} · ≥ {((preview.model.confidence_threshold ?? 0) * 100).toFixed(0)}%
            </span>
          )}
        </div>
        <div className="grid gap-4 p-5 md:grid-cols-2">
          <div>
            {!previewCameraOn ? (
              <Button variant="secondary" onClick={() => setPreviewCameraOn(true)}>
                <Camera className="h-4 w-4" /> Enable camera preview
              </Button>
            ) : (
              <>
                <WebcamCapture onCapture={runDetection} captureLabel={previewLoading ? 'Analyzing…' : 'Capture frame'} />
                <Button
                  variant="ghost"
                  className="mt-2"
                  onClick={() => {
                    setPreviewCameraOn(false)
                    setPreview(null)
                  }}
                >
                  <X className="h-4 w-4" /> Stop preview
                </Button>
              </>
            )}
          </div>
          <div className="flex min-h-44 items-center justify-center overflow-hidden rounded-xl bg-slate-950">
            {preview?.overlay_image ? (
              <img src={preview.overlay_image} alt="YOLOv8 detection overlay" className="max-h-72 w-full object-contain" />
            ) : (
              <p className="px-4 text-center text-xs text-slate-400">
                {previewLoading ? 'Running YOLOv8 inference…' : 'Detection overlay will appear here'}
              </p>
            )}
          </div>
        </div>
        {previewError && (
          <div className="mx-5 mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{previewError}</div>
        )}
        {preview && (
          <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            <p className="font-medium text-slate-700">
              {preview.summary.detection_count ?? 0} objects · {preview.summary.mobile_phone_count ?? 0} phones ·{' '}
              {preview.summary.person_count ?? 0} persons
            </p>
            <p className="mt-1">
              {preview.detections.slice(0, 8).map((d) => `${d.class_name} ${(d.confidence * 100).toFixed(0)}%`).join(' · ') ||
                'No objects detected'}
            </p>
          </div>
        )}
      </div>

      {/* Filter pills */}
      <div className="mb-4 flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f.label}
            onClick={() => setFilter(f.key)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-all ${
              filter === f.key
                ? 'bg-red-600 text-white shadow-md shadow-red-600/25'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-slate-300'
            }`}
          >
            {f.label}
            <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-xs ${filter === f.key ? 'bg-white/20' : 'bg-slate-100 text-slate-500'}`}>
              {counts[f.key || 'all']}
            </span>
          </button>
        ))}
      </div>

      {/* Event feed */}
      <div className="space-y-3">
        {filtered.length === 0 && (
          <EmptyState
            title={events.length === 0 ? 'No suspicious events' : 'No events in this filter'}
            message={events.length === 0 ? 'AI detections will appear here for review.' : 'Try a different filter.'}
          />
        )}
        {filtered.map((e) => {
          const sev = SEV_STYLE[e.severity] ?? SEV_STYLE.MEDIUM
          const TypeIcon = Object.entries(TYPE_ICONS).find(([k]) => e.event_type.toLowerCase().includes(k))?.[1] ?? ShieldAlert
          return (
            <div
              key={e.id}
              className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:shadow-md"
            >
              <div className={`absolute inset-y-0 left-0 w-1.5 ${sev.bar}`} />
              <div className="p-5 pl-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className={`mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50 ${sev.icon}`}>
                      <TypeIcon className="h-4.5 w-4.5" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold capitalize text-slate-900">{e.event_type.replace(/_/g, ' ')}</p>
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${sev.badge}`}>
                          {e.severity}
                        </span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${REVIEW_STYLE[e.review_status]}`}>
                          {e.review_status}
                        </span>
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {new Date(e.timestamp).toLocaleString()}
                        </span>
                        <span>confidence {(e.confidence * 100).toFixed(0)}%</span>
                        <span className="font-mono">attempt …{e.attempt_id.slice(-6)}</span>
                      </p>
                    </div>
                  </div>
                  {e.review_status === 'PENDING' && (
                    <div className="flex gap-2">
                      <Button variant="secondary" onClick={() => review(e, 'DISMISSED')}>
                        <CircleSlash className="h-4 w-4" /> Dismiss
                      </Button>
                      <Button onClick={() => review(e, 'CONFIRMED')}>
                        <CheckCircle2 className="h-4 w-4" /> Confirm
                      </Button>
                    </div>
                  )}
                </div>

                {e.metadata?.summary && (
                  <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    <span className="font-semibold text-slate-700">{e.metadata.model?.model_name ?? 'YOLOv8'}</span>
                    {' · '}{e.metadata.summary.detection_count ?? 0} objects · {e.metadata.summary.mobile_phone_count ?? 0} phones ·{' '}
                    {e.metadata.summary.person_count ?? 0} persons
                  </p>
                )}
                {e.metadata?.detections && e.metadata.detections.length > 0 && (
                  <p className="mt-2 text-xs text-slate-500">
                    {e.metadata.detections.slice(0, 5).map((d) => `${d.class_name} ${(d.confidence * 100).toFixed(0)}%`).join(' · ')}
                  </p>
                )}
                {(e.metadata?.deviation !== undefined || e.metadata?.yaw !== undefined || e.metadata?.gaze_status) && (
                  <p className="mt-2 text-xs text-slate-500">
                    {e.metadata.gaze_status ? `tracking: ${e.metadata.gaze_status}` : null}
                    {e.metadata.deviation !== undefined &&
                      ` gaze deviation ${e.metadata.deviation}${e.metadata.direction ? ` (${e.metadata.direction})` : ''}`}
                    {e.metadata.yaw !== undefined && e.metadata.yaw !== null && ` · head yaw ${e.metadata.yaw}°`}
                    {e.metadata.pitch !== undefined && e.metadata.pitch !== null && ` pitch ${e.metadata.pitch}°`}
                    {e.metadata.error ? ` · ${e.metadata.error}` : ''}
                  </p>
                )}
                {e.evidence_reference && <EvidenceImage eventId={e.id} />}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
