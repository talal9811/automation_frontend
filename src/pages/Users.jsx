import { useCallback, useEffect, useState } from 'react'
import api from '../api/axios'
import { Alert } from '../components/ui/Alert'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { Input } from '../components/ui/Input'
import { LoadingState } from '../components/ui/LoadingState'
import { Modal } from '../components/ui/Modal'
import { PageHeader } from '../components/ui/PageHeader'
import { Select } from '../components/ui/Select'
import { useAuth } from '../context/AuthContext'
import { tableClass as dt } from '../lib/tableClasses'
import { resolveWorkspaceRole } from '../utils/auth'
import { formatDateTime } from '../utils/formatDate'

const ROLE_OPTIONS = ['admin', 'manager', 'viewer']
const STATUS_OPTIONS = ['active', 'inactive']

function getErrorMessage(err, fallback) {
  const data = err.response?.data
  return (
    (typeof data === 'object' && data !== null && data.message) ??
    (typeof data === 'object' && data !== null && data.error) ??
    (typeof data === 'string' ? data : null) ??
    err.message ??
    fallback
  )
}

/** Remove sensitive fields from API user objects before storing in state. */
function sanitizeUser(u) {
  if (!u || typeof u !== 'object') return u
  const {
    password_hash: _ph,
    passwordHash: _pH,
    password: _pw,
    ...rest
  } = u
  return rest
}

function normalizeUsersPayload(data) {
  if (Array.isArray(data)) return data.map(sanitizeUser)
  if (data && typeof data === 'object' && Array.isArray(data.users)) return data.users.map(sanitizeUser)
  if (data && typeof data === 'object' && Array.isArray(data.data)) return data.data.map(sanitizeUser)
  return []
}

function displayName(u) {
  if (!u || typeof u !== 'object') return '—'
  const n = u.name ?? u.full_name ?? u.fullName
  return typeof n === 'string' && n.trim() ? n.trim() : '—'
}

function displayStatus(u) {
  if (!u || typeof u !== 'object') return '—'
  const s = u.status ?? u.user_status
  if (s === 'active' || s === 'inactive') return s
  if (u.is_active === true || u.isActive === true) return 'active'
  if (u.is_active === false || u.isActive === false) return 'inactive'
  return typeof s === 'string' ? s : '—'
}

function createdAt(u) {
  return u?.created_at ?? u?.createdAt ?? null
}

export default function Users() {
  const { user, loading: authLoading } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [passwordModalUser, setPasswordModalUser] = useState(null)
  const [deleteConfirmUser, setDeleteConfirmUser] = useState(null)

  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'viewer',
    status: 'active',
  })

  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    role: 'viewer',
    status: 'active',
  })

  const [newPassword, setNewPassword] = useState('')

  const isAdminWorkspace = resolveWorkspaceRole(user) === 'admin'

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setErrorMessage('')
    try {
      const { data } = await api.get('users')
      setUsers(normalizeUsersPayload(data))
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Failed to load users.'))
      setUsers([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (authLoading || !isAdminWorkspace) return
    const t = window.setTimeout(() => {
      void loadUsers()
    }, 0)
    return () => window.clearTimeout(t)
  }, [authLoading, isAdminWorkspace, loadUsers])

  const clearMessages = () => {
    setErrorMessage('')
    setSuccessMessage('')
  }

  const openCreate = () => {
    clearMessages()
    setCreateForm({ name: '', email: '', password: '', role: 'viewer', status: 'active' })
    setCreateModalOpen(true)
  }

  const openEdit = (u) => {
    clearMessages()
    const safe = sanitizeUser(u)
    setEditingUser(safe)
    setEditForm({
      name: (safe.name ?? safe.full_name ?? safe.fullName ?? '').toString(),
      email: (safe.email ?? '').toString(),
      role: ROLE_OPTIONS.includes(safe.role) ? safe.role : 'viewer',
      status: (() => {
        const s = displayStatus(safe)
        return STATUS_OPTIONS.includes(s) ? s : 'active'
      })(),
    })
  }

  const handleCreateSubmit = async (e) => {
    e.preventDefault()
    clearMessages()
    setSaving(true)
    try {
      await api.post('users', {
        name: createForm.name.trim(),
        email: createForm.email.trim(),
        password: createForm.password,
        role: createForm.role,
        status: createForm.status,
      })
      setSuccessMessage('User created successfully.')
      setCreateModalOpen(false)
      await loadUsers()
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Failed to create user.'))
    } finally {
      setSaving(false)
    }
  }

  const handleEditSubmit = async (e) => {
    e.preventDefault()
    if (!editingUser?.id) return
    clearMessages()
    setSaving(true)
    try {
      await api.put(`users/${editingUser.id}`, {
        name: editForm.name.trim(),
        email: editForm.email.trim(),
        role: editForm.role,
        status: editForm.status,
      })
      setSuccessMessage('User updated successfully.')
      setEditingUser(null)
      await loadUsers()
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Failed to update user.'))
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
    if (!passwordModalUser?.id) return
    clearMessages()
    setSaving(true)
    try {
      await api.put(`users/${passwordModalUser.id}/password`, { password: newPassword })
      setSuccessMessage('Password updated successfully.')
      setPasswordModalUser(null)
      setNewPassword('')
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Failed to reset password.'))
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deleteConfirmUser?.id) return
    clearMessages()
    setSaving(true)
    try {
      await api.delete(`users/${deleteConfirmUser.id}`)
      setSuccessMessage('User deleted successfully.')
      setDeleteConfirmUser(null)
      await loadUsers()
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Failed to delete user.'))
    } finally {
      setSaving(false)
    }
  }

  if (authLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <LoadingState message="Checking session…" compact />
      </div>
    )
  }

  if (!isAdminWorkspace) {
    return (
      <div className="mx-auto max-w-lg space-y-6">
        <PageHeader eyebrow="Access" title="Users" description="Administrator-only area." />
        <Alert variant="error">You do not have permission to access this page.</Alert>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 lg:space-y-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <PageHeader
          eyebrow="Administration"
          title="Users"
          description="Create and manage accounts, roles, and access for your team."
        />
        <Button type="button" onClick={openCreate} disabled={loading}>
          Add user
        </Button>
      </div>

      {errorMessage ? <Alert variant="error">{errorMessage}</Alert> : null}
      {successMessage ? <Alert variant="success">{successMessage}</Alert> : null}

      <Card>
        <CardHeader>
          <CardTitle>Directory</CardTitle>
          <CardDescription>All users returned from the API (passwords are never shown).</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? <LoadingState message="Loading users…" compact /> : null}
          {!loading && users.length === 0 ? (
            <EmptyState title="No users yet" description="Add a user to get started." />
          ) : null}
          {!loading && users.length > 0 ? (
            <div className={dt.wrapFlush}>
              <table className={dt.table}>
                <thead>
                  <tr className={dt.theadRow}>
                    <th className={dt.th}>ID</th>
                    <th className={dt.th}>Name</th>
                    <th className={dt.th}>Email</th>
                    <th className={dt.th}>Role</th>
                    <th className={dt.th}>Status</th>
                    <th className={dt.th}>Created At</th>
                    <th className={`${dt.th} text-right`}>Actions</th>
                  </tr>
                </thead>
                <tbody className={dt.tbody}>
                  {users.map((u) => (
                    <tr key={u.id} className={dt.tr}>
                      <td className={`${dt.td} ${dt.tdNum} whitespace-nowrap`}>{u.id}</td>
                      <td className={dt.td}>{displayName(u)}</td>
                      <td className={dt.td}>{u.email ?? '—'}</td>
                      <td className={dt.td}>
                        <Badge variant={u.role === 'admin' ? 'primary' : 'muted'}>{u.role ?? '—'}</Badge>
                      </td>
                      <td className={dt.td}>
                        <Badge variant={displayStatus(u) === 'active' ? 'primary' : 'muted'}>{displayStatus(u)}</Badge>
                      </td>
                      <td className={`${dt.td} whitespace-nowrap text-slate-500`}>{formatDateTime(createdAt(u))}</td>
                      <td className={`${dt.td} text-right whitespace-nowrap`}>
                        <div className="flex flex-wrap justify-end gap-1">
                          <Button type="button" variant="ghost" size="sm" onClick={() => openEdit(u)}>
                            Edit
                          </Button>
                          <Button type="button" variant="ghost" size="sm" onClick={() => {
                            clearMessages()
                            setPasswordModalUser(sanitizeUser(u))
                            setNewPassword('')
                          }}>
                            Reset password
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:bg-red-50 hover:text-red-800"
                            onClick={() => {
                              clearMessages()
                              setDeleteConfirmUser(sanitizeUser(u))
                            }}
                          >
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Modal
        open={createModalOpen}
        onClose={() => !saving && setCreateModalOpen(false)}
        title="Create user"
        size="lg"
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="secondary" disabled={saving} onClick={() => setCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="create-user-form" disabled={saving}>
              {saving ? 'Saving…' : 'Create user'}
            </Button>
          </div>
        }
      >
        <form id="create-user-form" className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => void handleCreateSubmit(e)}>
          <div className="sm:col-span-2">
            <Input
              id="create-name"
              label="Name"
              required
              value={createForm.name}
              onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))}
              disabled={saving}
            />
          </div>
          <div className="sm:col-span-2">
            <Input
              id="create-email"
              label="Email"
              type="email"
              required
              value={createForm.email}
              onChange={(e) => setCreateForm((f) => ({ ...f, email: e.target.value }))}
              disabled={saving}
            />
          </div>
          <div className="sm:col-span-2">
            <Input
              id="create-password"
              label="Password"
              type="password"
              required
              minLength={8}
              value={createForm.password}
              onChange={(e) => setCreateForm((f) => ({ ...f, password: e.target.value }))}
              disabled={saving}
            />
          </div>
          <Select
            label="Role"
            value={createForm.role}
            onChange={(e) => setCreateForm((f) => ({ ...f, role: e.target.value }))}
            disabled={saving}
          >
            {ROLE_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </Select>
          <Select
            label="Status"
            value={createForm.status}
            onChange={(e) => setCreateForm((f) => ({ ...f, status: e.target.value }))}
            disabled={saving}
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </form>
      </Modal>

      <Modal
        open={Boolean(editingUser)}
        onClose={() => !saving && setEditingUser(null)}
        title="Edit user"
        size="lg"
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="secondary" disabled={saving} onClick={() => setEditingUser(null)}>
              Cancel
            </Button>
            <Button type="submit" form="edit-user-form" disabled={saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        }
      >
        <form id="edit-user-form" className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => void handleEditSubmit(e)}>
          <div className="sm:col-span-2">
            <Input
              id="edit-name"
              label="Name"
              required
              value={editForm.name}
              onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
              disabled={saving}
            />
          </div>
          <div className="sm:col-span-2">
            <Input
              id="edit-email"
              label="Email"
              type="email"
              required
              value={editForm.email}
              onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
              disabled={saving}
            />
          </div>
          <Select
            label="Role"
            value={editForm.role}
            onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value }))}
            disabled={saving}
          >
            {ROLE_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </Select>
          <Select
            label="Status"
            value={editForm.status}
            onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value }))}
            disabled={saving}
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </form>
      </Modal>

      <Modal
        open={Boolean(passwordModalUser)}
        onClose={() => {
          if (saving) return
          setPasswordModalUser(null)
          setNewPassword('')
        }}
        title="Reset password"
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={saving}
              onClick={() => {
                setPasswordModalUser(null)
                setNewPassword('')
              }}
            >
              Cancel
            </Button>
            <Button type="submit" form="reset-password-form" disabled={saving}>
              {saving ? 'Saving…' : 'Update password'}
            </Button>
          </div>
        }
      >
        <form id="reset-password-form" className="space-y-4" onSubmit={(e) => void handlePasswordSubmit(e)}>
          <p className="text-sm text-slate-600">
            Set a new password for <span className="font-medium text-slate-900">{passwordModalUser?.email}</span>.
          </p>
          <Input
            id="new-password"
            label="New password"
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            disabled={saving}
            autoComplete="new-password"
          />
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteConfirmUser)}
        onClose={() => !saving && setDeleteConfirmUser(null)}
        title="Delete user"
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="secondary" disabled={saving} onClick={() => setDeleteConfirmUser(null)}>
              Cancel
            </Button>
            <Button type="button" variant="danger" disabled={saving} onClick={() => void handleDeleteConfirm()}>
              {saving ? 'Deleting…' : 'Delete user'}
            </Button>
          </div>
        }
      >
        <p className="text-sm text-slate-700">
          Are you sure you want to delete{' '}
          <span className="font-semibold text-slate-900">{deleteConfirmUser ? displayName(deleteConfirmUser) : ''}</span>{' '}
          ({deleteConfirmUser?.email})? This action cannot be undone.
        </p>
      </Modal>
    </div>
  )
}
