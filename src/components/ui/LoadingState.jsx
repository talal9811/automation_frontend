export function LoadingState({ message = 'Loading…', compact = false, className = '' }) {
  return (
    <div
      className={[
        'flex flex-col items-center justify-center gap-4',
        compact ? 'py-10' : 'py-16 sm:py-20',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div
        className={[
          'animate-spin rounded-full border-2 border-slate-200 border-t-blue-600',
          compact ? 'h-8 w-8' : 'h-10 w-10',
        ].join(' ')}
        aria-hidden
      />
      <p className="text-sm font-medium text-slate-600">{message}</p>
    </div>
  )
}
