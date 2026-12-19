import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'
import { Button, Card, Input, PageHeader, Textarea } from '../../components/ui'
import type { User } from '../../types'
import type { Exam as ExamType } from '../../types/exam'

function toLocalInput(iso: string) {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function CreateExamination() {
  const navigate = useNavigate()
  const [students, setStudents] = useState<User[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    title: '',
    description: '',
    duration_minutes: 60,
    total_marks: 100,
    start_time: toLocalInput(new Date().toISOString()),
    end_time: toLocalInput(new Date(Date.now() + 7 * 86400000).toISOString()),
    negative_marking: 0,
    randomize_questions: false,
    randomize_options: false,
  })

  useEffect(() => {
    api.get<User[]>('/users/directory', { params: { role: 'student' } }).then((r) => setStudents(r.data)).catch(() => {})
  }, [])

  const toggle = (id: string) => {
    setSelected((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const payload = {
        ...form,
        start_time: new Date(form.start_time).toISOString(),
        end_time: new Date(form.end_time).toISOString(),
        assigned_student_ids: [...selected],
      }
      const res = await api.post<ExamType>('/exams', payload)
      navigate(`/faculty/exams/${res.data.id}/questions`)
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(detail ?? 'Failed to create examination')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <PageHeader title="Create examination" subtitle="Define the exam, schedule, and assigned students" />
      <form onSubmit={onSubmit} className="grid gap-6 lg:grid-cols-3">
        <Card className="space-y-4 lg:col-span-2">
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>}
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Title</label>
            <Input required minLength={3} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Description</label>
            <Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Duration (minutes)</label>
              <Input required type="number" min={1} max={720} value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Total marks</label>
              <Input required type="number" min={1} step="0.5" value={form.total_marks} onChange={(e) => setForm({ ...form, total_marks: Number(e.target.value) })} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Start time</label>
              <Input required type="datetime-local" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">End time</label>
              <Input required type="datetime-local" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Negative marking (per wrong MCQ)</label>
              <Input required type="number" min={0} step="0.25" value={form.negative_marking} onChange={(e) => setForm({ ...form, negative_marking: Number(e.target.value) })} />
            </div>
          </div>
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
              <input type="checkbox" checked={form.randomize_questions} onChange={(e) => setForm({ ...form, randomize_questions: e.target.checked })} className="h-4 w-4 rounded border-slate-300" />
              Randomize question order
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
              <input type="checkbox" checked={form.randomize_options} onChange={(e) => setForm({ ...form, randomize_options: e.target.checked })} className="h-4 w-4 rounded border-slate-300" />
              Randomize answer options
            </label>
          </div>
          <Button type="submit" disabled={submitting}>{submitting ? 'Creating…' : 'Create exam'}</Button>
        </Card>

        <Card>
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">Assign students ({selected.size})</h2>
          <div className="mt-3 max-h-96 space-y-1 overflow-y-auto">
            {students.length === 0 && <p className="text-sm text-slate-500">No students registered yet.</p>}
            {students.map((s) => (
              <label key={s.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">
                <input type="checkbox" checked={selected.has(s.id)} onChange={() => toggle(s.id)} className="h-4 w-4 rounded border-slate-300" />
                <span className="text-slate-700 dark:text-slate-300">{s.name}</span>
                <span className="ml-auto text-xs text-slate-400">{s.email}</span>
              </label>
            ))}
          </div>
        </Card>
      </form>
    </div>
  )
}
