import { CheckCircle2, Eye, FileText, Flag, Loader2, Send, Award, XCircle } from 'lucide-react'
import { Button } from '../../components/ui'
import type { ExamResult } from '../../types/exam'

export interface QuestionBreakdown {
  question_id: string
  type: 'mcq' | 'descriptive'
  text: string
  marks: number
  answer: unknown
  flagged_for_review: boolean
  options?: string[]
  correct_option_index?: number
  is_correct?: boolean
}

export interface AttemptReport {
  questions: QuestionBreakdown[]
  result: ExamResult | null
}

interface Props {
  r: ExamResult
  expanded: boolean
  report: AttemptReport | undefined
  publishing: boolean
  scoringId: string | null
  descMarks: Record<string, string>
  setDescMarks: React.Dispatch<React.SetStateAction<Record<string, string>>>
  onToggle: () => void
  onPublish: () => void
  onAward: (q: QuestionBreakdown) => void
}

export default function ResultRows({
  r, expanded, report, publishing, scoringId, descMarks, setDescMarks, onToggle, onPublish, onAward,
}: Props) {
  return (
    <>
      <tr className="border-b border-slate-50 transition-colors last:border-0 hover:bg-slate-50/60">
        <td className="px-5 py-3">
          <span className="font-mono text-xs text-slate-500">…{r.student_id.slice(-8)}</span>
        </td>
        <td className="px-5 py-3 font-medium text-slate-700">
          {r.marks_obtained}<span className="text-slate-400">/{r.total_marks}</span>
        </td>
        <td className="px-5 py-3">
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full ${r.percentage >= 60 ? 'bg-emerald-500' : r.percentage >= 35 ? 'bg-amber-500' : 'bg-red-500'}`}
                style={{ width: `${Math.min(100, r.percentage)}%` }}
              />
            </div>
            <span className="font-bold text-slate-800">{r.percentage}%</span>
          </div>
        </td>
        <td className="px-5 py-3">
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
            r.published ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
          }`}>
            {r.published ? <CheckCircle2 className="h-3 w-3" /> : <Loader2 className="h-3 w-3" />}
            {r.published ? 'Published' : 'Draft'}
          </span>
        </td>
        <td className="px-5 py-3 text-right">
          <div className="flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={onToggle} className="!px-3 !py-1.5 !text-xs">
              <Eye className="h-3.5 w-3.5" />
              {expanded ? 'Hide' : 'Review'}
            </Button>
            {!r.published && (
              <Button variant="primary" disabled={publishing} onClick={onPublish}>
                {publishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Publish
              </Button>
            )}
          </div>
        </td>
      </tr>

      {expanded && (
        <tr className="border-b border-slate-100 bg-slate-50/50">
          <td colSpan={5} className="px-5 py-4">
            {!report ? (
              <div className="flex items-center justify-center py-8 text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            ) : report.questions.length === 0 ? (
              <p className="py-4 text-center text-sm text-slate-500">No answer data found for this attempt.</p>
            ) : (
              <div className="space-y-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <FileText className="h-3.5 w-3.5" /> Submitted answers — verify before publishing
                </p>
                {report.questions.map((q, i) => {
                  const key = `${r.id}:${q.question_id}`
                  const given = typeof q.answer === 'number' ? q.answer : null
                  return (
                    <div key={q.question_id} className="rounded-xl border border-slate-200 bg-white p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5">
                          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-[11px] font-bold text-violet-700">
                            Q{i + 1}
                          </span>
                          <div>
                            <p className="text-sm font-medium text-slate-800">{q.text}</p>
                            <div className="mt-1 flex flex-wrap gap-1.5">
                              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                q.type === 'mcq' ? 'bg-violet-100 text-violet-700' : 'bg-amber-100 text-amber-700'
                              }`}>
                                {q.type === 'mcq' ? 'MCQ' : 'Descriptive'}
                              </span>
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                                {q.marks} mark{q.marks === 1 ? '' : 's'}
                              </span>
                              {q.flagged_for_review && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">
                                  <Flag className="h-2.5 w-2.5" /> Flagged
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        {q.type === 'mcq' && q.is_correct !== undefined && (
                          q.is_correct ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                              <CheckCircle2 className="h-3 w-3" /> Correct
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-[11px] font-bold text-red-700">
                              <XCircle className="h-3 w-3" /> Incorrect
                            </span>
                          )
                        )}
                      </div>

                      {q.type === 'mcq' && q.options ? (
                        <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
                          {q.options.map((opt, oi) => {
                            const isGiven = given === oi
                            const isCorrect = q.correct_option_index === oi
                            return (
                              <div
                                key={oi}
                                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                                  isCorrect
                                    ? 'border-emerald-300 bg-emerald-50 font-medium text-emerald-800'
                                    : isGiven
                                      ? 'border-red-300 bg-red-50 text-red-800'
                                      : 'border-slate-100 bg-slate-50 text-slate-600'
                                }`}
                              >
                                <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-bold ${
                                  isCorrect ? 'bg-emerald-500 text-white' : isGiven ? 'bg-red-500 text-white' : 'bg-slate-200 text-slate-500'
                                }`}>
                                  {String.fromCharCode(65 + oi)}
                                </span>
                                <span className="min-w-0 flex-1 truncate">{opt}</span>
                                {isGiven && <span className="text-[10px] font-bold uppercase">Student</span>}
                              </div>
                            )
                          })}
                        </div>
                      ) : (
                        <div className="mt-3">
                          <p className="whitespace-pre-wrap rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm text-slate-700">
                            {typeof q.answer === 'string' && q.answer.trim()
                              ? q.answer
                              : <span className="italic text-slate-400">No answer submitted</span>}
                          </p>
                          {!r.published && (
                            <div className="mt-2 flex items-center gap-2">
                              <input
                                type="number"
                                min={0}
                                max={q.marks}
                                step={0.5}
                                placeholder={`Award marks (max ${q.marks})`}
                                value={descMarks[key] ?? ''}
                                onChange={(e) => setDescMarks((m) => ({ ...m, [key]: e.target.value }))}
                                className="w-44 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/15"
                              />
                              <Button
                                variant="primary"
                                disabled={scoringId === key}
                                onClick={() => onAward(q)}
                                className="!px-3 !py-1.5 !text-xs"
                              >
                                {scoringId === key ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Award className="h-3.5 w-3.5" />}
                                Award marks
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </td>
        </tr>
      )}
    </>
  )
}
