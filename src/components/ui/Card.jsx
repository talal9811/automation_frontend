export function Card({ className = '', children, ...props }) {
  return (
    <div
      className={[
        'overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm ring-1 ring-slate-900/[0.03]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardHeader({ className = '', children, ...props }) {
  return (
    <div
      className={['border-b border-slate-200/80 bg-slate-50/70 px-5 py-5 sm:px-6 sm:py-5 lg:px-8', className]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardTitle({ className = '', children, ...props }) {
  return (
    <h3 className={['text-base font-semibold tracking-tight text-slate-900 sm:text-lg', className].filter(Boolean).join(' ')} {...props}>
      {children}
    </h3>
  )
}

export function CardDescription({ className = '', children, ...props }) {
  return (
    <p className={['mt-1.5 text-sm leading-relaxed text-slate-600', className].filter(Boolean).join(' ')} {...props}>
      {children}
    </p>
  )
}

export function CardContent({ className = '', children, ...props }) {
  return (
    <div className={['px-5 py-6 sm:px-6 sm:py-7 lg:px-8 lg:py-8', className].filter(Boolean).join(' ')} {...props}>
      {children}
    </div>
  )
}

export function CardFooter({ className = '', children, ...props }) {
  return (
    <div
      className={['border-t border-slate-200/80 bg-slate-50/40 px-5 py-4 sm:px-6 lg:px-8', className].filter(Boolean).join(' ')}
      {...props}
    >
      {children}
    </div>
  )
}
