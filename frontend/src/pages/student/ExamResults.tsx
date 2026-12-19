import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  BarChart3,
  CalendarDays,
  FileText,
  GraduationCap,
  History,
  Trophy,
} from 'lucide-react'
import api from '../../services/api'
import { EmptyState } from '../../components/ui'
import type { Exam as ExamType, ExamResult } from '../../types/exam'

const AVATAR_COLORS = [
  'from-primary-500 to-blue-600',
  'from-violet-500 to-purple-600',
  'from-emerald-500 to-teal-600',
  'from-amber-500 to-orange-600',
  'from-cyan-500 to-sky-600',
  'from-rose-500 to-pink-600',
]

function grade(pct: number) {
  if (pct >= 80) return { label: 'Excellent', cls: 'text-emerald-600', ring: 'stroke-emerald-500' }
  if (pct >= 60) return { label: 'Good', cls: 'text-blue-600', ring: 'stroke-blue-500' }
  if (pct >= 35) return { label: 'Average', cls: 'text-amber-600', ring: 'stroke-amber-500' }
  return { label: 'Needs improvement', cls: 'text-red-600', ring: 'stroke-red-500' }
}

function ScoreRing({ pct }: { pct: number }) {
  const g = grade(pct)
  const r = 26
  const c = 2 * Math.PI * r
  const offset = c - (Math.min(100, pct) / 100) * c
  return (
    <div className="relative h-16 w-16">
      <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" strokeWidth="7" className="stroke-slate-100 dark:stroke-slate-800" />
        <circle
          cx="32" cy="32" r={r} fill="none" strokeWidth="7" strokeLinecap="round"
          className={`transition-all duration-700 ${g.ring}`}
          strokeDasharray={c} strokeDashoffset={offset}
        />
      </svg>
      <span className={`absolute inset-0 flex items-center justify-center text-sm font-bold ${g.cls}`}>{pct}%</span>
    </div>
  )
}

export default function ExamResults() {
  const [results, setResults] = useState<ExamResult[]>([])
  const [exams, setExams] = useState<ExamType[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.get<ExamResult[]>('/results/mine')
      .then((r) => setResults(r.data))
      .catch((e) => setError(e.response?.data?.detail ?? e.message))
    api.get<ExamType[]>('/exams').then((r) => setExams(r.data)).catch(() => {})
  }, [])

  const examTitle = useMemo(() => {
    const map = new Map(exams.map((e) => [e.id, e.title]))
    return (id: string) => map.get(id) ?? `Exam ${id.slice(-6)}`
  }, [exams])

  const stats = useMemo(() => {
    if (!results.length) return null
    const pcts = results.map((r) => r.percentage)
    return {
      count: results.length,
      avg: Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length),
      best: Math.max(...pcts),
      totalMarks: results.reduce((s, r) => s + r.marks_obtained, 0),
    }
  }, [results])

  return (
    <div className="mx-auto max-w-5xl">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-600/30">
            <Trophy className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Results</h1>
            <p className="text-sm text-slate-500">Published examination scores</p>
          </div>
        </div>
        <Link
          to="/student/history"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-all hover:border-primary-300 hover:text-primary-700"
        >
          <History className="h-4 w-4" /> Attempt history <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>
      )}

      {results.length === 0 && !error ? (
        <EmptyState title="No published results" message="Results appear here after faculty publishes them." />
      ) : (
        <>
          {/* Stats */}
          {stats && (
            <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Exams graded', value: stats.count, cls: 'text-primary-600', tile: 'bg-primary-50 text-primary-600', Icon: FileText },
                { label: 'Average score', value: `${stats.avg}%`, cls: 'text-emerald-600', tile: 'bg-emerald-50 text-emerald-600', Icon: BarChart3 },
                { label: 'Best score', value: `${stats.best}%`, cls: 'text-amber-600', tile: 'bg-amber-50 text-amber-600', Icon: Award },
                { label: 'Total marks', value: stats.totalMarks, cls: 'text-violet-600', tile: 'bg-violet-50 text-violet-600', Icon: GraduationCap },
              ].map((s) => (
                <div key={s.label} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${s.tile}`}>
                    <s.Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className={`text-xl font-bold ${s.cls}`}>{s.value}</p>
                    <p className="text-xs font-medium text-slate-500">{s.label}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Result cards */}
          <div className="grid gap-4 sm:grid-cols-2">
            {results.map((r, i) => {
              const g = grade(r.percentage)
              const color = AVATAR_COLORS[i % AVATAR_COLORS.length]
              return (
                <div
                  key={r.id}
                  className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${color}`} />
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <ScoreRing pct={r.percentage} />
                      <div className="min-w-0">
                        <h3 className="truncate font-semibold text-slate-900" title={examTitle(r.exam_id)}>
                          {examTitle(r.exam_id)}
                        </h3>
                        <p className={`mt-0.5 text-xs font-bold uppercase tracking-wide ${g.cls}`}>{g.label}</p>
                        <p className="mt-1 text-sm text-slate-500">
                          {r.marks_obtained}<span className="text-slate-400"> / {r.total_marks}</span> marks
                        </p>
                      </div>
                    </div>
                    <span className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-emerald-700">
                      <Award className="h-3 w-3" /> Published
                    </span>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {r.evaluated_at ? `Evaluated ${new Date(r.evaluated_at).toLocaleDateString()}` : 'Evaluated'}
                    </span>
                    <Link
                      to="/student/history"
                      className="font-semibold text-primary-600 opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      View attempt →
                    </Link>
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
