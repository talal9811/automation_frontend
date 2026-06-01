import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { PageHeader } from '../components/ui/PageHeader'
import { Badge } from '../components/ui/Badge'

function getErrorMessage(err, fallback) {
  const data = err.response?.data
  if (typeof data === 'string') return data
  if (data && typeof data === 'object') {
    if (typeof data.error === 'string') return data.error
    if (typeof data.message === 'string') return data.message
    const details = data.details
    if (details && typeof details === 'object' && Array.isArray(details.formErrors)) {
      const fe = details.formErrors.filter(Boolean)
      if (fe.length) return fe.join(', ')
    }
  }
  return err.message || fallback
}

export default function UserProfile() {
  const { user, refreshUser } = useAuth()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.')
      return
    }
    setLoading(true)
    try {
      await api.post('auth/change-password', {
        currentPassword,
        current_password: currentPassword,
        newPassword,
        new_password: newPassword,
      })
      setSuccess('Password updated. Use your new password next time you sign in.')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      await refreshUser()
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update password.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-8 lg:space-y-10">
      <PageHeader
        eyebrow="Account"
        title="Profile"
        description="Manage your account security and password."
      />

      <Card>
        <CardHeader>
          <CardTitle>Your details</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="space-y-3 rounded-2xl border border-slate-200/90 bg-slate-50/90 p-4 text-sm shadow-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Email</dt>
              <dd className="font-medium text-slate-900">{user?.email}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">Role</dt>
              <dd>
                <Badge variant="primary" className="capitalize">
                  {user?.role}
                </Badge>
              </dd>
            </div>
          </dl>

          <h3 className="mt-8 text-xs font-semibold uppercase tracking-wider text-slate-500">Change password</h3>
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
            {error ? <Alert variant="error">{error}</Alert> : null}
            {success ? <Alert variant="success">{success}</Alert> : null}

            <Input
              id="cur-pw"
              label="Current password"
              type="password"
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              disabled={loading}
            />
            <Input
              id="new-pw"
              label="New password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={loading}
            />
            <Input
              id="conf-pw"
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={loading}
            />
            <Button type="submit" disabled={loading} className="w-full sm:w-auto">
              {loading ? 'Saving…' : 'Update password'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
