import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import api from '../../services/api'
import { Button, Card, EmptyState, Input, PageHeader, Textarea } from '../../components/ui'
import type { Exam as ExamType, Question } from '../../types/exam'

export default function ManageQuestions() {
  const { examId } = useParams()
  const navigate = useNavigate()
  const [exams, setExams] = useState<ExamType[]>([])
  const [exam, setExam] = useState<ExamType | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    type: 'mcq' as 'mcq' | 'descriptive',
    text: '',
    marks: 1,
    order: 0,
    correct_option_index: 0,
    options: ['', ''],
  })

  const loadExams = useCallback(() => {
    api.get<ExamType[]>('/exams').then((r) => setExams(r.data)).catch(() => {})
  }, [])

  const loadQuestions = useCallback((id: string) => {
    api.get<Question[]>(`/exams/${id}/questions`).then((r) => {
      const sorted = [...r.data].sort((a, b) => a.order - b.order)
      setQuestions(sorted)
      setForm((f) => ({ ...f, order: sorted.length + 1 }))
    }).catch(() => {})
  }, [])

  useEffect(() => {
    loadExams()
  }, [loadExams])

  useEffect(() => {
    if (!examId) return
    api.get<ExamType>(`/exams/${examId}`).then((r) => setExam(r.data)).catch(() => setError('Exam not found'))
    loadQuestions(examId)
  }, [examId, loadQuestions])

  const pickExam = (id: string) => navigate(`/faculty/exams/${id}/questions`)

  const addOption = () => setForm((f) => ({ ...f, options: [...f.options, ''] }))
  const setOption = (i: number, v: string) =>
    setForm((f) => ({ ...f, options: f.options.map((o, j) => (j === i ? v : o)) }))

  const onAdd = async (e: FormEvent) => {
    e.preventDefault()
    if (!exam) return
    setError(null)
    try {
      const payload =
        form.type === 'mcq'
          ? {
              type: 'mcq',
              text: form.text,
              marks: form.marks,
              order: form.order,
              options: form.options.filter((o) => o.trim()),
              correct_option_index: form.correct_option_index,
            }
          : { type: 'descriptive', text: form.text, marks: form.marks, order: form.order }
      await api.post(`/exams/${exam.id}/questions`, payload)
      setForm({ type: 'mcq', text: '', marks: 1, order: questions.length + 2, correct_option_index: 0, options: ['', ''] })
      setShowForm(false)
      loadQuestions(exam.id)
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(detail ?? 'Failed to add question')
    }
  }

  const remove = async (q: Question) => {
    await api.delete(`/exams/questions/${q.id}`)
    if (exam) loadQuestions(exam.id)
  }

  return (
    <div>
      <PageHeader
        title={exam ? `Questions — ${exam.title}` : 'Manage questions'}
        subtitle={exam ? `${questions.length} questions · ${exam.status}` : 'Select an exam to manage its questions'}
        action={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => navigate('/faculty/exams/new')}>
              <Plus className="h-4 w-4" /> New exam
            </Button>
            {exam && (
              <Button onClick={() => setShowForm((s) => !s)}>
                <Plus className="h-4 w-4" /> Add question
              </Button>
            )}
          </div>
        }
      />

      {!exam ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {exams.map((e) => (
            <Card key={e.id} className="cursor-pointer transition-shadow hover:shadow-md" >
              <button className="w-full text-left" onClick={() => pickExam(e.id)}>
                <div className="flex items-start justify-between">
                  <h3 className="font-semibold text-slate-900 dark:text-slate-100">{e.title}</h3>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${e.status === 'published' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{e.status}</span>
                </div>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  {e.question_ids.length} questions · {e.duration_minutes} min · {e.total_marks} marks
                </p>
              </button>
            </Card>
          ))}
          {exams.length === 0 && <EmptyState title="No exams yet" message="Create your first examination to add questions." />}
        </div>
      ) : (
        <>
          <button onClick={() => navigate('/faculty/questions')} className="mb-4 inline-flex items-center gap-1 text-sm text-primary-700 hover:underline dark:text-primary-400">
            <ArrowLeft className="h-4 w-4" /> All exams
          </button>

          {showForm && (
            <Card className="mb-6">
              <form onSubmit={onAdd} className="space-y-4">
                {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>}
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                    <input type="radio" checked={form.type === 'mcq'} onChange={() => setForm({ ...form, type: 'mcq' })} /> MCQ
                  </label>
                  <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                    <input type="radio" checked={form.type === 'descriptive'} onChange={() => setForm({ ...form, type: 'descriptive' })} /> Descriptive
                  </label>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Question text</label>
                  <Textarea required rows={2} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} />
                </div>
                {form.type === 'mcq' && (
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Options (select the correct one)</label>
                    <div className="space-y-2">
                      {form.options.map((opt, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <input type="radio" name="correct" checked={form.correct_option_index === i} onChange={() => setForm({ ...form, correct_option_index: i })} />
                          <Input required value={opt} onChange={(e) => setOption(i, e.target.value)} placeholder={`Option ${i + 1}`} />
                          {form.options.length > 2 && (
                            <button type="button" onClick={() => setForm((f) => ({ ...f, options: f.options.filter((_, j) => j !== i) }))} className="text-slate-400 hover:text-red-500">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    <Button type="button" variant="secondary" className="mt-2" onClick={addOption}>+ Add option</Button>
                  </div>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Marks</label>
                    <Input required type="number" min={0.5} step="0.5" value={form.marks} onChange={(e) => setForm({ ...form, marks: Number(e.target.value) })} />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Order</label>
                    <Input required type="number" min={1} value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} />
                  </div>
                </div>
                <Button type="submit">Add question</Button>
              </form>
            </Card>
          )}

          <div className="space-y-3">
            {questions.length === 0 && <EmptyState title="No questions yet" message="Add MCQ or descriptive questions to this exam." />}
            {questions.map((q, i) => (
              <Card key={q.id} className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium uppercase text-slate-400">Q{i + 1} · {q.type} · {q.marks} marks</p>
                  <p className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">{q.text}</p>
                  {q.type === 'mcq' && q.options && (
                    <ul className="mt-2 space-y-1 text-sm text-slate-600 dark:text-slate-400">
                      {q.options.map((o, j) => (
                        <li key={j} className={j === q.correct_option_index ? 'font-medium text-emerald-600' : ''}>
                          {String.fromCharCode(65 + j)}. {o} {j === q.correct_option_index && '✓'}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <button onClick={() => remove(q)} className="text-slate-400 hover:text-red-500" aria-label="Delete question">
                  <Trash2 className="h-4 w-4" />
                </button>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
