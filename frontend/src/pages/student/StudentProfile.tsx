import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import api from '../../services/api'
import { Button, Card, PageHeader } from '../../components/ui'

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

  return (
    <div>
      <PageHeader title="Profile" subtitle="Your account information and privacy settings" />
      <Card className="max-w-xl">
        <dl className="space-y-4 text-sm">
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Name</dt>
            <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">{user?.name}</dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Email</dt>
            <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">{user?.email}</dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Role</dt>
            <dd className="mt-1 font-medium capitalize text-slate-900 dark:text-slate-100">{user?.role}</dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Account status</dt>
            <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">{user?.account_status}</dd>
          </div>
        </dl>
      </Card>

      <Card className="mt-6 max-w-xl">
        <h2 className="font-semibold text-slate-900 dark:text-slate-100">Privacy &amp; biometric data</h2>
        <dl className="mt-3 space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-slate-500 dark:text-slate-400">Face profile</dt>
            <dd className="font-medium text-slate-900 dark:text-slate-100">
              {faceRegistered === null ? '…' : faceRegistered ? 'Enrolled' : 'Not enrolled'}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-slate-500 dark:text-slate-400">Proctoring consent</dt>
            <dd className="font-medium text-slate-900 dark:text-slate-100">
              {consentGranted === null ? '…' : consentGranted ? 'Granted' : 'Not granted'}
            </dd>
          </div>
        </dl>
        {notice && <p className="mt-3 text-xs text-emerald-600">{notice}</p>}
        <div className="mt-4 flex gap-3">
          <Button variant="secondary" onClick={deleteFaceData} disabled={!faceRegistered}>
            Delete face data
          </Button>
          <Button variant="secondary" onClick={revokeConsent} disabled={!consentGranted}>
            Revoke consent
          </Button>
        </div>
        <p className="mt-3 text-xs text-slate-400">
          Deleting face data removes your encrypted embeddings. Suspicious-event evidence images are retained for
          faculty review; contact your faculty to dispute any flags.
        </p>
      </Card>
    </div>
  )
}
