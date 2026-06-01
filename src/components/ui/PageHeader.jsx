export function PageHeader({ eyebrow, title, description, actions, className = '' }) {
  return (
    <div
      className={[
        'flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6 lg:gap-8',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="min-w-0 flex-1 space-y-2">
        {eyebrow ? (
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{eyebrow}</p>
        ) : null}
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h2>
        {description ? (
          <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-[0.9375rem]">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">{actions}</div> : null}
    </div>
  )
}
