/** Deployed backend (Railway). Override with VITE_API_URL in .env */
const DEFAULT_API_ORIGIN = 'https://automation-backend-production-baed.up.railway.app'

/**
 * API origin without trailing slash (no `/api` suffix).
 * Set `VITE_API_URL=https://automation-backend-production-baed.up.railway.app` in `.env`.
 */
export function getApiOrigin() {
  const raw = (import.meta.env.VITE_API_URL ?? DEFAULT_API_ORIGIN).trim()
  const origin = raw || DEFAULT_API_ORIGIN
  return origin.replace(/\/+$/, '').replace(/\/api$/, '')
}

/** Axios base URL: `{origin}/api/` — e.g. …/api/auth/login */
export function getApiBaseUrl() {
  const origin = getApiOrigin()
  return `${origin}/api/`
}
