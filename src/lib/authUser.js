const WORKSPACE_ROLES = new Set(['admin', 'manager', 'viewer', 'user'])

/**
 * Normalize API user payloads (camelCase or snake_case) for the app shell.
 * @param {unknown} u
 * @returns {{ id?: number, email: string, role: 'admin' | 'manager' | 'viewer' | 'user', name?: string, createdAt?: string, updatedAt?: string } | null}
 */
export function normalizeAuthUser(u) {
  if (!u || typeof u !== 'object') return null
  const role = u.role ?? u.user_role
  const email = u.email
  const id = u.id ?? u.user_id
  if (typeof email !== 'string' || !email.trim()) return null
  if (!WORKSPACE_ROLES.has(role)) return null
  const numId = id == null ? undefined : Number(id)
  const nameRaw = u.name ?? u.full_name ?? u.fullName
  const name = typeof nameRaw === 'string' && nameRaw.trim() ? nameRaw.trim() : undefined
  return {
    ...(Number.isFinite(numId) ? { id: numId } : {}),
    ...(name ? { name } : {}),
    email: email.trim(),
    role,
    createdAt: u.createdAt ?? u.created_at,
    updatedAt: u.updatedAt ?? u.updated_at,
  }
}
