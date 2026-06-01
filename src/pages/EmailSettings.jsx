import { useEffect, useState } from 'react'
import api from '../api/axios'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { LoadingState } from '../components/ui/LoadingState'
import { PageHeader } from '../components/ui/PageHeader'

const emptyForm = {
  sender_name: '',
  from_email: '',
  reply_to: '',
  default_footer: '',
}

function getRequestErrorMessage(err, fallback) {
  const data = err.response?.data
  return (
    (typeof data === 'object' && data !== null && data.message) ??
    (typeof data === 'object' && data !== null && data.error) ??
    (typeof data === 'string' ? data : null) ??
    err.message ??
    fallback
  )
}

function pick(row, ...keys) {
  for (const key of keys) {
    const v = row[key]
    if (v !== undefined && v !== null) {
      return v
    }
  }
  return ''
}

function extractSettingsPayload(data) {
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    if (data.settings && typeof data.settings === 'object') {
      return data.settings
    }
    if (data.data && typeof data.data === 'object' && !Array.isArray(data.data)) {
      return data.data
    }
    if (
      data.sender_name !== undefined ||
      data.from_email !== undefined ||
      data.fromEmail !== undefined
    ) {
      return data
    }
  }
  return data && typeof data === 'object' ? data : {}
}

function normalizeToForm(row) {
  const r = row && typeof row === 'object' ? row : {}
  return {
    sender_name: String(pick(r, 'sender_name', 'senderName') ?? '').trim() || '',
    from_email: String(pick(r, 'from_email', 'fromEmail') ?? '').trim() || '',
    reply_to: String(pick(r, 'reply_to', 'replyTo') ?? '').trim() || '',
    default_footer: String(pick(r, 'default_footer', 'defaultFooter') ?? '').trim() || '',
  }
}

export default function EmailSettings() {
  const [formData, setFormData] = useState(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setErrorMessage('')
      setSuccessMessage('')
      try {
        const { data } = await api.get('email-settings')
        if (cancelled) {
          return
        }
        const payload = extractSettingsPayload(data)
        setFormData(normalizeToForm(payload))
      } catch (err) {
        if (!cancelled) {
          setErrorMessage(getRequestErrorMessage(err, 'Failed to load email settings.'))
          setFormData(emptyForm)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [])

  const handleChange = (field) => (e) => {
    const value = e.target.value
    setFormData((prev) => ({ ...prev, [field]: value }))
    setSuccessMessage('')
    setErrorMessage('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSuccessMessage('')
    setErrorMessage('')

    const senderName = String(formData.sender_name ?? '').trim()
    const fromEmail = String(formData.from_email ?? '').trim()

    if (!senderName) {
      setErrorMessage('Sender name is required.')
      return
    }
    if (!fromEmail) {
      setErrorMessage('From email is required.')
      return
    }

    const payload = {
      sender_name: senderName,
      from_email: fromEmail,
      reply_to: String(formData.reply_to ?? '').trim(),
      default_footer: String(formData.default_footer ?? '').trim(),
    }

    setSaving(true)
    try {
      const { data } = await api.put('email-settings', payload)
      if (data && typeof data === 'object') {
        const merged = normalizeToForm(extractSettingsPayload(data))
        setFormData((prev) => ({ ...prev, ...merged }))
      } else {
        setFormData(payload)
      }
      const msg =
        typeof data?.message === 'string' && data.message.trim()
          ? data.message.trim()
          : 'Email settings saved successfully.'
      setSuccessMessage(msg)
    } catch (err) {
      setErrorMessage(getRequestErrorMessage(err, 'Failed to save email settings.'))
    } finally {
      setSaving(false)
    }
  }

  const disabled = loading || saving

  return (
    <div className="mx-auto max-w-2xl space-y-8 lg:space-y-10">
      <PageHeader
        eyebrow="Configuration"
        title="Email settings"
        description="Configure the default sender identity and footer used for outbound email."
      />

      <Card>
        <CardHeader>
          <CardTitle>Sender defaults</CardTitle>
          <CardDescription>These values apply when templates do not override them.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <LoadingState message="Loading settings…" compact />
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
              {errorMessage ? <Alert variant="error">{errorMessage}</Alert> : null}
              {successMessage ? <Alert variant="success">{successMessage}</Alert> : null}

              <Input
                id="sender_name"
                name="sender_name"
                label={
                  <>
                    Sender name <span className="text-red-600">*</span>
                  </>
                }
                type="text"
                autoComplete="organization"
                value={formData.sender_name}
                onChange={handleChange('sender_name')}
                disabled={disabled}
              />

              <Input
                id="from_email"
                name="from_email"
                label={
                  <>
                    From email <span className="text-red-600">*</span>
                  </>
                }
                type="email"
                autoComplete="email"
                value={formData.from_email}
                onChange={handleChange('from_email')}
                disabled={disabled}
              />

              <Input
                id="reply_to"
                name="reply_to"
                label="Reply-to"
                type="email"
                autoComplete="email"
                value={formData.reply_to}
                onChange={handleChange('reply_to')}
                disabled={disabled}
                placeholder="optional@example.com"
                hint="Optional. Replies from recipients go here instead of the from address when supported."
              />

              <Input
                id="default_footer"
                name="default_footer"
                label="Default footer"
                rows={5}
                value={formData.default_footer}
                onChange={handleChange('default_footer')}
                disabled={disabled}
                placeholder="Text appended to outgoing emails when no template footer is set."
              />

          

              <Button type="submit" disabled={disabled}>
                {saving ? 'Saving…' : 'Save settings'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
