const OUTER_PREVIEW_BG = '#F8FAFC'

/**
 * @param {string} color
 * @returns {[number, number, number] | null}
 */
function parseHexRgb(color) {
  const hex = String(color ?? '')
    .trim()
    .replace(/^#/, '')
  if (!hex) return null

  if (hex.length === 3) {
    return hex.split('').map((c) => parseInt(c + c, 16))
  }
  if (hex.length === 6) {
    return [
      parseInt(hex.slice(0, 2), 16),
      parseInt(hex.slice(2, 4), 16),
      parseInt(hex.slice(4, 6), 16),
    ]
  }
  return null
}

/**
 * @param {number} channel 0–255
 */
function srgbToLinear(channel) {
  const c = channel / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/**
 * Returns black or white text for readable contrast on a solid background.
 * @param {string} backgroundColor
 * @returns {'#000000' | '#ffffff'}
 */
export function getReadableTextColor(backgroundColor) {
  const rgb = parseHexRgb(backgroundColor)
  if (!rgb || rgb.some((n) => Number.isNaN(n))) {
    return '#111827'
  }

  const luminance =
    0.2126 * srgbToLinear(rgb[0]) + 0.7152 * srgbToLinear(rgb[1]) + 0.0722 * srgbToLinear(rgb[2])

  return luminance > 0.55 ? '#000000' : '#ffffff'
}

/**
 * @param {string | null | undefined} value
 * @param {string} fallback
 */
export function normalizeHexColor(value, fallback) {
  const trimmed = String(value ?? '').trim()
  return trimmed || fallback
}

export { OUTER_PREVIEW_BG }
