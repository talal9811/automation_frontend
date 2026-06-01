import { Button } from './Button'
import { Select } from './Select'

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]

/**
 * Responsive pagination footer: summary, per-page limit, and prev/next controls.
 * Does not manage page/limit state — pass handlers and values from the parent page.
 */
export function PaginationBar({
  idPrefix = 'pagination',
  showingCount,
  totalCount,
  itemLabel = 'items',
  limit,
  onLimitChange,
  page,
  totalPages,
  onPrevious,
  onNext,
  prevDisabled = false,
  nextDisabled = false,
  className = '',
}) {
  return (
    <div
      className={[
        'relative z-0 flex flex-col gap-4 overflow-visible border-t border-slate-200/90 pt-5 pb-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <p className="text-sm text-slate-600">
        Showing <span className="font-semibold tabular-nums text-slate-900">{showingCount}</span> {itemLabel} out of{' '}
        <span className="font-semibold tabular-nums text-slate-900">{totalCount}</span>
      </p>

      <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
        <div className="flex items-center gap-2.5">
          <label htmlFor={`${idPrefix}-limit`} className="shrink-0 text-sm font-medium text-slate-800">
            Per page
          </label>
          <Select
            id={`${idPrefix}-limit`}
            label=""
            value={String(limit)}
            onChange={onLimitChange}
            wrapperClassName="w-auto shrink-0"
            className="w-auto min-w-22"
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={String(size)}>
                {size}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
          <Button type="button" variant="secondary" size="sm" onClick={onPrevious} disabled={prevDisabled}>
            Previous
          </Button>
          <span className="min-w-32 text-center text-sm tabular-nums text-slate-600">
            Page <span className="font-semibold text-slate-900">{page}</span>
            {' / '}
            <span className="font-semibold text-slate-900">{totalPages}</span>
          </span>
          <Button type="button" variant="secondary" size="sm" onClick={onNext} disabled={nextDisabled}>
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}
