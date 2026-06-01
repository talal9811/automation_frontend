/** Shared Tailwind classes for data tables across the app */
export const tableClass = {
  /** Scroll container when table is flush inside padded card content */
  wrapFlush: '-mx-5 overflow-x-auto border-t border-slate-200/90 sm:-mx-6 lg:-mx-8',
  /** Standalone bordered scroll area */
  wrap: 'overflow-x-auto rounded-xl border border-slate-200/90 bg-white shadow-sm',
  table: 'min-w-full w-full border-collapse text-left text-sm',
  theadRow: 'border-b border-slate-200 bg-slate-50/95',
  th: 'whitespace-nowrap px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 first:pl-5 last:pr-5 sm:first:pl-6 sm:last:pr-6 lg:first:pl-8 lg:last:pr-8',
  tbody: 'divide-y divide-slate-100 bg-white',
  tr: 'transition-colors duration-150 ease-out hover:bg-slate-50',
  td: 'px-4 py-3.5 text-sm text-slate-800 first:pl-5 last:pr-5 sm:first:pl-6 sm:last:pr-6 lg:first:pl-8 lg:last:pr-8',
  tdMuted: 'text-slate-500',
  tdNum: 'tabular-nums text-slate-800',
}
