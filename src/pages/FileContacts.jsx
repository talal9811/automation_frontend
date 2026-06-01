import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../api/axios'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { LoadingState } from '../components/ui/LoadingState'
import { PageHeader } from '../components/ui/PageHeader'
import { useAuth } from '../context/AuthContext'
import { tableClass as dt } from '../lib/tableClasses'
import { resolveWorkspaceRole } from '../utils/auth'
import { formatDateTime } from '../utils/formatDate'

function extractContactsList(data) {
  if (Array.isArray(data)) {
    return data
  }
  if (data && Array.isArray(data.contacts)) {
    return data.contacts
  }
  if (data && Array.isArray(data.data)) {
    return data.data
  }
  return []
}

function pickField(row, ...keys) {
  for (const key of keys) {
    const value = row[key]
    if (value !== undefined && value !== null && value !== '') {
      return value
    }
  }
  const first = keys[0]
  return row[first]
}

function normalizeContact(row) {
  return {
    id: pickField(row, 'id'),
    firstName: pickField(row, 'first_name', 'firstName'),
    lastName: pickField(row, 'last_name', 'lastName'),
    email: pickField(row, 'email'),
    companyName: pickField(row, 'company_name', 'companyName'),
    phone: pickField(row, 'phone'),
    createdAt: pickField(row, 'created_at', 'createdAt'),
  }
}

function extractFileFromPayload(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return null
  }
  const candidates = [data.file, data.uploadedFile, data.uploaded_file, data.upload]
  for (const c of candidates) {
    if (c && typeof c === 'object' && !Array.isArray(c)) {
      return c
    }
  }
  const rootName = data.original_name ?? data.originalName ?? data.filename ?? data.name
  if (rootName !== undefined && rootName !== null && String(rootName).trim() !== '') {
    return {
      id: data.uploaded_file_id ?? data.uploadedFileId ?? data.file_id ?? data.fileId,
      original_name: rootName,
    }
  }
  return null
}

function normalizeUploadedFileMeta(raw) {
  if (!raw || typeof raw !== 'object') {
    return null
  }
  return {
    id: pickField(raw, 'id'),
    originalName: pickField(raw, 'original_name', 'originalName', 'filename', 'name'),
  }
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

function formatCell(value) {
  if (value === undefined || value === null || value === '') {
    return '—'
  }
  return String(value)
}

function titleOriginalName(file, fileIdParam) {
  const raw = file?.originalName
  if (typeof raw === 'string' && raw.trim() !== '') {
    return raw.trim()
  }
  return `File ${fileIdParam}`
}

export default function FileContacts() {
  const { user } = useAuth()
  const { fileId } = useParams()
  const workspaceRole = resolveWorkspaceRole(user)
  const showCalendlyAction = workspaceRole === 'admin' || workspaceRole === 'manager'

  const [file, setFile] = useState(null)
  const [contacts, setContacts] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [sendErrorMessage, setSendErrorMessage] = useState('')
  const [sendingCalendlyId, setSendingCalendlyId] = useState(null)

  const headingName = useMemo(() => titleOriginalName(file, fileId ?? ''), [file, fileId])

  useEffect(() => {
    let cancelled = false

    async function fetchFileContacts() {
      setLoading(true)
      setErrorMessage('')
      setFile(null)
      setContacts([])

      if (fileId === undefined || fileId === null || String(fileId).trim() === '') {
        setErrorMessage('Missing file ID.')
        setLoading(false)
        return
      }

      try {
        const { data } = await api.get(`contacts/file/${encodeURIComponent(String(fileId))}`)
        if (cancelled) {
          return
        }
        const fileRaw = extractFileFromPayload(data)
        setFile(normalizeUploadedFileMeta(fileRaw))
        setContacts(extractContactsList(data).map(normalizeContact))
      } catch (err) {
        if (cancelled) {
          return
        }
        setErrorMessage(getRequestErrorMessage(err, 'Failed to load contacts for this file.'))
        setFile(null)
        setContacts([])
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void fetchFileContacts()

    return () => {
      cancelled = true
    }
  }, [fileId])

  async function handleSendCalendlyLink(contact) {
    if (contact.id === undefined || contact.id === null || contact.id === '') {
      return
    }

    const confirmed = window.confirm('Send Calendly booking link to this contact?')
    if (!confirmed) {
      return
    }

    setSuccessMessage('')
    setSendErrorMessage('')
    setSendingCalendlyId(contact.id)

    try {
      await api.post(`calendly/send-link/${contact.id}`)
      const email = formatCell(contact.email)
      setSuccessMessage(`Calendly link sent successfully to ${email}`)
    } catch (err) {
      setSendErrorMessage(getRequestErrorMessage(err, 'Failed to send Calendly link.'))
    } finally {
      setSendingCalendlyId(null)
    }
  }

  return (
    <div className="space-y-8 lg:space-y-10">
      <PageHeader
        eyebrow="Imports"
        title={headingName}
        description={
          file?.id != null
            ? 'Contacts imported from this uploaded Excel file. File ID shown for support and cross-links.'
            : 'Contacts imported from this uploaded Excel file.'
        }
        actions={
          <Link
            to="/uploaded-files"
            className="inline-flex min-h-10 w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50 active:scale-[0.98] sm:w-auto"
          >
            ← Back to uploaded files
          </Link>
        }
      />

      {file?.id != null ? (
        <p className="-mt-4 text-xs font-medium text-slate-500 sm:-mt-6">
          File ID: <span className="font-mono text-slate-700">{String(file.id)}</span>
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Imported contacts</CardTitle>
          <CardDescription>Read-only view of rows stored for this upload.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {loading ? <LoadingState message="Loading contacts…" compact /> : null}

          {!loading && errorMessage ? <Alert variant="error">{errorMessage}</Alert> : null}

          {!loading && !errorMessage && successMessage ? <Alert variant="success">{successMessage}</Alert> : null}

          {!loading && !errorMessage && sendErrorMessage ? <Alert variant="error">{sendErrorMessage}</Alert> : null}

          {!loading && !errorMessage && contacts.length === 0 ? (
            <EmptyState
              title="No contacts for this file"
              description="The upload may not have contained valid rows, or contacts were removed. Return to uploaded files to verify the source file."
            />
          ) : null}

          {!loading && !errorMessage && contacts.length > 0 ? (
            <div className={dt.wrapFlush}>
              <table className={`${dt.table} min-w-[880px]`}>
                <thead>
                  <tr className={dt.theadRow}>
                    <th className={dt.th}>ID</th>
                    <th className={dt.th}>First name</th>
                    <th className={dt.th}>Last name</th>
                    <th className={dt.th}>Email</th>
                    <th className={dt.th}>Company</th>
                    <th className={dt.th}>Phone</th>
                    <th className={dt.th}>Created</th>
                    {showCalendlyAction ? (
                      <th className={`${dt.th} text-right`}>Actions</th>
                    ) : null}
                  </tr>
                </thead>
                <tbody className={dt.tbody}>
                  {contacts.map((row) => (
                    <tr key={row.id ?? `${row.email}-${row.createdAt}`} className={dt.tr}>
                      <td className={`${dt.td} ${dt.tdNum} whitespace-nowrap`}>{formatCell(row.id)}</td>
                      <td className={`${dt.td} whitespace-nowrap`}>{formatCell(row.firstName)}</td>
                      <td className={`${dt.td} whitespace-nowrap`}>{formatCell(row.lastName)}</td>
                      <td
                        className={`${dt.td} max-w-56 truncate`}
                        title={formatCell(row.email)}
                      >
                        {formatCell(row.email)}
                      </td>
                      <td
                        className={`${dt.td} max-w-48 truncate`}
                        title={formatCell(row.companyName)}
                      >
                        {formatCell(row.companyName)}
                      </td>
                      <td className={`${dt.td} whitespace-nowrap`}>{formatCell(row.phone)}</td>
                      <td className={`${dt.td} whitespace-nowrap`}>{formatDateTime(row.createdAt)}</td>
                      {showCalendlyAction ? (
                        <td className={`${dt.td} text-right whitespace-nowrap`}>
                          {row.id !== undefined && row.id !== null && row.id !== '' ? (
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => void handleSendCalendlyLink(row)}
                              disabled={sendingCalendlyId === row.id}
                            >
                              {sendingCalendlyId === row.id ? 'Sending…' : 'Send Calendly Link'}
                            </Button>
                          ) : (
                            <span className="text-sm text-slate-500">—</span>
                          )}
                        </td>
                      ) : null}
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
