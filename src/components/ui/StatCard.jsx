const accents = {
  blue: 'border-l-blue-600',
  slate: 'border-l-slate-400',
  violet: 'border-l-violet-600',
  emerald: 'border-l-emerald-600',
  rose: 'border-l-rose-600',
}

export function StatCard({ label, value, hint, accent = 'slate', className = '' }) {
  const leftAccent = accents[accent] ?? accents.slate
  return (
    <div
      className={[
        'rounded-2xl border border-slate-200/90 border-l-4 bg-white p-5 shadow-sm ring-1 ring-slate-900/[0.03] sm:p-6',
        leftAccent,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-3 text-3xl font-bold tabular-nums tracking-tight text-slate-900 sm:text-[2rem]">{value}</p>
      {hint ? <p className="mt-2 text-xs leading-relaxed text-slate-500">{hint}</p> : null}
    </div>
  )
}
