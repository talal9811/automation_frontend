import axios from 'axios'
import { getApiBaseUrl } from './config'
import { clearAuthToken, getAuthToken } from '../lib/authToken'

const api = axios.create({
  baseURL: getApiBaseUrl(),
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
