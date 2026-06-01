/**
 * @param {unknown} bytes
 * @returns {string}
 */
export function formatFileSize(bytes) {
  const n = Number(bytes)
  if (!Number.isFinite(n) || n < 0) {
    return '—'
  }
  if (n < 1024) {
    return `${Math.round(n)} B`
  }
  if (n < 1024 * 1024) {
    const kb = n / 1024
    const decimals = kb < 10 ? 1 : 0
    return `${kb.toFixed(decimals)} KB`
  }
  const mb = n / (1024 * 1024)
  return `${mb.toFixed(1)} MB`
}
