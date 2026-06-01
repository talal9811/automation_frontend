import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import api from '../api/axios'
import { clearAuthToken, getAuthToken, setAuthToken } from '../lib/authToken'
import { normalizeAuthUser } from '../lib/authUser'

const AuthContext = createContext(null)

function isAbortError(err) {
  const code = err && typeof err === 'object' && 'code' in err ? err.code : null
  const name = err && typeof err === 'object' && 'name' in err ? err.name : null
  return code === 'ERR_CANCELED' || name === 'CanceledError' || name === 'AbortError'
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const refreshAbortRef = useRef(null)

  const refreshUser = useCallback(async () => {
    refreshAbortRef.current?.abort()
    const ac = new AbortController()
    refreshAbortRef.current = ac

    const token = getAuthToken()
    if (!token) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const { data } = await api.get('auth/me', { signal: ac.signal })
      const u = data?.user
      const normalized = normalizeAuthUser(u)
      if (normalized) {
        setUser(normalized)
      } else {
        setUser(null)
      }
    } catch (err) {
      if (isAbortError(err)) return
      clearAuthToken()
      setUser(null)
    } finally {
      if (!ac.signal.aborted) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refreshUser()
    }, 0)
    return () => {
      window.clearTimeout(timer)
      refreshAbortRef.current?.abort()
    }
  }, [refreshUser])

  const login = useCallback(
    (token, nextUser) => {
      refreshAbortRef.current?.abort()
      setAuthToken(token)
      const normalized = nextUser ? normalizeAuthUser(nextUser) : null
      if (normalized) {
        setUser(normalized)
        setLoading(false)
        return
      }
      void refreshUser()
    },
    [refreshUser],
  )

  const logout = useCallback(() => {
    refreshAbortRef.current?.abort()
    clearAuthToken()
    setUser(null)
    setLoading(false)
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      isUser: user?.role === 'user',
      login,
      logout,
      refreshUser,
    }),
    [user, loading, login, logout, refreshUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

/** @see AuthProvider — context consumer hook */
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}
