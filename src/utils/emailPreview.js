export const DEMO_CONTACT = {
  firstName: 'John',
  lastName: 'Doe',
  email: 'john@example.com',
  companyName: 'Demo Company',
  phone: '123456789',
}

export const DEMO_REPLACEMENTS = [
  ['{{firstName}}', DEMO_CONTACT.firstName],
  ['{{lastName}}', DEMO_CONTACT.lastName],
  ['{{email}}', DEMO_CONTACT.email],
  ['{{companyName}}', DEMO_CONTACT.companyName],
  ['{{phone}}', DEMO_CONTACT.phone],
]

/**
 * @param {string | null | undefined} text
 * @returns {string}
 */
export function applyDemoVariables(text) {
  if (typeof text !== 'string' || text.length === 0) {
    return text ?? ''
  }
  let result = text
  for (const [token, value] of DEMO_REPLACEMENTS) {
    result = result.split(token).join(value)
  }
  return result
}

export const PREVIEW_FOOTER_PLACEHOLDER = 'No footer added.'

/**
 * @param {Record<string, unknown> | null | undefined} source
 * @returns {string}
 */
export function resolveFooterText(source) {
  if (source == null || typeof source !== 'object') {
    return ''
  }
  for (const key of ['footer_text', 'footerText']) {
    const value = source[key]
    if (value !== undefined && value !== null && value !== '') {
      return String(value).trim()
    }
  }
  const fallback = source.footer_text ?? source.footerText
  if (fallback === undefined || fallback === null) {
    return ''
  }
  return String(fallback).trim()
}

/**
 * @param {Record<string, unknown> | null | undefined} source
 * @returns {string}
 */
export function buildPreviewFooter(source) {
  return applyDemoVariables(resolveFooterText(source))
}

/**
 * @param {string | null | undefined} baseUrl
 * @param {boolean} personalize
 * @returns {string}
 */
export function buildPersonalizedCalendlyUrl(baseUrl, personalize) {
  const trimmed = String(baseUrl ?? '').trim()
  if (!trimmed) {
    return ''
  }
  if (!personalize) {
    return trimmed
  }

  const fullName = `${DEMO_CONTACT.firstName} ${DEMO_CONTACT.lastName}`.trim()

  try {
    const url = new URL(trimmed)
    url.searchParams.set('name', fullName)
    url.searchParams.set('email', DEMO_CONTACT.email)
    return url.toString()
  } catch {
    const sep = trimmed.includes('?') ? '&' : '?'
    const name = encodeURIComponent(fullName)
    const email = encodeURIComponent(DEMO_CONTACT.email)
    return `${trimmed}${sep}name=${name}&email=${email}`
  }
}
