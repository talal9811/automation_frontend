const ADMIN_USER_KEY = 'adminUser'

const VALID_ROLES = new Set(['admin', 'manager', 'viewer'])

/**
 * @returns {Record<string, unknown> | null}
 */
export function getCurrentUser() {
  try {
    const raw = localStorage.getItem(ADMIN_USER_KEY)
    if (raw == null || raw === '') return null
    const u = JSON.parse(raw)
    return u && typeof u === 'object' ? u : null
  } catch {
    return null
  }
}

/**
 * @returns {'admin' | 'manager' | 'viewer' | null}
 */
export function getCurrentRole() {
  const u = getCurrentUser()
  const r = u?.role
  return typeof r === 'string' && VALID_ROLES.has(r) ? r : null
}

/**
 * @param {...string} roles
 * @returns {boolean}
 */
export function hasRole(...roles) {
  const current = getCurrentRole()
  if (!current) return false
  return roles.some((r) => r === current)
}

export function isAdmin() {
  return getCurrentRole() === 'admin'
}

export function isManager() {
  return getCurrentRole() === 'manager'
}

export function isViewer() {
  return getCurrentRole() === 'viewer'
}

/**
 * Prefer `adminUser.role` from localStorage; if missing, treat AuthContext `user.role === "admin"` as admin
 * (legacy sessions before `adminUser` was written on login).
 * @param {{ role?: string } | null | undefined} authUser
 * @returns {'admin' | 'manager' | 'viewer' | null}
 */
export function resolveWorkspaceRole(authUser) {
  const stored = getCurrentRole()
  if (stored) return stored
  if (authUser && authUser.role === 'admin') return 'admin'
  return null
}
