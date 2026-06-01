import { useEffect } from 'react'

export function Modal({ open, onClose, title, titleId: titleIdProp, children, footer, size = 'md' }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const maxW = size === 'lg' ? 'max-w-2xl' : size === 'sm' ? 'max-w-sm' : 'max-w-lg'
  const titleId = titleIdProp ?? 'modal-title'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-[2px] sm:p-6"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div
        className={[
          'max-h-[min(90vh,720px)] w-full overflow-y-auto rounded-2xl border border-slate-200/90 bg-white shadow-2xl shadow-slate-900/20 ring-1 ring-slate-900/5',
          maxW,
        ].join(' ')}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        {title ? (
          <div className="border-b border-slate-200/80 bg-slate-50/50 px-5 py-4 sm:px-6 sm:py-5">
            <h2 id={titleId} className="text-lg font-semibold tracking-tight text-slate-900">
              {title}
            </h2>
          </div>
        ) : null}
        <div className="px-5 py-5 sm:px-6 sm:py-6">{children}</div>
        {footer ? <div className="border-t border-slate-200/80 bg-slate-50/40 px-5 py-4 sm:px-6">{footer}</div> : null}
      </div>
    </div>
  )
}
