import { useEffect, useState } from 'react'
import api from '../api/axios'
import { Alert } from '../components/ui/Alert'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { Input } from '../components/ui/Input'
import { LoadingState } from '../components/ui/LoadingState'
import { PageHeader } from '../components/ui/PageHeader'
import { tableClass as dt } from '../lib/tableClasses'
import { formatDateTime } from '../utils/formatDate'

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

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadUsers = async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get('admin/users')
      setUsers(Array.isArray(data.users) ? data.users : [])
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load users.'))
      setUsers([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadUsers()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setSaving(true)
    try {
      await api.post('admin/users', { email: email.trim(), password })
      setSuccess('User created successfully.')
      setEmail('')
      setPassword('')
      await loadUsers()
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create user.'))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this user? They will no longer be able to sign in.')) return
    setDeletingId(id)
    setError('')
    setSuccess('')
    try {
      await api.delete(`admin/users/${id}`)
      setSuccess('User removed.')
      await loadUsers()
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete user.'))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 lg:space-y-10">
      <PageHeader
        eyebrow="Access"
        title="Team & users"
        description="Create accounts for people who should access the user portal. Administrator accounts keep full automation access."
      />

      <Card>
        <CardHeader>
          <CardTitle>Invite user</CardTitle>
          <CardDescription>Minimum password length: 8 characters.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void handleCreate(e)} className="grid gap-4 sm:grid-cols-2">
            {error ? (
              <div className="sm:col-span-2">
                <Alert variant="error">{error}</Alert>
              </div>
            ) : null}
            {success ? (
              <div className="sm:col-span-2">
                <Alert variant="success">{success}</Alert>
              </div>
            ) : null}
            <Input
              id="new-email"
              label="Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={saving}
              placeholder="colleague@company.com"
            />
            <Input
              id="new-password"
              label="Initial password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={saving}
              placeholder="••••••••"
              hint="Minimum 8 characters. Share credentials through a secure channel."
            />
            <div className="sm:col-span-2">
              <Button type="submit" disabled={saving}>
                {saving ? 'Creating…' : 'Create user'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>All accounts</CardTitle>
          <CardDescription>Portal users and administrators returned from the API.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? <LoadingState message="Loading users…" compact /> : null}
          {!loading && users.length === 0 ? (
            <EmptyState
              title="No user accounts yet"
              description="Create the first user with the form above. Administrators are managed separately if your API restricts that."
            />
          ) : null}
          {!loading && users.length > 0 ? (
            <div className={dt.wrapFlush}>
              <table className={dt.table}>
                <thead>
                  <tr className={dt.theadRow}>
                    <th className={dt.th}>ID</th>
                    <th className={dt.th}>Email</th>
                    <th className={dt.th}>Role</th>
                    <th className={dt.th}>Created</th>
                    <th className={`${dt.th} text-right`}>Actions</th>
                  </tr>
                </thead>
                <tbody className={dt.tbody}>
                  {users.map((u) => (
                    <tr key={u.id} className={dt.tr}>
                      <td className={`${dt.td} ${dt.tdNum} whitespace-nowrap`}>{u.id}</td>
                      <td className={dt.td}>{u.email}</td>
                      <td className={dt.td}>
                        <Badge variant={u.role === 'admin' ? 'primary' : 'muted'}>{u.role}</Badge>
                      </td>
                      <td className={`${dt.td} whitespace-nowrap text-slate-500`}>{formatDateTime(u.created_at)}</td>
                      <td className={`${dt.td} text-right whitespace-nowrap`}>
                        {u.role === 'user' ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:bg-red-50 hover:text-red-800"
                            onClick={() => void handleDelete(u.id)}
                            disabled={deletingId === u.id}
                          >
                            {deletingId === u.id ? 'Deleting…' : 'Delete'}
                          </Button>
                        ) : (
                          <span className="text-xs text-slate-500">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}
