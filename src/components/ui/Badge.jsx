const variants = {
  default: 'bg-slate-100 text-slate-700 ring-slate-400/20',
  success: 'bg-emerald-50 text-emerald-800 ring-emerald-600/25',
  danger: 'bg-red-50 text-red-800 ring-red-600/25',
  warning: 'bg-amber-50 text-amber-900 ring-amber-500/30',
  primary: 'bg-blue-50 text-blue-800 ring-blue-600/25',
  muted: 'bg-slate-50 text-slate-600 ring-slate-400/20',
}

export function Badge({ children, variant = 'default', className = '' }) {
  return (
    <span
      className={[
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset',
        variants[variant] ?? variants.default,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </span>
  )
}
