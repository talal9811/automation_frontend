import { useEffect, useMemo, useState } from 'react'
import api from '../api/axios'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { Input } from '../components/ui/Input'
import { LoadingState } from '../components/ui/LoadingState'
import { PageHeader } from '../components/ui/PageHeader'
import { useAuth } from '../context/AuthContext'
import { tableClass as dt } from '../lib/tableClasses'
import { EmailPreviewDemoHint, FormalEmailPreview } from '../components/email/FormalEmailPreview'
import { applyDemoVariables, buildPreviewFooter, resolveFooterText } from '../utils/emailPreview'
import { formatDateTime } from '../utils/formatDate'
import { resolveWorkspaceRole } from '../utils/auth'

const DEFAULT_PRIMARY = '#1E40AF'
const DEFAULT_SECONDARY = '#F3F4F6'

const initialFormData = {
  template_name: '',
  subject: '',
  logo_url: '',
  primary_color: DEFAULT_PRIMARY,
  secondary_color: DEFAULT_SECONDARY,
  body_html: '',
  footer_text: '',
}

const DYNAMIC_VARIABLES = ['{{firstName}}', '{{lastName}}', '{{email}}', '{{companyName}}', '{{phone}}']

const INSERT_TARGET_OPTIONS = [
  { key: 'subject', label: 'Insert into subject' },
  { key: 'body_html', label: 'Insert into body' },
  { key: 'footer_text', label: 'Insert into footer' },
]

function appendVariableToField(current, variableToken) {
  const c = typeof current === 'string' ? current : ''
  if (c.length === 0) {
    return variableToken
  }
  return `${c} ${variableToken}`
}

function extractTemplatesList(data) {
  if (Array.isArray(data)) {
    return data
  }
  if (data && Array.isArray(data.templates)) {
    return data.templates
  }
  if (data && Array.isArray(data.data)) {
    return data.data
  }
  return []
}

function pick(row, ...keys) {
  for (const key of keys) {
    const v = row[key]
    if (v !== undefined && v !== null && v !== '') {
      return v
    }
  }
  return row[keys[0]]
}

function firstDefined(row, keys) {
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(row, key) && row[key] !== undefined && row[key] !== null) {
      return row[key]
    }
  }
  return undefined
}

function normalizeTemplateRow(row) {
  const primary = firstDefined(row, ['primary_color', 'primaryColor'])
  const secondary = firstDefined(row, ['secondary_color', 'secondaryColor'])
  const bodyRaw = firstDefined(row, ['body_html', 'bodyHtml'])
  const body = bodyRaw === undefined || bodyRaw === null ? '' : String(bodyRaw)

  return {
    id: pick(row, 'id'),
    template_name: String(pick(row, 'template_name', 'templateName') ?? '').trim(),
    subject: String(pick(row, 'subject') ?? '').trim(),
    logo_url: String(pick(row, 'logo_url', 'logoUrl') ?? '').trim(),
    primary_color:
      primary !== undefined && primary !== null && String(primary).trim() !== ''
        ? String(primary)
        : DEFAULT_PRIMARY,
    secondary_color:
      secondary !== undefined && secondary !== null && String(secondary).trim() !== ''
        ? String(secondary)
        : DEFAULT_SECONDARY,
    body_html: body,
    footer_text: resolveFooterText(row),
    createdAt: pick(row, 'created_at', 'createdAt'),
  }
}

function formatCell(value) {
  if (value === undefined || value === null || value === '') {
    return '—'
  }
  return String(value)
}

async function fetchTemplatesFromApi() {
  const { data } = await api.get('templates')
  return extractTemplatesList(data).map(normalizeTemplateRow)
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

function rowToFormData(row) {
  return {
    template_name: row.template_name,
    subject: row.subject,
    logo_url: row.logo_url,
    primary_color: row.primary_color,
    secondary_color: row.secondary_color,
    body_html: row.body_html,
    footer_text: row.footer_text,
  }
}

export default function EmailTemplateBuilder() {
  const { user } = useAuth()
  const canMutateTemplates = (() => {
    const r = resolveWorkspaceRole(user)
    return r === 'admin' || r === 'manager'
  })()

  const [formData, setFormData] = useState(initialFormData)
  const [loading, setLoading] = useState(false)
  const [editingTemplateId, setEditingTemplateId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [templates, setTemplates] = useState(undefined)
  const [variableInsertTarget, setVariableInsertTarget] = useState(null)

  useEffect(() => {
    let cancelled = false

    fetchTemplatesFromApi()
      .then((list) => {
        if (cancelled) {
          return
        }
        setTemplates(list)
        setErrorMessage('')
      })
      .catch((err) => {
        if (cancelled) {
          return
        }
        setErrorMessage(getRequestErrorMessage(err, 'Failed to load templates.'))
        setTemplates([])
      })

    return () => {
      cancelled = true
    }
  }, [])

  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const insertDynamicVariable = (variableToken) => {
    const field = variableInsertTarget ?? 'body_html'
    setFormData((prev) => ({
      ...prev,
      [field]: appendVariableToField(prev[field], variableToken),
    }))
  }

  const refreshTemplatesList = async () => {
    const list = await fetchTemplatesFromApi()
    setTemplates(list)
    setErrorMessage('')
  }

  const handleCancelEdit = () => {
    setEditingTemplateId(null)
    setFormData({ ...initialFormData })
    setVariableInsertTarget(null)
    setSuccessMessage('')
    setErrorMessage('')
  }

  const handleEdit = (row) => {
    if (!canMutateTemplates) return
    setSuccessMessage('')
    setErrorMessage('')
    setEditingTemplateId(row.id)
    setFormData(rowToFormData(row))
  }

  const handleDelete = async (id) => {
    if (!canMutateTemplates) return
    const confirmed = window.confirm('Are you sure you want to delete this template?')
    if (!confirmed) {
      return
    }

    setSuccessMessage('')
    setErrorMessage('')
    setDeletingId(id)

    try {
      await api.delete(`templates/${id}`)
      setSuccessMessage('Template deleted successfully.')
      if (editingTemplateId != null && String(editingTemplateId) === String(id)) {
        handleCancelEdit()
      }
      await refreshTemplatesList()
    } catch (err) {
      setErrorMessage(getRequestErrorMessage(err, 'Failed to delete template.'))
    } finally {
      setDeletingId(null)
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!canMutateTemplates) return
    setSuccessMessage('')
    setErrorMessage('')

    const name = formData.template_name.trim()
    const subject = formData.subject.trim()
    const body = formData.body_html.trim()

    if (!name || !subject || !body) {
      setErrorMessage('Please fill in template name, subject, and body HTML.')
      return
    }

    const payload = {
      template_name: name,
      subject,
      logo_url: formData.logo_url.trim(),
      primary_color: formData.primary_color,
      secondary_color: formData.secondary_color,
      body_html: body,
      footer_text: formData.footer_text,
    }

    const wasUpdate = editingTemplateId != null

    setLoading(true)
    try {
      if (wasUpdate) {
        await api.put(`templates/${editingTemplateId}`, payload)
        setSuccessMessage('Template updated successfully.')
      } else {
        await api.post('templates', payload)
        setSuccessMessage('Template saved successfully.')
      }

      setEditingTemplateId(null)
      setVariableInsertTarget(null)
      setFormData((prev) => ({
        ...initialFormData,
        primary_color: prev.primary_color,
        secondary_color: prev.secondary_color,
      }))

      try {
        await refreshTemplatesList()
      } catch (refreshErr) {
        setErrorMessage(
          getRequestErrorMessage(
            refreshErr,
            wasUpdate
              ? 'Template updated, but the list could not be refreshed.'
              : 'Template saved, but the list could not be refreshed.',
          ),
        )
      }
    } catch (err) {
      setErrorMessage(
        getRequestErrorMessage(err, wasUpdate ? 'Failed to update template.' : 'Failed to save template.'),
      )
    } finally {
      setLoading(false)
    }
  }

  const templatesReady = templates !== undefined
  const templatesList = templates ?? []
  const isBusy = loading || deletingId != null
  const isEditing = editingTemplateId != null

  const previewFormSource = useMemo(() => {
    if (canMutateTemplates) return formData
    if (templatesList.length > 0) return rowToFormData(templatesList[0])
    return initialFormData
  }, [canMutateTemplates, formData, templatesList])

  const previewSubject = useMemo(() => applyDemoVariables(previewFormSource.subject), [previewFormSource.subject])
  const previewBodyHtml = useMemo(() => applyDemoVariables(previewFormSource.body_html), [previewFormSource.body_html])
  const previewFooter = useMemo(() => buildPreviewFooter(previewFormSource), [previewFormSource])
  const logoUrlTrimmed = previewFormSource.logo_url.trim()

  const primaryColor = previewFormSource.primary_color || DEFAULT_PRIMARY
  const secondaryColor = previewFormSource.secondary_color || '#F8FAFC'

  return (
    <div className="space-y-8 lg:space-y-10">
      <PageHeader
        eyebrow="Content"
        title="Email templates"
        description="Create templates and preview how they look with sample merge data before sending campaigns."
      />

      <Card>
        <CardHeader>
          <CardTitle>Template builder</CardTitle>
          <CardDescription>Two-column layout: edit on the left, preview on the right.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-8 lg:grid-cols-2 lg:gap-10">
            {canMutateTemplates ? (
              <div>
              <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">
                {isEditing ? 'Edit template' : 'New template'}
              </h3>
              <form className="space-y-4" onSubmit={(e) => void handleSubmit(e)}>
                {successMessage ? <Alert variant="success">{successMessage}</Alert> : null}
                {errorMessage ? <Alert variant="error">{errorMessage}</Alert> : null}

                <Input
                  id="template_name"
                  label={
                    <>
                      Template name <span className="text-red-600">*</span>
                    </>
                  }
                  value={formData.template_name}
                  onChange={(e) => updateField('template_name', e.target.value)}
                  disabled={loading}
                  autoComplete="off"
                />

                <Input
                  id="subject"
                  label={
                    <>
                      Subject <span className="text-red-600">*</span>
                    </>
                  }
                  value={formData.subject}
                  onChange={(e) => updateField('subject', e.target.value)}
                  disabled={loading}
                />

                <Input
                  id="logo_url"
                  label="Logo URL"
                  type="url"
                  placeholder="https://…"
                  value={formData.logo_url}
                  onChange={(e) => updateField('logo_url', e.target.value)}
                  disabled={loading}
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
                        disabled={loading}
                      />
                      <Input
                        value={formData.primary_color}
                        onChange={(e) => updateField('primary_color', e.target.value)}
                        disabled={loading}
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
                        disabled={loading}
                      />
                      <Input
                        value={formData.secondary_color}
                        onChange={(e) => updateField('secondary_color', e.target.value)}
                        disabled={loading}
                        className="font-mono"
                        label=""
                      />
                    </div>
                  </div>
                </div>

                <Input
                  id="body_html"
                  label={
                    <>
                      Body HTML <span className="text-red-600">*</span>
                    </>
                  }
                  rows={8}
                  value={formData.body_html}
                  onChange={(e) => updateField('body_html', e.target.value)}
                  disabled={loading}
                  placeholder="<p>Hello {{firstName}}, …</p>"
                  className="font-mono"
                />

                <Input
                  id="footer_text"
                  label="Footer text"
                  rows={3}
                  value={formData.footer_text}
                  onChange={(e) => updateField('footer_text', e.target.value)}
                  disabled={loading}
                />

                <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                  <h4 className="text-sm font-semibold text-slate-900">Dynamic variables</h4>
                  <p className="mt-1 text-xs text-slate-500">
                    Choose where to insert, then click a variable. If no target is selected, variables go into{' '}
                    <span className="font-medium text-slate-900">Body</span>.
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
                          disabled={loading || deletingId != null}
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
                        disabled={loading || deletingId != null}
                        className="rounded-full border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs font-medium text-slate-900 shadow-sm transition hover:border-blue-500/40 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {token}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  <Button type="submit" disabled={loading || deletingId != null}>
                    {loading ? (isEditing ? 'Updating…' : 'Saving…') : isEditing ? 'Update template' : 'Save template'}
                  </Button>
                  {isEditing ? (
                    <Button type="button" variant="secondary" onClick={handleCancelEdit} disabled={loading || deletingId != null}>
                      Cancel edit
                    </Button>
                  ) : null}
                </div>
              </form>
            </div>
            ) : (
              <div className="space-y-4">
                <Alert variant="info" title="View-only access">
                  Creating, editing, or deleting templates is limited to managers and administrators. The preview uses your
                  first saved template when the builder is hidden.
                </Alert>
              </div>
            )}

            <div>
              <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">Live preview</h3>
              <FormalEmailPreview
                subject={previewSubject}
                primaryColor={primaryColor}
                secondaryColor={secondaryColor}
                footer={previewFooter}
                logoUrl={logoUrlTrimmed}
                bodyHtml={previewBodyHtml}
              />
              <EmailPreviewDemoHint />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Existing templates</CardTitle>
          <CardDescription>Templates returned from the API.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!templatesReady ? <LoadingState message="Loading templates…" compact /> : null}
          {templatesReady && templatesList.length === 0 ? (
            <EmptyState
              title="No templates yet"
              description={
                canMutateTemplates
                  ? 'Save a template using the builder above. It will appear in this list for editing or removal.'
                  : 'There are no templates yet. Ask a manager or administrator to add one.'
              }
            />
          ) : null}
          {templatesReady && templatesList.length > 0 ? (
            <div className={dt.wrapFlush}>
              <table className={`${dt.table} min-w-[720px]`}>
                <thead>
                  <tr className={dt.theadRow}>
                    <th className={dt.th}>ID</th>
                    <th className={dt.th}>Template name</th>
                    <th className={dt.th}>Subject</th>
                    <th className={dt.th}>Created</th>
                    {canMutateTemplates ? <th className={`${dt.th} text-right`}>Actions</th> : null}
                  </tr>
                </thead>
                <tbody className={dt.tbody}>
                  {templatesList.map((row) => {
                    const rowBusy = deletingId != null && String(deletingId) === String(row.id)
                    return (
                      <tr key={row.id ?? `${row.template_name}-${row.createdAt}`} className={dt.tr}>
                        <td className={`${dt.td} ${dt.tdNum} whitespace-nowrap`}>{formatCell(row.id)}</td>
                        <td className={`${dt.td} max-w-xs truncate`} title={formatCell(row.template_name)}>
                          {formatCell(row.template_name)}
                        </td>
                        <td className={`${dt.td} max-w-md truncate`} title={formatCell(row.subject)}>
                          {formatCell(row.subject)}
                        </td>
                        <td className={`${dt.td} whitespace-nowrap text-slate-500`}>{formatDateTime(row.createdAt)}</td>
                        {canMutateTemplates ? (
                          <td className={`${dt.td} text-right whitespace-nowrap`}>
                            <div className="flex flex-wrap justify-end gap-2">
                              <Button type="button" variant="secondary" size="sm" onClick={() => handleEdit(row)} disabled={isBusy}>
                                Edit
                              </Button>
                              <Button
                                type="button"
                                variant="danger"
                                size="sm"
                                onClick={() => void handleDelete(row.id)}
                                disabled={isBusy}
                              >
                                {rowBusy ? 'Deleting…' : 'Delete'}
                              </Button>
                            </div>
                          </td>
                        ) : null}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}
