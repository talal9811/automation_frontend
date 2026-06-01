import {
  Children,
  forwardRef,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'

const triggerClass =
  'flex w-full items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-left text-sm text-slate-900 shadow-sm transition hover:border-slate-300 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500'

function getOptionLabel(children) {
  if (children == null || children === false) return ''
  if (typeof children === 'string' || typeof children === 'number') return String(children)
  if (Array.isArray(children)) return children.map(getOptionLabel).join('')
  if (isValidElement(children)) return getOptionLabel(children.props.children)
  return String(children)
}

function parseOptions(children) {
  const options = []

  const walk = (nodes) => {
    Children.forEach(nodes, (child) => {
      if (!isValidElement(child)) return
      if (child.type === 'option') {
        options.push({
          value: child.props.value ?? '',
          label: getOptionLabel(child.props.children),
          disabled: Boolean(child.props.disabled),
        })
        return
      }
      if (child.type === 'optgroup') {
        walk(child.props.children)
      }
    })
  }

  walk(children)
  return options
}

function ChevronIcon({ open }) {
  return (
    <svg
      className={['h-4 w-4 shrink-0 text-slate-400 transition-transform', open ? 'rotate-180' : ''].filter(Boolean).join(' ')}
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden
    >
      <path
        fillRule="evenodd"
        d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.24 4.5a.75.75 0 01-1.08 0l-4.24-4.5a.75.75 0 01.02-1.06z"
        clipRule="evenodd"
      />
    </svg>
  )
}

const VIEWPORT_PADDING = 8
const MENU_GAP = 4
const DEFAULT_MAX_MENU_HEIGHT = 240

function useDropdownPosition(open, anchorRef, listRef) {
  const [position, setPosition] = useState(null)

  const update = useCallback(() => {
    const el = anchorRef.current
    if (!el) return

    const rect = el.getBoundingClientRect()
    const menuEl = listRef.current
    const measuredHeight = menuEl?.getBoundingClientRect().height ?? 0
    const estimatedHeight = measuredHeight || DEFAULT_MAX_MENU_HEIGHT

    const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_PADDING
    const spaceAbove = rect.top - VIEWPORT_PADDING
    const openUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow
    const availableSpace = (openUpward ? spaceAbove : spaceBelow) - MENU_GAP
    const maxHeight = Math.min(DEFAULT_MAX_MENU_HEIGHT, Math.max(96, availableSpace))

    setPosition({
      left: rect.left,
      width: rect.width,
      maxHeight,
      placement: openUpward ? 'top' : 'bottom',
      ...(openUpward
        ? { bottom: window.innerHeight - rect.top + MENU_GAP }
        : { top: rect.bottom + MENU_GAP }),
    })
  }, [anchorRef, listRef])

  useLayoutEffect(() => {
    if (!open) {
      setPosition(null)
      return
    }
    update()
    const raf = requestAnimationFrame(update)
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [open, update])

  return position
}

export const Select = forwardRef(function Select(
  { label, id, error, hint, className = '', wrapperClassName = '', children, value, onChange, disabled, ...props },
  ref,
) {
  const uid = useId()
  const selectId = id ?? uid
  const listboxId = `${selectId}-listbox`
  const describedBy = error ? `${selectId}-error` : hint ? `${selectId}-hint` : undefined

  const options = parseOptions(children)
  const stringValue = value === undefined || value === null ? '' : String(value)
  const selectedOption = options.find((opt) => opt.value === stringValue)
  const displayLabel = selectedOption?.label ?? (stringValue === '' ? 'Choose an option' : stringValue)
  const isPlaceholder = !selectedOption && stringValue === ''

  const [open, setOpen] = useState(false)
  const [highlightIndex, setHighlightIndex] = useState(-1)
  const triggerRef = useRef(null)
  const listRef = useRef(null)

  const setRefs = useCallback(
    (node) => {
      triggerRef.current = node
      if (typeof ref === 'function') ref(node)
      else if (ref) ref.current = node
    },
    [ref],
  )

  const menuPosition = useDropdownPosition(open, triggerRef, listRef)

  const enabledOptions = options.filter((opt) => !opt.disabled)

  const selectValue = useCallback(
    (nextValue) => {
      onChange?.({ target: { value: nextValue } })
      setOpen(false)
      setHighlightIndex(-1)
    },
    [onChange],
  )

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e) => {
      const target = e.target
      if (triggerRef.current?.contains(target)) return
      if (listRef.current?.contains(target)) return
      setOpen(false)
      setHighlightIndex(-1)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        setOpen(false)
        setHighlightIndex(-1)
        triggerRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open])

  const openMenu = () => {
    if (disabled) return
    const selectedIndex = enabledOptions.findIndex((opt) => opt.value === stringValue)
    setHighlightIndex(selectedIndex >= 0 ? selectedIndex : 0)
    setOpen(true)
  }

  const onTriggerKeyDown = (e) => {
    if (disabled) return

    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (!open) {
        openMenu()
        return
      }
    }

    if (!open) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightIndex((i) => {
        const next = i < 0 ? 0 : Math.min(i + 1, enabledOptions.length - 1)
        return next
      })
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightIndex((i) => {
        const next = i < 0 ? enabledOptions.length - 1 : Math.max(i - 1, 0)
        return next
      })
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      const opt = enabledOptions[highlightIndex]
      if (opt) selectValue(opt.value)
    } else if (e.key === 'Home') {
      e.preventDefault()
      setHighlightIndex(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      setHighlightIndex(enabledOptions.length - 1)
    }
  }

  const dropdown =
    open && menuPosition && typeof document !== 'undefined'
      ? createPortal(
          <ul
            ref={listRef}
            id={listboxId}
            role="listbox"
            aria-labelledby={label ? `${selectId}-label` : undefined}
            className="overflow-auto rounded-xl border border-[#E2E8F0] bg-white py-1 shadow-lg shadow-slate-900/10 ring-1 ring-slate-900/5"
            style={{
              position: 'fixed',
              left: menuPosition.left,
              width: menuPosition.width,
              maxHeight: menuPosition.maxHeight,
              zIndex: 9999,
              ...(menuPosition.placement === 'top'
                ? { bottom: menuPosition.bottom }
                : { top: menuPosition.top }),
            }}
          >
            {options.map((opt) => {
              const isSelected = opt.value === stringValue
              const enabledIndex = enabledOptions.indexOf(opt)
              const isHighlighted = enabledIndex === highlightIndex

              return (
                <li
                  key={`${opt.value}-${opt.label}`}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={opt.disabled || undefined}
                  className={[
                    'cursor-pointer px-3.5 py-2.5 text-sm transition',
                    opt.disabled ? 'cursor-not-allowed text-slate-400' : 'text-slate-900',
                    isSelected ? 'bg-blue-50 font-medium text-blue-700' : '',
                    !isSelected && !opt.disabled && isHighlighted ? 'bg-slate-100' : '',
                    !isSelected && !opt.disabled && !isHighlighted ? 'hover:bg-slate-50' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onMouseEnter={() => {
                    if (!opt.disabled && enabledIndex >= 0) setHighlightIndex(enabledIndex)
                  }}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    if (opt.disabled) return
                    selectValue(opt.value)
                  }}
                >
                  {opt.label}
                </li>
              )
            })}
          </ul>,
          document.body,
        )
      : null

  return (
    <div className={[wrapperClassName || 'w-full', 'space-y-1.5'].filter(Boolean).join(' ')}>
      {label ? (
        <label id={`${selectId}-label`} htmlFor={selectId} className="block text-sm font-medium text-slate-700">
          {label}
        </label>
      ) : null}
      <button
        ref={setRefs}
        id={selectId}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-haspopup="listbox"
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        disabled={disabled}
        className={[
          triggerClass,
          isPlaceholder ? 'text-slate-400' : 'text-slate-900',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onTriggerKeyDown}
        {...props}
      >
        <span className="min-w-0 flex-1 truncate">{displayLabel}</span>
        <ChevronIcon open={open} />
      </button>
      {dropdown}
      {hint && !error ? (
        <p id={`${selectId}-hint`} className="text-xs leading-relaxed text-slate-500">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${selectId}-error`} className="text-sm font-medium text-red-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
})
