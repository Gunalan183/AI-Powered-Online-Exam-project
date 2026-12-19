import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import api from '../../services/api'
import { BadgeCheck, Camera, Fingerprint, Mail, ShieldCheck, Trash2, UserRound } from 'lucide-react'

export default function StudentProfile() {
  const { user } = useAuth()
  const [faceRegistered, setFaceRegistered] = useState<boolean | null>(null)
  const [consentGranted, setConsentGranted] = useState<boolean | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const refresh = () => {
    api.get('/face/status').then((r) => setFaceRegistered(!!r.data)).catch(() => setFaceRegistered(false))
    api
      .get<{ consent_type: string; granted: boolean }[]>('/consent/status')
      .then((r) => setConsentGranted(r.data.some((c) => c.consent_type === 'webcam_biometric' && c.granted)))
      .catch(() => setConsentGranted(false))
  }

  useEffect(refresh, [])

  const deleteFaceData = async () => {
    if (!window.confirm('Delete your enrolled face data? You will need to register again before your next exam.')) return
    await api.delete('/face/profile').catch(() => {})
    setNotice('Face data deleted.')
    refresh()
  }

  const revokeConsent = async () => {
    if (!window.confirm('Revoke webcam/biometric consent? You will not be able to start new exams until you consent again.')) return
    await api.delete('/consent').catch(() => {})
    setNotice('Consent revoked.')
    refresh()
  }

  const initials = user?.name
    ?.split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() ?? 'U'

  const statusPill = (ok: boolean | null, okText: string, badText: string) => {
    if (ok === null) return <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-400 dark:bg-slate-800">Checking…</span>
    return ok ? (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20 dark:bg-emerald-950/60 dark:text-emerald-300">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> {okText}
      </span>
    ) : (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500 ring-1 ring-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700">
        <span className="h-1.5 w-1.5 rounded-full bg-slate-400" /> {badText}
      </span>
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Profile hero */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="h-28 bg-gradient-to-r from-primary-600 via-violet-600 to-cyan-500 sm:h-32" />
        <div className="pointer-events-none absolute -right-10 top-6 h-32 w-32 rounded-full bg-white/20 blur-2xl" />
        <div className="relative px-6 pb-6 sm:px-8">
          <div className="-mt-12 flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-violet-600 text-2xl font-bold text-white shadow-xl shadow-primary-600/30 ring-4 ring-white dark:ring-slate-900">
                {initials}
              </div>
              <div className="pb-1">
                <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">{user?.name}</h1>
                <p className="mt-0.5 flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
                  <Mail className="h-3.5 w-3.5" /> {user?.email}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 pb-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold capitalize text-primary-700 ring-1 ring-primary-600/20 dark:bg-primary-950/60 dark:text-primary-300">
                <UserRound className="h-3.5 w-3.5" /> {user?.role}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold capitalize text-emerald-700 ring-1 ring-emerald-600/20 dark:bg-emerald-950/60 dark:text-emerald-300">
                <BadgeCheck className="h-3.5 w-3.5" /> {user?.account_status}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Account details */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <UserRound className="h-4 w-4 text-primary-600 dark:text-primary-400" />
            Account details
          </h2>
          <dl className="mt-5 space-y-4">
            {[
              { label: 'Full name', value: user?.name },
              { label: 'Email address', value: user?.email },
              { label: 'Role', value: user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : '' },
              { label: 'Account status', value: user?.account_status ? user.account_status.charAt(0).toUpperCase() + user.account_status.slice(1) : '' },
              { label: 'User ID', value: user?.id ? `${user.id.slice(0, 8)}…${user.id.slice(-6)}` : '' },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between border-b border-slate-100 pb-3 last:border-0 last:pb-0 dark:border-slate-800">
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">{row.label}</dt>
                <dd className="text-sm font-medium text-slate-900 dark:text-slate-100">{row.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Privacy & biometric data */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            Privacy &amp; biometric data
          </h2>

          <div className="mt-5 space-y-3">
            <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 text-primary-600 dark:bg-primary-950/60 dark:text-primary-400">
                  <Fingerprint className="h-4.5 w-4.5" />
                </span>
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Face profile</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Encrypted embeddings for exam verification</p>
                </div>
              </div>
              {statusPill(faceRegistered, 'Enrolled', 'Not enrolled')}
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400">
                  <Camera className="h-4.5 w-4.5" />
                </span>
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Proctoring consent</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Webcam &amp; biometric monitoring consent</p>
                </div>
              </div>
              {statusPill(consentGranted, 'Granted', 'Not granted')}
            </div>
          </div>

          {notice && (
            <p className="mt-4 flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <BadgeCheck className="h-3.5 w-3.5" /> {notice}
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              onClick={deleteFaceData}
              disabled={!faceRegistered}
              className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/70"
            >
              <Trash2 className="h-4 w-4" /> Delete face data
            </button>
            <button
              onClick={revokeConsent}
              disabled={!consentGranted}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-700 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/70"
            >
              <ShieldCheck className="h-4 w-4" /> Revoke consent
            </button>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-slate-400">
            Deleting face data removes your encrypted embeddings. Suspicious-event evidence images are retained
            for faculty review; contact your faculty to dispute any flags.
          </p>
        </section>
      </div>
    </div>
  )
}
