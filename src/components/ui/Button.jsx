import { forwardRef } from 'react'

const base =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold shadow-sm transition duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.98] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100'

const variants = {
  primary:
    'bg-blue-600 text-white hover:bg-blue-700 focus-visible:outline-blue-600',
  secondary:
    'border border-slate-200 bg-white text-slate-900 hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-slate-400',
  danger:
    'border border-transparent bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600',
  ghost:
    'border border-transparent bg-transparent text-slate-600 shadow-none hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-slate-400',
  dangerOutline:
    'border border-red-200 bg-white text-red-700 hover:border-red-300 hover:bg-red-50 focus-visible:outline-red-500',
}

const sizes = {
  sm: 'min-h-9 rounded-lg px-3 py-1.5 text-xs',
  md: '',
  lg: 'min-h-11 rounded-xl px-5 py-2.5 text-base',
}

export const Button = forwardRef(function Button(
  { className = '', variant = 'primary', size = 'md', type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={[base, variants[variant] ?? variants.primary, sizes[size] ?? '', className].filter(Boolean).join(' ')}
      {...props}
    />
  )
})
