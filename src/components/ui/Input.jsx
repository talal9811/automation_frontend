import { forwardRef, useId } from 'react'

const fieldClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500'

export const Input = forwardRef(function Input(
  { label, id, error, className = '', rows, hint, ...props },
  ref,
) {
  const uid = useId()
  const inputId = id ?? uid
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined

  const control =
    rows != null ? (
      <textarea
        ref={ref}
        id={inputId}
        rows={rows}
        className={[fieldClass, 'min-h-[5.5rem] resize-y leading-relaxed', className].filter(Boolean).join(' ')}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        {...props}
      />
    ) : (
      <input
        ref={ref}
        id={inputId}
        className={[fieldClass, className].filter(Boolean).join(' ')}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        {...props}
      />
    )

  return (
    <div className="w-full space-y-1.5">
      {label ? (
        <label htmlFor={inputId} className="block text-sm font-medium text-slate-700">
          {label}
        </label>
      ) : null}
      {control}
      {hint && !error ? (
        <p id={`${inputId}-hint`} className="text-xs leading-relaxed text-slate-500">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${inputId}-error`} className="text-sm font-medium text-red-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
})
