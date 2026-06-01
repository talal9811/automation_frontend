const AUTH_TOKEN_KEY = 'authToken'
const LEGACY_ADMIN_KEY = 'adminToken'

export function getAuthToken() {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY) || localStorage.getItem(LEGACY_ADMIN_KEY)
  } catch {
    return null
  }
}

export function setAuthToken(token) {
  try {
    localStorage.removeItem(LEGACY_ADMIN_KEY)
    if (token) {
      localStorage.setItem(AUTH_TOKEN_KEY, token)
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY)
    }
  } catch {
    /* ignore */
  }
}

export function clearAuthToken() {
  try {
    localStorage.removeItem(AUTH_TOKEN_KEY)
    localStorage.removeItem(LEGACY_ADMIN_KEY)
  } catch {
    /* ignore */
  }
}

/** @returns {Date | null} */
export function getTokenExpiresAt(token) {
  if (!token || typeof token !== 'string') return null
  try {
    const segment = token.split('.')[1]
    if (!segment) return null
    const base64 = segment.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const json = JSON.parse(atob(padded))
    const exp = json && typeof json.exp === 'number' ? json.exp : null
    if (exp == null) return null
    return new Date(exp * 1000)
  } catch {
    return null
  }
}
