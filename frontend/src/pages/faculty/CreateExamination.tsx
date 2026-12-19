import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CalendarClock,
  CheckSquare,
  ClipboardList,
  FileText,
  GraduationCap,
  Loader2,
  Minus,
  Search,
  Shuffle,
  Timer,
  Users,
} from 'lucide-react'
import api from '../../services/api'
import { Button, Card, Input, Textarea } from '../../components/ui'
import type { User } from '../../types'
import type { Exam as ExamType } from '../../types/exam'

function toLocalInput(iso: string) {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const labelCls = 'mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500'

export default function CreateExamination() {
  const navigate = useNavigate()
  const [students, setStudents] = useState<User[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [query, setQuery] = useState('')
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

  const filteredStudents = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return students
    return students.filter((s) => s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q))
  }, [students, query])

  const toggle = (id: string) => {
    setSelected((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAll = () => {
    setSelected((s) =>
      filteredStudents.every((st) => s.has(st.id))
        ? new Set([...s].filter((id) => !filteredStudents.some((st) => st.id === id)))
        : new Set([...s, ...filteredStudents.map((st) => st.id)]),
    )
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
    <div className="mx-auto max-w-6xl">
      <button
        onClick={() => navigate('/faculty/dashboard')}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" /> Back to dashboard
      </button>

      {/* Header */}
      <div className="mb-6 flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-violet-600 text-white shadow-lg shadow-primary-600/30">
          <ClipboardList className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Create examination</h1>
          <p className="text-sm text-slate-500">Define the exam, schedule, integrity options, and assigned students</p>
        </div>
      </div>

      <form onSubmit={onSubmit} className="grid gap-6 lg:grid-cols-3">
        {/* Main form */}
        <div className="space-y-6 lg:col-span-2">
          {/* Details */}
          <Card tone="primary" className="p-6">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <FileText className="h-4 w-4 text-primary-600" /> Exam details
            </h2>
            {error && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                {error}
              </div>
            )}
            <div className="mt-5 space-y-4">
              <div>
                <label className={labelCls}>Title</label>
                <Input required minLength={3} placeholder="e.g. Midterm Physics — Section A" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Description</label>
                <Textarea rows={3} placeholder="Instructions shown to students before the exam…" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
            </div>
          </Card>

          {/* Schedule & marking */}
          <Card tone="violet" className="p-6">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <CalendarClock className="h-4 w-4 text-violet-600" /> Schedule &amp; marking
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>
                  <span className="flex items-center gap-1"><Timer className="h-3 w-3" /> Duration (minutes)</span>
                </label>
                <Input required type="number" min={1} max={720} value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })} />
              </div>
              <div>
                <label className={labelCls}>
                  <span className="flex items-center gap-1"><Award className="h-3 w-3" /> Total marks</span>
                </label>
                <Input required type="number" min={1} step="0.5" value={form.total_marks} onChange={(e) => setForm({ ...form, total_marks: Number(e.target.value) })} />
              </div>
              <div>
                <label className={labelCls}>Opens at</label>
                <Input required type="datetime-local" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Closes at</label>
                <Input required type="datetime-local" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>
                  <span className="flex items-center gap-1"><Minus className="h-3 w-3" /> Negative marking (per wrong MCQ)</span>
                </label>
                <Input required type="number" min={0} step="0.25" value={form.negative_marking} onChange={(e) => setForm({ ...form, negative_marking: Number(e.target.value) })} className="sm:w-48" />
                <p className="mt-1 text-xs text-slate-400">Set 0 to disable negative marking.</p>
              </div>
            </div>
          </Card>

          {/* Integrity options */}
          <Card tone="emerald" className="p-6">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Shuffle className="h-4 w-4 text-emerald-600" /> Integrity options
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                { key: 'randomize_questions', label: 'Randomize question order', desc: 'Each student sees questions in a different sequence.' },
                { key: 'randomize_options', label: 'Randomize answer options', desc: 'MCQ options are shuffled per student (mapped back for scoring).' },
              ].map((opt) => (
                <label
                  key={opt.key}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-all ${
                    form[opt.key as 'randomize_questions' | 'randomize_options']
                      ? 'border-primary-300 bg-primary-50/60'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={form[opt.key as 'randomize_questions' | 'randomize_options']}
                    onChange={(e) => setForm({ ...form, [opt.key]: e.target.checked })}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-slate-900">{opt.label}</span>
                    <span className="mt-0.5 block text-xs text-slate-500">{opt.desc}</span>
                  </span>
                </label>
              ))}
            </div>
          </Card>

          {/* Submit */}
          <div className="flex items-center justify-between rounded-2xl border border-primary-200 bg-gradient-to-r from-primary-50/70 to-violet-50/70 p-4">
            <p className="text-sm text-slate-500">
              {selected.size > 0 ? `${selected.size} student${selected.size === 1 ? '' : 's'} assigned` : 'No students assigned yet'}
            </p>
            <Button type="submit" disabled={submitting} className="px-6">
              {submitting ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Creating…</>
              ) : (
                <>Create exam <ArrowRight className="h-4 w-4" /></>
              )}
            </Button>
          </div>
        </div>

        {/* Student assignment */}
        <Card tone="cyan" className="h-fit border-cyan-200 p-0 lg:sticky lg:top-24">
          <div className="border-b border-slate-100 p-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Users className="h-4 w-4 text-primary-600" /> Assign students
              </h2>
              <span className="rounded-full bg-primary-100 px-2.5 py-1 text-xs font-bold text-primary-700">
                {selected.size}
              </span>
            </div>
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search students…"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm shadow-sm transition-all focus:border-primary-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-primary-500/15"
              />
            </div>
            <button
              type="button"
              onClick={toggleAll}
              className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-primary-700 hover:text-primary-800"
            >
              <CheckSquare className="h-3.5 w-3.5" />
              {filteredStudents.every((st) => selected.has(st.id)) && filteredStudents.length > 0 ? 'Deselect all' : 'Select all'}
            </button>
          </div>
          <div className="max-h-[28rem] space-y-1 overflow-y-auto p-2">
            {filteredStudents.length === 0 && (
              <p className="px-2 py-6 text-center text-sm text-slate-500">
                {students.length === 0 ? 'No students registered yet.' : 'No students match your search.'}
              </p>
            )}
            {filteredStudents.map((s) => {
              const checked = selected.has(s.id)
              return (
                <label
                  key={s.id}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${
                    checked ? 'bg-primary-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <input type="checkbox" checked={checked} onChange={() => toggle(s.id)} className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500" />
                  <span className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold ${
                    checked ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {s.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate text-sm font-medium ${checked ? 'text-primary-800' : 'text-slate-700'}`}>{s.name}</span>
                    <span className="block truncate text-xs text-slate-400">{s.email}</span>
                  </span>
                </label>
              )
            })}
          </div>
          <div className="border-t border-slate-100 p-3 text-center text-xs text-slate-400">
            <GraduationCap className="mr-1 inline h-3.5 w-3.5" />
            Only registered students can be assigned
          </div>
        </Card>
      </form>
    </div>
  )
}
