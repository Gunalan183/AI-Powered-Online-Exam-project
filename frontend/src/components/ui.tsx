import { type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost' }) {
  const styles = {
    primary:
      'bg-gradient-to-r from-primary-600 to-primary-700 text-white shadow-md shadow-primary-600/25 hover:from-primary-500 hover:to-primary-600 hover:shadow-lg hover:shadow-primary-500/30 disabled:from-slate-300 disabled:to-slate-300 disabled:shadow-none',
    secondary:
      'bg-white text-slate-700 border border-slate-200 shadow-sm hover:bg-slate-50 hover:border-slate-300',
    danger: 'bg-red-600 text-white shadow-md shadow-red-600/25 hover:bg-red-700',
    ghost: 'text-slate-600 hover:bg-slate-100',
  }[variant]
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-60 ${styles} ${className}`}
      {...props}
    />
  )
}

export function Input({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm placeholder-slate-400 transition-all focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-500/15 ${className}`}
      {...props}
    />
  )
}

export function Textarea({ className = '', ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm placeholder-slate-400 transition-all focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-500/15 ${className}`}
      {...props}
    />
  )
}

const cardTones = {
  default: 'border-slate-200 bg-white',
  primary: 'border-primary-200 bg-gradient-to-b from-primary-50/80 to-white',
  violet: 'border-violet-200 bg-gradient-to-b from-violet-50/80 to-white',
  emerald: 'border-emerald-200 bg-gradient-to-b from-emerald-50/80 to-white',
  amber: 'border-amber-200 bg-gradient-to-b from-amber-50/80 to-white',
  cyan: 'border-cyan-200 bg-gradient-to-b from-cyan-50/80 to-white',
  rose: 'border-rose-200 bg-gradient-to-b from-rose-50/80 to-white',
}

export function Card({
  children,
  className = '',
  tone = 'default',
}: {
  children: ReactNode
  className?: string
  tone?: keyof typeof cardTones
}) {
  return (
    <div className={`rounded-2xl border ${cardTones[tone]} p-5 shadow-sm transition-shadow hover:shadow-md ${className}`}>
      {children}
    </div>
  )
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex items-start justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function EmptyState({ title, message }: { title: string; message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 py-14 text-center">
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      {message && <p className="mt-1 max-w-sm text-xs text-slate-500">{message}</p>}
    </div>
  )
}
