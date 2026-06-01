import { useEffect, useMemo, useRef, useState } from 'react'
import api from '../api/axios'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { Modal } from '../components/ui/Modal'
import { Select } from '../components/ui/Select'
import { EmptyState } from '../components/ui/EmptyState'
import { LoadingState } from '../components/ui/LoadingState'
import { PageHeader } from '../components/ui/PageHeader'
import { useAuth } from '../context/AuthContext'
import { EmailPreviewDemoHint, FormalEmailPreview } from '../components/email/FormalEmailPreview'
import { applyDemoVariables, buildPreviewFooter, resolveFooterText } from '../utils/emailPreview'
import { formatDateTime } from '../utils/formatDate'
import { resolveWorkspaceRole } from '../utils/auth'

const DEFAULT_PRIMARY = '#1E40AF'
const DEFAULT_SECONDARY = '#F3F4F6'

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

function extractUploadedFilesList(data) {
  if (Array.isArray(data)) {
    return data
  }
  if (data && Array.isArray(data.uploadedFiles)) {
    return data.uploadedFiles
  }
  if (data && Array.isArray(data.files)) {
    return data.files
  }
  if (data && Array.isArray(data.data)) {
    return data.data
  }
  return []
}

function firstDefined(row, keys) {
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(row, key) && row[key] !== undefined && row[key] !== null) {
      return row[key]
    }
  }
  return undefined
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

function normalizeTemplate(row) {
  const primary = firstDefined(row, ['primary_color', 'primaryColor'])
  const secondary = firstDefined(row, ['secondary_color', 'secondaryColor'])
  const bodyRaw = firstDefined(row, ['body_html', 'bodyHtml'])
  const body = bodyRaw === undefined || bodyRaw === null ? '' : String(bodyRaw)
  const subjectRaw = firstDefined(row, ['subject'])
  const subject =
    subjectRaw !== undefined && subjectRaw !== null ? String(subjectRaw) : String(pick(row, 'subject') ?? '')

  return {
    id: pick(row, 'id'),
    templateName: pick(row, 'template_name', 'templateName'),
    subject: subject.trim(),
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
  }
}

function normalizeUploadedFile(row) {
  const contactsRaw = firstDefined(row, [
    'contacts_count',
    'contactsCount',
    'contact_count',
    'contactCount',
  ])
  const contactsNum =
    contactsRaw !== undefined && contactsRaw !== null && contactsRaw !== ''
      ? Number(contactsRaw)
      : NaN
  return {
    id: pick(row, 'id'),
    originalName: pick(row, 'original_name', 'originalName', 'filename', 'name'),
    createdAt: pick(row, 'created_at', 'createdAt'),
    contactsCount: Number.isFinite(contactsNum) ? contactsNum : undefined,
  }
}

function extractSingleUploadedFilePayload(data) {
  if (data && typeof data === 'object' && data.id !== undefined && !Array.isArray(data)) {
    return data
  }
  if (data && typeof data === 'object' && data.uploadedFile) {
    return data.uploadedFile
  }
  if (data && typeof data === 'object' && data.file) {
    return data.file
  }
  if (data && typeof data === 'object' && data.data && typeof data.data === 'object' && !Array.isArray(data.data)) {
    return data.data
  }
  return data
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

function formatOptionPart(value) {
  if (value === undefined || value === null) {
    return '—'
  }
  return String(value).trim() || '—'
}

function formatUploadedFileLabel(file) {
  const name = formatOptionPart(file.originalName)
  const idPart = file.id !== undefined && file.id !== null ? String(file.id) : '—'
  const datePart = formatDateTime(file.createdAt)
  return `${name} - File ID: ${idPart} - ${datePart}`
}

function formatFailedEmailEntry(entry) {
  if (typeof entry === 'string') {
    return entry
  }
  if (entry && typeof entry === 'object') {
    return JSON.stringify(entry)
  }
  return String(entry)
}

function StepBadge({ n, active, done }) {
  return (
    <span
      className={[
        'flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-sm font-bold shadow-sm',
        done ? 'bg-emerald-600 text-white' : active ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500',
      ].join(' ')}
    >
      {done ? '✓' : n}
    </span>
  )
}

function FileMetaRow({ label, value, mono }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className={['text-sm font-semibold text-slate-900', mono ? 'font-mono tabular-nums' : ''].filter(Boolean).join(' ')}>
        {value}
      </dd>
    </div>
  )
}

export default function SendEmails() {
  const { user } = useAuth()
  const workspaceRole = resolveWorkspaceRole(user)
  const canSendEmails = workspaceRole === 'admin' || workspaceRole === 'manager'

  const [templates, setTemplates] = useState([])
  const [uploadedFiles, setUploadedFiles] = useState([])
  const [selectedTemplateId, setSelectedTemplateId] = useState('')
  const [selectedUploadedFileId, setSelectedUploadedFileId] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [sendResult, setSendResult] = useState(null)
  const [confirmModalOpen, setConfirmModalOpen] = useState(false)
  const [modalSendError, setModalSendError] = useState('')
  const [resolvedContactsCount, setResolvedContactsCount] = useState(null)
  const [contactsCountLoading, setContactsCountLoading] = useState(false)
  const [contactsCountFetchError, setContactsCountFetchError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setErrorMessage('')

      try {
        const [templatesRes, filesRes] = await Promise.all([api.get('templates'), api.get('uploaded-files')])
        if (cancelled) {
          return
        }
        setTemplates(extractTemplatesList(templatesRes.data).map(normalizeTemplate))
        setUploadedFiles(extractUploadedFilesList(filesRes.data).map(normalizeUploadedFile))
      } catch (err) {
        if (cancelled) {
          return
        }
        setErrorMessage(getRequestErrorMessage(err, 'Failed to load templates and uploaded files.'))
        setTemplates([])
        setUploadedFiles([])
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    const tid = window.setTimeout(() => void load(), 0)

    return () => {
      cancelled = true
      window.clearTimeout(tid)
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    const tid = window.setTimeout(() => {
      if (cancelled) {
        return
      }

      if (selectedUploadedFileId === '' || selectedUploadedFileId === null || selectedUploadedFileId === undefined) {
        setResolvedContactsCount(null)
        setContactsCountLoading(false)
        setContactsCountFetchError('')
        return
      }

      const selected = uploadedFiles.find((f) => String(f.id) === String(selectedUploadedFileId))
      if (!selected) {
        setResolvedContactsCount(null)
        setContactsCountLoading(false)
        setContactsCountFetchError('')
        return
      }

      if (selected.contactsCount !== undefined && selected.contactsCount !== null) {
        setResolvedContactsCount(Number(selected.contactsCount))
        setContactsCountLoading(false)
        setContactsCountFetchError('')
        return
      }

      async function fetchFileDetails() {
        setContactsCountLoading(true)
        setContactsCountFetchError('')
        try {
          const { data } = await api.get(`uploaded-files/${selectedUploadedFileId}`)
          if (cancelled) {
            return
          }
          const row = extractSingleUploadedFilePayload(data)
          const normalized = normalizeUploadedFile(row)
          if (normalized.contactsCount !== undefined && normalized.contactsCount !== null) {
            setResolvedContactsCount(Number(normalized.contactsCount))
          } else {
            setResolvedContactsCount(null)
          }
        } catch (err) {
          if (!cancelled) {
            setResolvedContactsCount(null)
            setContactsCountFetchError(getRequestErrorMessage(err, 'Could not load file details.'))
          }
        } finally {
          if (!cancelled) {
            setContactsCountLoading(false)
          }
        }
      }

      void fetchFileDetails()
    }, 0)

    return () => {
      cancelled = true
      window.clearTimeout(tid)
    }
  }, [selectedUploadedFileId, uploadedFiles])

  const selectionKey = `${String(selectedTemplateId)}|${String(selectedUploadedFileId)}`
  const prevSelectionKeyRef = useRef(selectionKey)

  useEffect(() => {
    if (confirmModalOpen && prevSelectionKeyRef.current !== selectionKey) {
      setConfirmModalOpen(false)
      setModalSendError('')
    }
    prevSelectionKeyRef.current = selectionKey
  }, [selectionKey, confirmModalOpen])

  function validateSendSelection() {
    if (selectedTemplateId === '' || selectedTemplateId === null || selectedTemplateId === undefined) {
      return { ok: false, message: 'Please select an email template.' }
    }

    if (selectedUploadedFileId === '' || selectedUploadedFileId === null || selectedUploadedFileId === undefined) {
      return { ok: false, message: 'Please select an uploaded Excel file.' }
    }

    const templateId = Number(selectedTemplateId)
    if (!Number.isFinite(templateId)) {
      return { ok: false, message: 'Invalid template selection.' }
    }

    const uploadedFileId = Number(selectedUploadedFileId)
    if (!Number.isFinite(uploadedFileId)) {
      return { ok: false, message: 'Invalid uploaded file selection.' }
    }

    return { ok: true, templateId, uploadedFileId }
  }

  const handleOpenConfirmModal = () => {
    if (!canSendEmails) return
    setErrorMessage('')
    setSuccessMessage('')
    setSendResult(null)
    setModalSendError('')

    const validation = validateSendSelection()
    if (!validation.ok) {
      setErrorMessage(validation.message)
      return
    }

    setConfirmModalOpen(true)
  }

  const handleCloseConfirmModal = () => {
    if (sending) {
      return
    }
    setConfirmModalOpen(false)
    setModalSendError('')
  }

  const handleConfirmSendEmails = async () => {
    if (!canSendEmails || sending) return
    const validation = validateSendSelection()
    if (!validation.ok) {
      setModalSendError(validation.message)
      return
    }

    setModalSendError('')
    setErrorMessage('')
    setSending(true)

    try {
      const { data } = await api.post('emails/send', {
        templateId: validation.templateId,
        uploadedFileId: validation.uploadedFileId,
      })
      setSendResult(data ?? null)
      setSuccessMessage(typeof data?.message === 'string' ? data.message : 'Emails sent successfully.')
      setConfirmModalOpen(false)
    } catch (err) {
      const msg = getRequestErrorMessage(err, 'Failed to send emails.')
      setModalSendError(msg)
    } finally {
      setSending(false)
    }
  }

  const failedEmails =
    sendResult && Array.isArray(sendResult.failedEmails) ? sendResult.failedEmails : null

  const selectedTemplate = useMemo(() => {
    if (selectedTemplateId === '' || selectedTemplateId === null || selectedTemplateId === undefined) {
      return null
    }
    return templates.find((t) => String(t.id) === String(selectedTemplateId)) ?? null
  }, [templates, selectedTemplateId])

  const selectedUploadedFile = useMemo(() => {
    if (selectedUploadedFileId === '' || selectedUploadedFileId === null || selectedUploadedFileId === undefined) {
      return null
    }
    return uploadedFiles.find((f) => String(f.id) === String(selectedUploadedFileId)) ?? null
  }, [uploadedFiles, selectedUploadedFileId])

  const previewSubject = useMemo(
    () => (selectedTemplate ? applyDemoVariables(selectedTemplate.subject) : ''),
    [selectedTemplate],
  )
  const previewBodyHtml = useMemo(
    () => (selectedTemplate ? applyDemoVariables(selectedTemplate.body_html) : ''),
    [selectedTemplate],
  )
  const previewFooter = useMemo(
    () => (selectedTemplate ? buildPreviewFooter(selectedTemplate) : ''),
    [selectedTemplate],
  )
  const logoUrlTrimmed = selectedTemplate?.logo_url?.trim() ?? ''

  const canOpenSend =
    canSendEmails &&
    !loading &&
    !sending &&
    !confirmModalOpen &&
    templates.length > 0 &&
    uploadedFiles.length > 0 &&
    selectedTemplateId !== '' &&
    selectedUploadedFileId !== ''

  const contactsCountLabel = contactsCountLoading
    ? 'Loading…'
    : resolvedContactsCount !== null && Number.isFinite(resolvedContactsCount)
      ? String(resolvedContactsCount)
      : '—'

  const step1Done = Boolean(selectedTemplate)
  const step2Done = Boolean(selectedUploadedFile)
  const step3Active = step1Done && step2Done

  const controlsDisabled = loading || sending || confirmModalOpen

  return (
    <div className="relative mx-auto max-w-4xl space-y-8 px-0 sm:px-1 lg:space-y-10">
      <PageHeader
        eyebrow="Campaign"
        title="Send emails"
        description="Follow three simple steps: pick a template, choose your contact file, preview the message, and send."
      />

      {loading ? (
        <Card className="border-slate-200/90 shadow-sm">
          <CardContent className="py-2">
            <LoadingState message="Loading templates and uploaded files…" compact />
          </CardContent>
        </Card>
      ) : null}

      {!loading && errorMessage && !confirmModalOpen ? (
        <Alert variant="error">{errorMessage}</Alert>
      ) : null}

      {!loading ? (
        <div className="space-y-6 lg:space-y-8">
          {/* Step 1 */}
          <Card className="overflow-hidden border-slate-200/90 shadow-sm">
            <CardHeader className="border-b border-slate-100 bg-white pb-4">
              <div className="flex items-start gap-4">
                <StepBadge n={1} active={!step1Done} done={step1Done} />
                <div className="min-w-0 flex-1">
                  <CardTitle className="text-lg">Choose email template</CardTitle>
                  <CardDescription className="mt-1">
                    Select the design and copy your recipients will receive.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="bg-white pt-6">
              <Select
                id="template-select"
                label="Email template"
                value={selectedTemplateId}
                onChange={(e) => {
                  setSelectedTemplateId(e.target.value)
                  setErrorMessage('')
                  setSuccessMessage('')
                  setSendResult(null)
                }}
                disabled={controlsDisabled || templates.length === 0}
              >
                <option value="">{templates.length === 0 ? 'No templates available' : 'Select a template…'}</option>
                {templates.map((t) => {
                  const label = `${formatOptionPart(t.templateName)} — ${formatOptionPart(t.subject)}`
                  return (
                    <option key={String(t.id)} value={String(t.id)}>
                      {label}
                    </option>
                  )
                })}
              </Select>
              {selectedTemplate ? (
                <p className="mt-3 rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-3 text-sm text-slate-600">
                  Subject: <span className="font-medium text-slate-900">{formatOptionPart(selectedTemplate.subject)}</span>
                </p>
              ) : null}
            </CardContent>
          </Card>

          {/* Step 2 */}
          <Card className="overflow-hidden border-slate-200/90 shadow-sm">
            <CardHeader className="border-b border-slate-100 bg-white pb-4">
              <div className="flex items-start gap-4">
                <StepBadge n={2} active={step1Done && !step2Done} done={step2Done} />
                <div className="min-w-0 flex-1">
                  <CardTitle className="text-lg">Choose uploaded file</CardTitle>
                  <CardDescription className="mt-1">
                    Every contact row in this Excel file will receive the email.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 bg-white pt-6">
              <Select
                id="uploaded-file-select"
                label="Uploaded Excel file"
                value={selectedUploadedFileId}
                onChange={(e) => {
                  setSelectedUploadedFileId(e.target.value)
                  setErrorMessage('')
                  setSuccessMessage('')
                  setSendResult(null)
                }}
                disabled={controlsDisabled || uploadedFiles.length === 0}
              >
                <option value="">
                  {uploadedFiles.length === 0 ? 'No uploaded files available' : 'Select an uploaded file…'}
                </option>
                {uploadedFiles.map((f) => (
                  <option key={String(f.id)} value={String(f.id)}>
                    {formatUploadedFileLabel(f)}
                  </option>
                ))}
              </Select>

              {selectedUploadedFile ? (
                <dl className="space-y-3 rounded-2xl border border-slate-200/90 bg-slate-50/60 p-4">
                  <FileMetaRow label="File name" value={formatOptionPart(selectedUploadedFile.originalName)} />
                  <FileMetaRow label="File ID" value={formatOptionPart(selectedUploadedFile.id)} mono />
                  <FileMetaRow label="Contacts" value={contactsCountLabel} mono />
                  {selectedUploadedFile.createdAt ? (
                    <FileMetaRow label="Uploaded" value={formatDateTime(selectedUploadedFile.createdAt)} />
                  ) : null}
                </dl>
              ) : null}

              {selectedUploadedFile && contactsCountFetchError ? (
                <p className="text-xs text-amber-800">{contactsCountFetchError}</p>
              ) : null}
            </CardContent>
          </Card>

          {/* Step 3 */}
          <Card className="overflow-hidden border-slate-200/90 shadow-sm">
            <CardHeader className="border-b border-slate-100 bg-white pb-4">
              <div className="flex items-start gap-4">
                <StepBadge n={3} active={step3Active} done={Boolean(successMessage && sendResult)} />
                <div className="min-w-0 flex-1">
                  <CardTitle className="text-lg">Preview &amp; send</CardTitle>
                  <CardDescription className="mt-1">
                    Review how the email looks with sample contact data, then send when you are ready.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6 bg-white pt-6">
              {!selectedTemplate ? (
                <EmptyState
                  title="Select a template first"
                  description="Complete step 1 to preview the subject, body, logo, and footer with demo merge fields."
                  className="rounded-2xl border border-dashed border-slate-200 py-12"
                />
              ) : (
                <>
                  <FormalEmailPreview
                    className="rounded-2xl shadow-md"
                    subject={previewSubject}
                    primaryColor={selectedTemplate.primary_color || '#1E40AF'}
                    secondaryColor={selectedTemplate.secondary_color || '#F8FAFC'}
                    footer={previewFooter}
                    logoUrl={logoUrlTrimmed}
                    bodyHtml={previewBodyHtml}
                  />
                  <EmailPreviewDemoHint />
                </>
              )}

              {canSendEmails ? (
                <div className="flex flex-col gap-4 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-slate-600">
                    {step3Active
                      ? 'Ready to send. You will confirm template and file details before anything goes out.'
                      : 'Select a template and file to enable sending.'}
                  </p>
                  <Button
                    type="button"
                    size="lg"
                    className="w-full sm:w-auto"
                    onClick={handleOpenConfirmModal}
                    disabled={!canOpenSend}
                  >
                    Send emails
                  </Button>
                </div>
              ) : (
                <Alert variant="info" title="Preview only">
                  Sending campaigns is limited to managers and administrators. You can still review templates and
                  files above.
                </Alert>
              )}

              {successMessage && sendResult && !sending ? (
                <Card className="border-emerald-200/90 bg-emerald-50/40 shadow-none">
                  <CardContent className="space-y-4 pt-6">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                        ✓
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-emerald-950">Send complete</p>
                        <p className="mt-1 text-sm text-emerald-900/90">{successMessage}</p>
                      </div>
                    </div>
                    <dl className="grid gap-3 text-sm sm:grid-cols-2">
                      {sendResult.sentCount !== undefined && sendResult.sentCount !== null ? (
                        <div className="rounded-xl border border-emerald-100 bg-white p-4 shadow-sm">
                          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Sent</dt>
                          <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                            {String(sendResult.sentCount)}
                          </dd>
                        </div>
                      ) : null}
                      {sendResult.failedCount !== undefined && sendResult.failedCount !== null ? (
                        <div className="rounded-xl border border-emerald-100 bg-white p-4 shadow-sm">
                          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Failed</dt>
                          <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                            {String(sendResult.failedCount)}
                          </dd>
                        </div>
                      ) : null}
                    </dl>
                    {failedEmails && failedEmails.length > 0 ? (
                      <div className="overflow-hidden rounded-xl border border-amber-200 bg-amber-50/80">
                        <p className="border-b border-amber-100 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-amber-900">
                          Failed emails
                        </p>
                        <ul className="max-h-48 list-inside list-disc space-y-1 overflow-y-auto px-4 py-3 text-sm text-amber-950">
                          {failedEmails.map((entry, index) => (
                            <li key={`${String(entry)}-${index}`} className="break-all">
                              {formatFailedEmailEntry(entry)}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              ) : null}

                
            </CardContent>
          </Card>
        </div>
      ) : null}

      <Modal
        open={canSendEmails && confirmModalOpen && Boolean(selectedTemplate && selectedUploadedFile)}
        onClose={handleCloseConfirmModal}
        title="Confirm send"
        titleId="send-confirm-title"
        size="lg"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
            <Button type="button" variant="secondary" onClick={handleCloseConfirmModal} disabled={sending}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={() => void handleConfirmSendEmails()}
              disabled={sending}
            >
              {sending ? 'Sending…' : 'Confirm send'}
            </Button>
          </div>
        }
      >
        <p className="text-sm leading-relaxed text-slate-600">
          Review the campaign details below. This action cannot be undone for contacts already emailed.
        </p>

        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <p className="font-semibold text-amber-900">Warning</p>
          <p className="mt-1">
            You are about to send this email to all contacts in the selected Excel file.
          </p>
        </div>

        <dl className="mt-5 grid gap-4 rounded-2xl border border-slate-200/90 bg-slate-50/80 p-4 text-sm">
          <div className="sm:grid sm:grid-cols-[10rem_1fr] sm:gap-x-4 sm:gap-y-1">
            <dt className="font-medium text-slate-500">Template name</dt>
            <dd className="break-words font-semibold text-slate-900">
              {formatOptionPart(selectedTemplate?.templateName)}
            </dd>
          </div>
          <div className="sm:grid sm:grid-cols-[10rem_1fr] sm:gap-x-4">
            <dt className="font-medium text-slate-500">Template subject</dt>
            <dd className="break-words font-semibold text-slate-900">
              {formatOptionPart(selectedTemplate?.subject)}
            </dd>
          </div>
          <div className="sm:grid sm:grid-cols-[10rem_1fr] sm:gap-x-4">
            <dt className="font-medium text-slate-500">Uploaded file</dt>
            <dd className="break-words font-semibold text-slate-900">
              {formatOptionPart(selectedUploadedFile?.originalName)}
            </dd>
          </div>
          <div className="sm:grid sm:grid-cols-[10rem_1fr] sm:gap-x-4">
            <dt className="font-medium text-slate-500">Contacts count</dt>
            <dd className="font-semibold tabular-nums text-slate-900">{contactsCountLabel}</dd>
          </div>
        </dl>

        {!contactsCountLoading && contactsCountFetchError ? (
          <p className="mt-3 text-xs text-amber-800">{contactsCountFetchError}</p>
        ) : null}

        {!contactsCountLoading && resolvedContactsCount === null && !contactsCountFetchError ? (
          <p className="mt-3 text-xs text-slate-500">
            Contact count was not returned for this file; sending still uses every row in the file.
          </p>
        ) : null}

        {modalSendError ? (
          <div className="mt-4">
            <Alert variant="error">{modalSendError}</Alert>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
