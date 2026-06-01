import axios from 'axios'
import { clearAuthToken, getAuthToken } from '../lib/authToken'

function normalizeApiBaseUrl(raw) {
  const base = (raw || 'http://localhost:5001/api').trim()
  if (!base) return 'http://localhost:5001/api/'
  return base.endsWith('/') ? base : `${base}/`
}

const api = axios.create({
  baseURL: normalizeApiBaseUrl(import.meta.env.VITE_API_URL),
})

/** Leading "/" on paths replaces the entire path after origin and drops "/api" — strip so baseURL + path join correctly. */
api.interceptors.request.use((config) => {
  if (typeof config.url === 'string' && config.url.startsWith('/') && !config.url.startsWith('//')) {
    config.url = config.url.replace(/^\/+/, '')
  }
  const token = getAuthToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const reqUrl = String(error.config?.url ?? '')
    const isAuthLogin = reqUrl.includes('auth/login')

    if (status === 401 && !isAuthLogin) {
      clearAuthToken()
      const path = window.location.pathname
      if (path !== '/login') {
        window.location.replace('/login')
      }
    }
    return Promise.reject(error)
  },
)

export default api
