import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  FileQuestion,
  FileUp,
  ListChecks,
  Loader2,
  Plus,
  Trash2,
  X,
  type LucideIcon,
} from 'lucide-react'
import api from '../../services/api'
import { Button, Card, EmptyState, Input, Textarea } from '../../components/ui'
import { parseQuestionBlocks, QUESTION_IMPORT_TEMPLATE, type ParsedQuestion } from '../../utils/questionImport'
import type { Exam as ExamType, Question } from '../../types/exam'

// Rotating colorful palette for question numbering
const Q_COLORS = [
  { badge: 'bg-primary-100 text-primary-700', bar: 'from-primary-500 to-blue-500' },
  { badge: 'bg-violet-100 text-violet-700', bar: 'from-violet-500 to-purple-500' },
  { badge: 'bg-emerald-100 text-emerald-700', bar: 'from-emerald-500 to-teal-500' },
  { badge: 'bg-amber-100 text-amber-700', bar: 'from-amber-500 to-orange-500' },
  { badge: 'bg-cyan-100 text-cyan-700', bar: 'from-cyan-500 to-sky-500' },
  { badge: 'bg-rose-100 text-rose-700', bar: 'from-rose-500 to-pink-500' },
]

const TYPE_STYLE: Record<string, { label: string; cls: string; Icon: LucideIcon }> = {
  mcq: { label: 'MCQ', cls: 'bg-violet-100 text-violet-700 ring-violet-200', Icon: ListChecks },
  descriptive: { label: 'Descriptive', cls: 'bg-amber-100 text-amber-700 ring-amber-200', Icon: FileQuestion },
}

const labelCls = 'mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500'

export default function ManageQuestions() {
  const { examId } = useParams()
  const navigate = useNavigate()
  const [exams, setExams] = useState<ExamType[]>([])
  const [exam, setExam] = useState<ExamType | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [importText, setImportText] = useState('')
  const [parsed, setParsed] = useState<ParsedQuestion[] | null>(null)
  const [parseErrors, setParseErrors] = useState<string[]>([])
  const [importing, setImporting] = useState(false)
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
    if (!examId) {
      setExam(null)
      setQuestions([])
      setError(null)
      setShowForm(false)
      setShowImport(false)
      setParsed(null)
      setParseErrors([])
      return
    }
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

  const runParse = () => {
    const result = parseQuestionBlocks(importText)
    setParsed(result.questions)
    setParseErrors(result.errors)
  }

  const importQuestions = async () => {
    if (!exam || !parsed?.length) return
    setImporting(true)
    setError(null)
    try {
      const startOrder = questions.length + 1
      for (let i = 0; i < parsed.length; i++) {
        const p = parsed[i]
        const payload =
          p.type === 'mcq'
            ? {
                type: 'mcq',
                text: p.text,
                marks: p.marks,
                order: startOrder + i,
                options: p.options,
                correct_option_index: p.correct_option_index,
              }
            : { type: 'descriptive', text: p.text, marks: p.marks, order: startOrder + i }
        await api.post(`/exams/${exam.id}/questions`, payload)
      }
      setShowImport(false)
      setImportText('')
      setParsed(null)
      setParseErrors([])
      loadQuestions(exam.id)
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(detail ?? 'Failed to import questions')
    } finally {
      setImporting(false)
    }
  }

  const mcqCount = questions.filter((q) => q.type === 'mcq').length
  const descCount = questions.length - mcqCount
  const totalMarks = questions.reduce((s, q) => s + q.marks, 0)

  return (
    <div className="mx-auto max-w-4xl">
      {!exam ? (
        <>
          {/* Header */}
          <div className="mb-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white shadow-lg shadow-violet-600/30">
              <FileQuestion className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">Manage questions</h1>
              <p className="text-sm text-slate-500">Select an examination to add or edit its question bank</p>
            </div>
          </div>

          {exams.length === 0 ? (
            <EmptyState title="No exams yet" message="Create your first examination to add questions." />
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-slate-800 text-xs font-semibold uppercase tracking-wider text-white">
                    <th className="px-5 py-3.5">Examination</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-center">Questions</th>
                    <th className="px-5 py-3.5 text-center">Duration</th>
                    <th className="px-5 py-3.5 text-center">Marks</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {exams.map((e, i) => {
                    const c = Q_COLORS[i % Q_COLORS.length]
                    const statusCls =
                      e.status === 'published'
                        ? 'bg-emerald-100 text-emerald-700 ring-emerald-200'
                        : e.status === 'draft'
                          ? 'bg-amber-100 text-amber-700 ring-amber-200'
                          : 'bg-slate-100 text-slate-600 ring-slate-200'
                    return (
                      <tr key={e.id} className={`group transition-colors hover:bg-primary-50/50 ${i % 2 === 1 ? 'bg-slate-50/60' : ''}`}>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${c.bar} text-xs font-bold text-white shadow-sm`}>
                              {e.title.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
                            </span>
                            <span className="font-semibold text-slate-900 group-hover:text-primary-700">{e.title}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ${statusCls}`}>{e.status}</span>
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${c.badge}`}>
                            <ListChecks className="h-3.5 w-3.5" /> {e.question_ids.length}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <span className="inline-flex items-center gap-1 rounded-full bg-cyan-50 px-2.5 py-1 text-xs font-bold text-cyan-700 ring-1 ring-cyan-200">
                            <Clock className="h-3.5 w-3.5" /> {e.duration_minutes} min
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                            <Award className="h-3.5 w-3.5" /> {e.total_marks}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <Button variant="primary" className="px-3 py-1.5 text-xs" onClick={() => pickExam(e.id)}>
                            <FileQuestion className="h-3.5 w-3.5" /> Edit questions
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        <>
          {/* Back + header */}
          <button
            onClick={() => {
              if (window.history.state?.idx > 0) navigate(-1)
              else navigate('/faculty/questions')
            }}
            className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>

          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-violet-600 text-white shadow-lg shadow-primary-600/30">
                <FileQuestion className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900">{exam.title}</h1>
                <p className="text-sm text-slate-500 capitalize">{exam.status}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => navigate('/faculty/exams/new')}>
                <Plus className="h-4 w-4" /> New exam
              </Button>
              <Button variant="secondary" onClick={() => setShowImport((s) => !s)}>
                <FileUp className="h-4 w-4" /> Bulk import
              </Button>
              <Button onClick={() => setShowForm((s) => !s)}>
                <Plus className="h-4 w-4" /> Add question
              </Button>
            </div>
          </div>

          {/* Stats strip */}
          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Total questions', value: questions.length, cls: 'text-primary-600' },
              { label: 'MCQ', value: mcqCount, cls: 'text-violet-600' },
              { label: 'Descriptive', value: descCount, cls: 'text-amber-600' },
              { label: 'Total marks', value: totalMarks, cls: 'text-emerald-600' },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className={`text-2xl font-bold ${s.cls}`}>{s.value}</p>
                <p className="mt-0.5 text-xs font-medium text-slate-500">{s.label}</p>
              </div>
            ))}
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>
          )}

          {/* Add-question form */}
          {showForm && (
            <Card tone="primary" className="mb-6 p-6">
              <h2 className="text-sm font-semibold text-slate-900">New question</h2>
              <form onSubmit={onAdd} className="mt-4 space-y-4">
                {/* Type selector as colored pills */}
                <div className="flex gap-2">
                  {(['mcq', 'descriptive'] as const).map((t) => {
                    const ts = TYPE_STYLE[t]
                    const active = form.type === t
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setForm({ ...form, type: t })}
                        className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold ring-1 transition-all ${
                          active ? `${ts.cls} ring-2` : 'bg-white text-slate-500 ring-slate-200 hover:ring-slate-300'
                        }`}
                      >
                        <ts.Icon className="h-4 w-4" /> {ts.label}
                      </button>
                    )
                  })}
                </div>

                <div>
                  <label className={labelCls}>Question text</label>
                  <Textarea required rows={2} placeholder="Type the question…" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} />
                </div>

                {form.type === 'mcq' && (
                  <div>
                    <label className={labelCls}>Options — click a radio to mark the correct answer</label>
                    <div className="space-y-2">
                      {form.options.map((opt, i) => {
                        const isCorrect = form.correct_option_index === i
                        return (
                          <div
                            key={i}
                            className={`flex items-center gap-2 rounded-xl border px-3 py-2 transition-colors ${
                              isCorrect ? 'border-emerald-300 bg-emerald-50/60' : 'border-slate-200 bg-white'
                            }`}
                          >
                            <input
                              type="radio"
                              name="correct"
                              checked={isCorrect}
                              onChange={() => setForm({ ...form, correct_option_index: i })}
                              className="h-4 w-4 text-emerald-600"
                            />
                            <span className={`flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold ${
                              isCorrect ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-500'
                            }`}>
                              {String.fromCharCode(65 + i)}
                            </span>
                            <Input required value={opt} onChange={(e) => setOption(i, e.target.value)} placeholder={`Option ${String.fromCharCode(65 + i)}`} className="border-0 shadow-none focus:ring-0" />
                            {form.options.length > 2 && (
                              <button
                                type="button"
                                onClick={() => setForm((f) => ({ ...f, options: f.options.filter((_, j) => j !== i) }))}
                                className="text-slate-400 transition-colors hover:text-red-500"
                                aria-label="Remove option"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        )
                      })}
                    </div>
                    <Button type="button" variant="secondary" className="mt-2" onClick={addOption}>
                      <Plus className="h-4 w-4" /> Add option
                    </Button>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>
                      <span className="flex items-center gap-1"><Award className="h-3 w-3" /> Marks</span>
                    </label>
                    <Input required type="number" min={0.5} step="0.5" value={form.marks} onChange={(e) => setForm({ ...form, marks: Number(e.target.value) })} />
                  </div>
                  <div>
                    <label className={labelCls}>Order</label>
                    <Input required type="number" min={1} value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} />
                  </div>
                </div>

                <Button type="submit">
                  <Plus className="h-4 w-4" /> Add question
                </Button>
              </form>
            </Card>
          )}

          {/* Bulk import */}
          {showImport && (
            <Card tone="violet" className="mb-6 p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <FileUp className="h-4 w-4 text-violet-600" /> Bulk import questions
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Paste questions in the template below — works great with AI-generated output (e.g. ChatGPT). Separate questions with a line containing only <code className="rounded bg-slate-100 px-1">---</code>.
                  </p>
                </div>
                <button onClick={() => setShowImport(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Close import">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
                <div className="flex items-center justify-between bg-slate-800 px-4 py-2">
                  <span className="text-xs font-semibold text-slate-300">Template format</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(QUESTION_IMPORT_TEMPLATE).catch(() => {})
                    }}
                    className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-xs font-medium text-white transition-colors hover:bg-white/20"
                  >
                    <ClipboardCopy className="h-3 w-3" /> Copy template
                  </button>
                </div>
                <pre className="overflow-x-auto bg-slate-900 p-4 text-xs leading-relaxed text-slate-300">{QUESTION_IMPORT_TEMPLATE}</pre>
              </div>

              <div className="mt-4">
                <label className={labelCls}>Paste your questions here</label>
                <Textarea
                  rows={8}
                  placeholder={'Type: MCQ\nMarks: 2\nQuestion: Your question here?\nA) Option one\nB) Option two\nCorrect: A\n\n---\n\nType: Descriptive\nMarks: 5\nQuestion: Explain your answer.'}
                  value={importText}
                  onChange={(e) => {
                    setImportText(e.target.value)
                    setParsed(null)
                    setParseErrors([])
                  }}
                  className="font-mono text-xs"
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button type="button" variant="secondary" onClick={runParse} disabled={!importText.trim()}>
                  <CheckCircle2 className="h-4 w-4" /> Parse &amp; preview
                </Button>
                {parsed && (
                  <span className="text-sm font-medium text-slate-600">
                    {parsed.length} question{parsed.length === 1 ? '' : 's'} detected
                  </span>
                )}
              </div>

              {parseErrors.length > 0 && (
                <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  <p className="font-semibold">Skipped {parseErrors.length} block{parseErrors.length === 1 ? '' : 's'}:</p>
                  <ul className="mt-1 list-inside list-disc text-xs">
                    {parseErrors.map((e, i) => <li key={i}>{e}</li>)}
                  </ul>
                </div>
              )}

              {parsed && parsed.length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Preview — review before importing</p>
                  {parsed.map((p, i) => (
                    <div key={i} className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3">
                      <span className={`mt-0.5 shrink-0 rounded-md px-2 py-0.5 text-xs font-bold ${
                        p.type === 'mcq' ? 'bg-violet-100 text-violet-700' : 'bg-amber-100 text-amber-700'
                      }`}>
                        {p.type === 'mcq' ? 'MCQ' : 'Desc'}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-900">{p.text}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {p.marks} mark{p.marks === 1 ? '' : 's'}
                          {p.type === 'mcq' && ` · ${p.options.length} options · correct: ${String.fromCharCode(65 + p.correct_option_index)}`}
                        </p>
                      </div>
                      <button
                        onClick={() => setParsed(parsed.filter((_, j) => j !== i))}
                        className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500"
                        aria-label="Remove from import"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <Button onClick={importQuestions} disabled={importing || parsed.length === 0} className="mt-2">
                    {importing ? (
                      <><Loader2 className="h-4 w-4 animate-spin" /> Importing…</>
                    ) : (
                      <><FileUp className="h-4 w-4" /> Import {parsed.length} question{parsed.length === 1 ? '' : 's'}</>
                    )}
                  </Button>
                </div>
              )}
            </Card>
          )}

          {/* Question list */}
          <div className="space-y-3">
            {questions.length === 0 && (
              <EmptyState title="No questions yet" message="Add MCQ or descriptive questions to this exam." />
            )}
            {questions.map((q, i) => {
              const c = Q_COLORS[i % Q_COLORS.length]
              const ts = TYPE_STYLE[q.type] ?? TYPE_STYLE.descriptive
              return (
                <div
                  key={q.id}
                  className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md"
                >
                  <div className={`absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b ${c.bar}`} />
                  <div className="flex items-start justify-between gap-4 pl-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-lg px-2.5 py-1 text-xs font-bold ${c.badge}`}>Q{i + 1}</span>
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${ts.cls}`}>
                          <ts.Icon className="h-3 w-3" /> {ts.label}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                          <Award className="h-3 w-3" /> {q.marks} marks
                        </span>
                      </div>
                      <p className="mt-2.5 text-sm font-medium leading-relaxed text-slate-900">{q.text}</p>
                      {q.type === 'mcq' && q.options && (
                        <ul className="mt-3 space-y-1.5">
                          {q.options.map((o, j) => {
                            const correct = j === q.correct_option_index
                            return (
                              <li
                                key={j}
                                className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm ${
                                  correct ? 'bg-emerald-50 font-semibold text-emerald-800' : 'text-slate-600'
                                }`}
                              >
                                <span className={`flex h-5 w-5 items-center justify-center rounded text-[11px] font-bold ${
                                  correct ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-500'
                                }`}>
                                  {String.fromCharCode(65 + j)}
                                </span>
                                {o}
                                {correct && <CheckCircle2 className="ml-auto h-4 w-4 text-emerald-500" />}
                              </li>
                            )
                          })}
                        </ul>
                      )}
                    </div>
                    <button
                      onClick={() => remove(q)}
                      className="shrink-0 rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500"
                      aria-label="Delete question"
                      title="Delete question"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
