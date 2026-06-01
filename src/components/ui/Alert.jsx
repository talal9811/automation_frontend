const variants = {
  success: {
    box: 'border-emerald-200/90 bg-emerald-50/90 text-emerald-950',
    icon: 'text-emerald-600',
  },
  error: {
    box: 'border-red-200/90 bg-red-50/95 text-red-950',
    icon: 'text-red-600',
  },
  warning: {
    box: 'border-amber-200/90 bg-amber-50/90 text-amber-950',
    icon: 'text-amber-600',
  },
  info: {
    box: 'border-blue-200/90 bg-blue-50/90 text-blue-950',
    icon: 'text-blue-600',
  },
}

function AlertIcon({ variant }) {
  const cls = 'h-5 w-5 shrink-0 ' + (variants[variant]?.icon ?? variants.info.icon)
  if (variant === 'error') {
    return (
      <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
    )
  }
  if (variant === 'success') {
    return (
      <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    )
  }
  if (variant === 'warning') {
    return (
      <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    )
  }
  return (
    <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

export function Alert({ children, variant = 'info', title, className = '', role: roleProp, ...props }) {
  const resolvedRole = roleProp ?? (variant === 'error' ? 'alert' : 'status')
  const v = variants[variant] ?? variants.info
  return (
    <div
      role={resolvedRole}
      className={[
        'flex gap-3 rounded-xl border px-4 py-3.5 text-sm leading-relaxed shadow-sm sm:px-4 sm:py-4',
        v.box,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      <AlertIcon variant={variant} />
      <div className="min-w-0 flex-1">
        {title ? <p className="text-xs font-semibold uppercase tracking-wider text-slate-700/90">{title}</p> : null}
        <div className={title ? 'mt-1 text-sm' : 'text-sm'}>{children}</div>
      </div>
    </div>
  )
}
