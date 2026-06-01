const defaultDateTimeOptions = {
  dateStyle: 'medium',
  timeStyle: 'short',
}

const defaultDateOptions = {
  dateStyle: 'medium',
}

/**
 * @param {unknown} value
 * @param {Intl.DateTimeFormatOptions} [options]
 */
export function formatDateTime(value, options = defaultDateTimeOptions) {
  if (value === undefined || value === null || value === '') {
    return '—'
  }
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) {
    return String(value)
  }
  return new Intl.DateTimeFormat(undefined, options).format(date)
}

/**
 * @param {unknown} value
 * @param {Intl.DateTimeFormatOptions} [options]
 */
export function formatDate(value, options = defaultDateOptions) {
  if (value === undefined || value === null || value === '') {
    return '—'
  }
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) {
    return String(value)
  }
  return new Intl.DateTimeFormat(undefined, options).format(date)
}
