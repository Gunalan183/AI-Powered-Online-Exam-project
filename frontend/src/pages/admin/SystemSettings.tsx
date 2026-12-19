import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  Bell,
  BookOpenCheck,
  Database,
  FileWarning,
  GraduationCap,
  Loader2,
  MonitorCog,
  RotateCcw,
  Save,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
} from 'lucide-react'
import api from '../../services/api'

interface PlatformSettings {
  trust_cooldown_seconds: number
  risk_thresholds: { moderate_min: number; low_min: number }
  penalty_weights: Record<string, number>
  disabled_event_types: string[]
  known_event_types: string[]
  defaults: {
    penalty_weights: Record<string, number>
    risk_thresholds: { moderate_min: number; low_min: number }
  }
  updated_at: string | null
  updated_by: string | null
  system: {
    app_name: string
    database: string
    users: number
    exams: number
    attempts: number
    events: number
  }
}

const EVENT_LABELS: Record<string, string> = {
  MOBILE_PHONE_DETECTED: 'Mobile phone detected',
  MULTIPLE_FACES_DETECTED: 'Multiple faces',
  MULTIPLE_PERSONS_DETECTED: 'Multiple persons',
  FACE_IDENTITY_MISMATCH: 'Face identity mismatch',
  REPEATED_GAZE_DEVIATION: 'Repeated gaze deviation',
  EXCESSIVE_HEAD_TURN: 'Excessive head turn',
  REPEATED_HEAD_MOVEMENT: 'Repeated head movement',
  LANDMARK_TRACKING_FAILURE: 'Landmark tracking failure',
  BROWSER_TAB_SWITCH: 'Browser tab switch',
  FACE_DISAPPEARED: 'Face disappeared',
  FACE_NOT_VISIBLE: 'Face not visible',
}

const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm transition-all focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-500/15'

function label(etype: string) {
  return EVENT_LABELS[etype] ?? etype.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
}

export default function SystemSettings() {
  const [data, setData] = useState<PlatformSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  // Editable state
  const [cooldown, setCooldown] = useState(60)
  const [moderateMin, setModerateMin] = useState(50)
  const [lowMin, setLowMin] = useState(80)
  const [weights, setWeights] = useState<Record<string, number>>({})
  const [disabled, setDisabled] = useState<Set<string>>(new Set())

  useEffect(() => {
    api.get<PlatformSettings>('/settings')
      .then((r) => {
        setData(r.data)
        setCooldown(r.data.trust_cooldown_seconds)
        setModerateMin(r.data.risk_thresholds.moderate_min)
        setLowMin(r.data.risk_thresholds.low_min)
        setWeights(r.data.penalty_weights)
        setDisabled(new Set(r.data.disabled_event_types))
      })
      .catch((e) => setError(e.response?.data?.detail ?? e.message))
      .finally(() => setLoading(false))
  }, [])

  const eventTypes = useMemo(
    () => data?.known_event_types ?? Object.keys(weights),
    [data, weights],
  )

  const toggleEvent = (etype: string) => {
    setDisabled((prev) => {
      const next = new Set(prev)
      if (next.has(etype)) next.delete(etype)
      else next.add(etype)
      return next
    })
    setSaved(false)
  }

  const save = async () => {
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      const r = await api.put<PlatformSettings>('/settings', {
        trust_cooldown_seconds: cooldown,
        risk_thresholds: { moderate_min: moderateMin, low_min: lowMin },
        penalty_weights: weights,
        disabled_event_types: [...disabled],
      })
      setData(r.data)
      setSaved(true)
    } catch (e: any) {
      setError(e.response?.data?.detail ?? e.message)
    } finally {
      setSaving(false)
    }
  }

  const reset = async () => {
    if (!window.confirm('Reset all settings to environment defaults?')) return
    setSaving(true)
    setError(null)
    try {
      const r = await api.delete<PlatformSettings>('/settings')
      setData(r.data)
      setCooldown(r.data.trust_cooldown_seconds)
      setModerateMin(r.data.risk_thresholds.moderate_min)
      setLowMin(r.data.risk_thresholds.low_min)
      setWeights(r.data.penalty_weights)
      setDisabled(new Set(r.data.disabled_event_types))
      setSaved(true)
    } catch (e: any) {
      setError(e.response?.data?.detail ?? e.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-400">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-600 to-slate-800 text-white shadow-lg shadow-slate-600/30">
            <Settings2 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">System settings</h1>
            <p className="text-sm text-slate-500">
              Trust engine, detection toggles and platform configuration
              {data?.updated_at && (
                <span className="ml-2 text-xs text-slate-400">
                  · last saved {new Date(data.updated_at).toLocaleString()}
                  {data.updated_by ? ` by ${data.updated_by}` : ''}
                </span>
              )}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={reset}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition-all hover:bg-slate-50 disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" /> Reset defaults
          </button>
          <button
            onClick={save}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary-600/25 transition-all hover:shadow-xl disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saved ? 'Saved' : 'Save changes'}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>
      )}
      {saved && !error && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          Settings saved — they apply to new trust-score calculations and event ingestion immediately.
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Left column: trust engine */}
        <div className="space-y-4 lg:col-span-2">
          {/* Trust score engine */}
          <section className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm">
            <header className="flex items-center gap-3 border-b border-emerald-100 bg-emerald-50/60 px-5 py-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900">Trust score engine</h2>
                <p className="text-xs text-slate-500">Cooldown aggregation and risk buckets</p>
              </div>
            </header>
            <div className="grid gap-4 p-5 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Cooldown (seconds)
                </label>
                <input
                  type="number"
                  min={0}
                  max={3600}
                  value={cooldown}
                  onChange={(e) => { setCooldown(Number(e.target.value)); setSaved(false) }}
                  className={inputCls}
                />
                <p className="mt-1 text-[11px] text-slate-400">Repeat events of the same type within this window don't deduct again.</p>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Moderate risk ≥
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={moderateMin}
                  onChange={(e) => { setModerateMin(Number(e.target.value)); setSaved(false) }}
                  className={inputCls}
                />
                <p className="mt-1 text-[11px] text-slate-400">Scores at or above this are MODERATE.</p>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Low risk ≥
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={lowMin}
                  onChange={(e) => { setLowMin(Number(e.target.value)); setSaved(false) }}
                  className={inputCls}
                />
                <p className="mt-1 text-[11px] text-slate-400">Scores at or above this are LOW.</p>
              </div>
            </div>
          </section>

          {/* Penalty weights */}
          <section className="overflow-hidden rounded-2xl border border-rose-200 bg-white shadow-sm">
            <header className="flex items-center gap-3 border-b border-rose-100 bg-rose-50/60 px-5 py-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                <SlidersHorizontal className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900">Penalty weights</h2>
                <p className="text-xs text-slate-500">Points deducted per validated event (0–100)</p>
              </div>
            </header>
            <div className="grid gap-3 p-5 sm:grid-cols-2">
              {eventTypes.map((etype) => (
                <div
                  key={etype}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors ${
                    disabled.has(etype)
                      ? 'border-slate-200 bg-slate-50 opacity-60'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-700">{label(etype)}</p>
                    <p className="font-mono text-[10px] text-slate-400">{etype}</p>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    disabled={disabled.has(etype)}
                    value={weights[etype] ?? 0}
                    onChange={(e) => {
                      setWeights((w) => ({ ...w, [etype]: Number(e.target.value) }))
                      setSaved(false)
                    }}
                    className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-center text-sm font-semibold focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/15 disabled:bg-slate-100"
                  />
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right column: toggles + system info */}
        <div className="space-y-4">
          {/* Detection toggles */}
          <section className="overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-sm">
            <header className="flex items-center gap-3 border-b border-amber-100 bg-amber-50/60 px-5 py-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                <MonitorCog className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900">Detection toggles</h2>
                <p className="text-xs text-slate-500">Disabled types are not recorded</p>
              </div>
            </header>
            <ul className="divide-y divide-slate-100">
              {eventTypes.map((etype) => {
                const on = !disabled.has(etype)
                return (
                  <li key={etype} className="flex items-center justify-between gap-3 px-5 py-2.5">
                    <div className="min-w-0">
                      <p className={`truncate text-sm font-medium ${on ? 'text-slate-700' : 'text-slate-400 line-through'}`}>
                        {label(etype)}
                      </p>
                      <p className="font-mono text-[10px] text-slate-400">{etype}</p>
                    </div>
                    <button
                      onClick={() => toggleEvent(etype)}
                      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? 'bg-emerald-500' : 'bg-slate-300'}`}
                      aria-pressed={on}
                    >
                      <span
                        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`}
                      />
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>

          {/* System info */}
          <section className="overflow-hidden rounded-2xl border border-primary-200 bg-white shadow-sm">
            <header className="flex items-center gap-3 border-b border-primary-100 bg-primary-50/60 px-5 py-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-100 text-primary-600">
                <Activity className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900">System status</h2>
                <p className="text-xs text-slate-500">Live platform snapshot</p>
              </div>
            </header>
            <div className="space-y-2.5 p-5 text-sm">
              <InfoRow Icon={Database} label="Database" value={data?.system.database ?? '—'} ok={data?.system.database === 'connected'} />
              <InfoRow Icon={UserCheck} label="Users" value={String(data?.system.users ?? '—')} />
              <InfoRow Icon={GraduationCap} label="Exams" value={String(data?.system.exams ?? '—')} />
              <InfoRow Icon={BookOpenCheck} label="Attempts" value={String(data?.system.attempts ?? '—')} />
              <InfoRow Icon={Bell} label="Events recorded" value={String(data?.system.events ?? '—')} />
            </div>
            <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-3">
              <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <FileWarning className="h-3.5 w-3.5" />
                Trust scores are a monitoring indicator, not proof of misconduct.
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

function InfoRow({ Icon, label, value, ok }: { Icon: any; label: string; value: string; ok?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="flex items-center gap-2 text-slate-500">
        <Icon className="h-4 w-4 text-slate-400" /> {label}
      </span>
      <span className={`font-semibold ${ok === false ? 'text-red-600' : 'text-slate-800'}`}>
        {ok === true ? 'Connected' : value}
      </span>
    </div>
  )
}
