import { useEffect, useMemo, useState } from 'react'
import api from '../api/axios'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { LoadingState } from '../components/ui/LoadingState'
import { PageHeader } from '../components/ui/PageHeader'
import { EmailPreviewDemoHint, FormalCalendlyEmailPreview } from '../components/email/FormalEmailPreview'
import { applyDemoVariables, buildPersonalizedCalendlyUrl } from '../utils/emailPreview'

const DYNAMIC_VARIABLES = ['{{firstName}}', '{{lastName}}', '{{email}}', '{{companyName}}', '{{phone}}']

const INSERT_TARGET_OPTIONS = [
  { key: 'email_subject', label: 'Subject' },
  { key: 'email_body', label: 'Body' },
  { key: 'footer_text', label: 'Footer' },
]

const DEFAULT_FORM = {
  calendly_url: 'https://calendly.com/tech-leadsiology/30min',
  email_subject: 'Schedule your meeting with us',
  email_body: 'Hi {{firstName}}, you can book a meeting with us using the button below.',
  button_text: 'Book a Meeting',
  primary_color: '#2563EB',
  secondary_color: '#F8FAFC',
  footer_text: 'Thank you for your time.',
  personalize_link: true,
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
  return undefined
}

function firstDefined(row, keys) {
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(row, key) && row[key] !== undefined && row[key] !== null) {
      return row[key]
    }
  }
  return undefined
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
      data.calendly_url !== undefined ||
      data.calendlyUrl !== undefined ||
      data.email_subject !== undefined ||
      data.emailSubject !== undefined
    ) {
      return data
    }
  }
  return data && typeof data === 'object' ? data : {}
}

function normalizeToForm(row) {
  const r = row && typeof row === 'object' ? row : {}
  const primary = firstDefined(r, ['primary_color', 'primaryColor'])
  const secondary = firstDefined(r, ['secondary_color', 'secondaryColor'])
  const personalizeRaw = pick(r, 'personalize_link', 'personalizeLink')
  const personalize =
    personalizeRaw === undefined || personalizeRaw === null
      ? DEFAULT_FORM.personalize_link
      : Boolean(personalizeRaw)

  return {
    calendly_url:
      String(pick(r, 'calendly_url', 'calendlyUrl') ?? DEFAULT_FORM.calendly_url).trim() ||
      DEFAULT_FORM.calendly_url,
    email_subject:
      String(pick(r, 'email_subject', 'emailSubject') ?? DEFAULT_FORM.email_subject).trim() ||
      DEFAULT_FORM.email_subject,
    email_body:
      String(pick(r, 'email_body', 'emailBody') ?? DEFAULT_FORM.email_body).trim() ||
      DEFAULT_FORM.email_body,
    button_text:
      String(pick(r, 'button_text', 'buttonText') ?? DEFAULT_FORM.button_text).trim() ||
      DEFAULT_FORM.button_text,
    primary_color:
      primary !== undefined && primary !== null && String(primary).trim() !== ''
        ? String(primary)
        : DEFAULT_FORM.primary_color,
    secondary_color:
      secondary !== undefined && secondary !== null && String(secondary).trim() !== ''
        ? String(secondary)
        : DEFAULT_FORM.secondary_color,
    footer_text:
      String(pick(r, 'footer_text', 'footerText') ?? DEFAULT_FORM.footer_text).trim() ||
      DEFAULT_FORM.footer_text,
    personalize_link: personalize,
  }
}

function appendVariableToField(current, variableToken) {
  const c = typeof current === 'string' ? current : ''
  if (c.length === 0) {
    return variableToken
  }
  return `${c} ${variableToken}`
}

export default function CalendlySettings() {
  const [formData, setFormData] = useState(DEFAULT_FORM)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [variableInsertTarget, setVariableInsertTarget] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setErrorMessage('')
      setSuccessMessage('')
      try {
        const { data } = await api.get('calendly-settings')
        if (cancelled) {
          return
        }
        const payload = extractSettingsPayload(data)
        setFormData(normalizeToForm(payload))
      } catch (err) {
        if (!cancelled) {
          setErrorMessage(getRequestErrorMessage(err, 'Failed to load Calendly template.'))
          setFormData(DEFAULT_FORM)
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

  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setSuccessMessage('')
    setErrorMessage('')
  }

  const handleChange = (field) => (e) => {
    updateField(field, e.target.value)
  }

  const handlePersonalizeChange = (e) => {
    updateField('personalize_link', e.target.checked)
  }

  const insertDynamicVariable = (variableToken) => {
    const field = variableInsertTarget ?? 'email_body'
    setFormData((prev) => ({
      ...prev,
      [field]: appendVariableToField(prev[field], variableToken),
    }))
    setSuccessMessage('')
    setErrorMessage('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSuccessMessage('')
    setErrorMessage('')

    const payload = {
      calendly_url: String(formData.calendly_url ?? '').trim(),
      email_subject: String(formData.email_subject ?? '').trim(),
      email_body: String(formData.email_body ?? '').trim(),
      button_text: String(formData.button_text ?? '').trim(),
      primary_color: String(formData.primary_color ?? DEFAULT_FORM.primary_color).trim(),
      secondary_color: String(formData.secondary_color ?? DEFAULT_FORM.secondary_color).trim(),
      footer_text: String(formData.footer_text ?? '').trim(),
      personalize_link: Boolean(formData.personalize_link),
    }

    if (!payload.calendly_url) {
      setErrorMessage('Calendly URL is required.')
      return
    }
    if (!payload.email_subject) {
      setErrorMessage('Email subject is required.')
      return
    }
    if (!payload.email_body) {
      setErrorMessage('Email body is required.')
      return
    }
    if (!payload.button_text) {
      setErrorMessage('Button text is required.')
      return
    }

    setSaving(true)
    try {
      const { data } = await api.put('calendly-settings', payload)
      if (data && typeof data === 'object') {
        const merged = normalizeToForm(extractSettingsPayload(data))
        setFormData((prev) => ({ ...prev, ...merged }))
      } else {
        setFormData(payload)
      }
      const msg =
        typeof data?.message === 'string' && data.message.trim()
          ? data.message.trim()
          : 'Calendly email template saved successfully.'
      setSuccessMessage(msg)
    } catch (err) {
      setErrorMessage(getRequestErrorMessage(err, 'Failed to save Calendly template.'))
    } finally {
      setSaving(false)
    }
  }

  const disabled = loading || saving

  const previewSubject = useMemo(() => applyDemoVariables(formData.email_subject), [formData.email_subject])
  const previewBody = useMemo(() => applyDemoVariables(formData.email_body), [formData.email_body])
  const previewFooter = useMemo(() => applyDemoVariables(formData.footer_text), [formData.footer_text])
  const previewButtonText = useMemo(() => applyDemoVariables(formData.button_text), [formData.button_text])
  const previewCalendlyUrl = useMemo(
    () => buildPersonalizedCalendlyUrl(formData.calendly_url, formData.personalize_link),
    [formData.calendly_url, formData.personalize_link],
  )

  return (
    <div className="space-y-8 lg:space-y-10">
      <PageHeader
        eyebrow="Content"
        title="Calendly Email Template"
        description="Design the dedicated email sent when you share a Calendly booking link with a contact. Separate from campaign email templates."
      />

      <Card>
        <CardHeader>
          <CardTitle>Template builder</CardTitle>
          <CardDescription>Edit the Calendly email on the left and preview it with sample contact data on the right.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <LoadingState message="Loading template…" compact />
          ) : (
            <div className="grid gap-8 lg:grid-cols-2 lg:gap-10">
              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
                {errorMessage ? <Alert variant="error">{errorMessage}</Alert> : null}
                {successMessage ? <Alert variant="success">{successMessage}</Alert> : null}

                <Input
                  id="calendly_url"
                  name="calendly_url"
                  label={
                    <>
                      Calendly URL <span className="text-red-600">*</span>
                    </>
                  }
                  type="url"
                  value={formData.calendly_url}
                  onChange={handleChange('calendly_url')}
                  disabled={disabled}
                  placeholder="https://calendly.com/your-account/meeting"
                />

                <Input
                  id="email_subject"
                  name="email_subject"
                  label={
                    <>
                      Email subject <span className="text-red-600">*</span>
                    </>
                  }
                  type="text"
                  value={formData.email_subject}
                  onChange={handleChange('email_subject')}
                  disabled={disabled}
                />

                <Input
                  id="email_body"
                  name="email_body"
                  label={
                    <>
                      Email body <span className="text-red-600">*</span>
                    </>
                  }
                  rows={6}
                  value={formData.email_body}
                  onChange={handleChange('email_body')}
                  disabled={disabled}
                />

                <Input
                  id="button_text"
                  name="button_text"
                  label={
                    <>
                      Button text <span className="text-red-600">*</span>
                    </>
                  }
                  type="text"
                  value={formData.button_text}
                  onChange={handleChange('button_text')}
                  disabled={disabled}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="primary_color" className="mb-1.5 block text-sm font-medium text-slate-900">
                      Primary color
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="primary_color"
                        type="color"
                        value={formData.primary_color}
                        onChange={(e) => updateField('primary_color', e.target.value)}
                        className="h-10 w-14 cursor-pointer rounded border border-slate-200"
                        disabled={disabled}
                      />
                      <Input
                        value={formData.primary_color}
                        onChange={(e) => updateField('primary_color', e.target.value)}
                        disabled={disabled}
                        className="font-mono"
                        label=""
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="secondary_color" className="mb-1.5 block text-sm font-medium text-slate-900">
                      Secondary color
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="secondary_color"
                        type="color"
                        value={formData.secondary_color}
                        onChange={(e) => updateField('secondary_color', e.target.value)}
                        className="h-10 w-14 cursor-pointer rounded border border-slate-200"
                        disabled={disabled}
                      />
                      <Input
                        value={formData.secondary_color}
                        onChange={(e) => updateField('secondary_color', e.target.value)}
                        disabled={disabled}
                        className="font-mono"
                        label=""
                      />
                    </div>
                  </div>
                </div>

                <Input
                  id="footer_text"
                  name="footer_text"
                  label="Footer text"
                  rows={3}
                  value={formData.footer_text}
                  onChange={handleChange('footer_text')}
                  disabled={disabled}
                />

                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm transition hover:border-slate-300 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60">
                  <input
                    id="personalize_link"
                    name="personalize_link"
                    type="checkbox"
                    checked={Boolean(formData.personalize_link)}
                    onChange={handlePersonalizeChange}
                    disabled={disabled}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500/20"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-slate-900">Personalize link</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
                      Prefill the Calendly booking URL with the contact&apos;s name and email when sending.
                    </span>
                  </span>
                </label>

                <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                  <h4 className="text-sm font-semibold text-slate-900">Dynamic variables</h4>
                  <p className="mt-1 text-xs text-slate-500">
                    Select a target field, then click a variable to insert it. If no target is selected, variables go
                    into <span className="font-medium text-slate-900">Body</span>.
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {INSERT_TARGET_OPTIONS.map((opt) => {
                      const isActive = variableInsertTarget === opt.key
                      return (
                        <Button
                          key={opt.key}
                          type="button"
                          variant={isActive ? 'primary' : 'secondary'}
                          size="sm"
                          onClick={() => setVariableInsertTarget((prev) => (prev === opt.key ? null : opt.key))}
                          disabled={disabled}
                        >
                          {opt.label}
                        </Button>
                      )
                    })}
                  </div>

                  <p className="mt-4 text-xs font-medium uppercase tracking-wide text-slate-500">Variables</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {DYNAMIC_VARIABLES.map((token) => (
                      <button
                        key={token}
                        type="button"
                        onClick={() => insertDynamicVariable(token)}
                        disabled={disabled}
                        className="rounded-full border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs font-medium text-slate-900 shadow-sm transition hover:border-blue-500/40 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {token}
                      </button>
                    ))}
                  </div>
                </div>

                <Button type="submit" disabled={disabled}>
                  {saving ? 'Saving…' : 'Save template'}
                </Button>
              </form>

              <div>
                <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">Live preview</h3>
                <FormalCalendlyEmailPreview
                  subject={previewSubject}
                  bodyText={previewBody}
                  footer={previewFooter}
                  buttonText={previewButtonText}
                  calendlyUrl={previewCalendlyUrl}
                  personalizeLink={formData.personalize_link}
                  primaryColor={formData.primary_color}
                  secondaryColor={formData.secondary_color}
                />
                <EmailPreviewDemoHint />
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
