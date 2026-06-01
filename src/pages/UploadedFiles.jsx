import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import { Alert } from '../components/ui/Alert'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { LoadingState } from '../components/ui/LoadingState'
import { PageHeader } from '../components/ui/PageHeader'
import { useAuth } from '../context/AuthContext'
import { tableClass as dt } from '../lib/tableClasses'
import { resolveWorkspaceRole } from '../utils/auth'
import { formatDateTime } from '../utils/formatDate'
import { formatFileSize } from '../utils/formatFileSize'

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

function pick(row, ...keys) {
  for (const key of keys) {
    const v = row[key]
    if (v !== undefined && v !== null && v !== '') {
      return v
    }
  }
  return row[keys[0]]
}

function normalizeUploadedFile(row) {
  return {
    id: pick(row, 'id'),
    originalName: pick(row, 'original_name', 'originalName', 'filename', 'name'),
    fileName: pick(row, 'file_name', 'fileName', 'stored_name', 'storedName', 'path'),
    size: pick(row, 'size', 'file_size', 'fileSize', 'bytes'),
    contactsCount: pick(
      row,
      'contacts_count',
      'contactsCount',
      'contact_count',
      'contactCount',
      'saved_contacts',
      'savedContacts',
    ),
    createdAt: pick(row, 'created_at', 'createdAt'),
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

function formatContactsCount(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) {
    return '—'
  }
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(n)
}

function formatCell(value) {
  if (value === undefined || value === null || value === '') {
    return '—'
  }
  return String(value)
}

export default function UploadedFiles() {
  const { user } = useAuth()
  const canDeleteUploadedFile = resolveWorkspaceRole(user) === 'admin'

  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [deletingId, setDeletingId] = useState(null)
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const loadUploadedFiles = useCallback(async ({ showFullPageLoading = true, signal } = {}) => {
    if (showFullPageLoading) {
      setLoading(true)
    }
    setErrorMessage('')

    try {
      const { data } = await api.get('uploaded-files', signal ? { signal } : undefined)
      setFiles(extractUploadedFilesList(data).map(normalizeUploadedFile))
    } catch (err) {
      if (err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError') {
        return
      }
      setErrorMessage(getRequestErrorMessage(err, 'Failed to load uploaded files.'))
      setFiles([])
    } finally {
      if (showFullPageLoading) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    const ac = new AbortController()
    const id = window.setTimeout(() => {
      void loadUploadedFiles({ showFullPageLoading: true, signal: ac.signal })
    }, 0)
    return () => {
      window.clearTimeout(id)
      ac.abort()
    }
  }, [loadUploadedFiles])

  async function handleDeleteFile(fileId) {
    if (!canDeleteUploadedFile) return
    const confirmed = window.confirm(
      'Are you sure you want to delete this uploaded file and all contacts inside it? This action cannot be undone.',
    )
    if (!confirmed) {
      return
    }

    setSuccessMessage('')
    setErrorMessage('')
    setDeletingId(fileId)

    try {
      const { data } = await api.delete(`uploaded-files/${encodeURIComponent(String(fileId))}`)
      const backendMessage = typeof data?.message === 'string' ? data.message : null
      setSuccessMessage(backendMessage ?? 'Uploaded file and related contacts were deleted successfully.')
      await loadUploadedFiles({ showFullPageLoading: false })
    } catch (err) {
      setErrorMessage(getRequestErrorMessage(err, 'Failed to delete uploaded file.'))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-8 lg:space-y-10">
      <PageHeader
        eyebrow="Imports"
        title="Uploaded files"
        description="Excel files stored on the server from your uploads, with size and linked contact counts."
      />

      <Card>
        <CardHeader>
          <CardTitle>Files on server</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {loading ? <LoadingState message="Loading uploaded files…" compact /> : null}

          {!loading && errorMessage ? <Alert variant="error">{errorMessage}</Alert> : null}

          {!loading && successMessage ? <Alert variant="success">{successMessage}</Alert> : null}

          {!loading && !errorMessage && files.length === 0 ? (
            <EmptyState
              title="No uploaded files yet"
              description="Upload an Excel file from the Upload page to see it listed here."
            />
          ) : null}

          {!loading && files.length > 0 ? (
            <div className={dt.wrapFlush}>
              <table className={`${dt.table} min-w-[960px]`}>
                <thead>
                  <tr className={dt.theadRow}>
                    <th className={dt.th}>File ID</th>
                    <th className={dt.th}>Original name</th>
                    <th className={dt.th}>Stored name</th>
                    <th className={dt.th}>Size</th>
                    <th className={dt.th}>Contacts</th>
                    <th className={dt.th}>Created</th>
                    <th className={`${dt.th} text-right`}>Actions</th>
                  </tr>
                </thead>
                <tbody className={dt.tbody}>
                  {files.map((row) => (
                    <tr key={row.id ?? `${row.fileName}-${row.createdAt}`} className={dt.tr}>
                      <td className={`${dt.td} ${dt.tdNum} whitespace-nowrap`}>{formatCell(row.id)}</td>
                      <td className={`${dt.td} max-w-48 truncate sm:max-w-xs`} title={formatCell(row.originalName)}>
                        {formatCell(row.originalName)}
                      </td>
                      <td
                        className={`${dt.td} max-w-48 truncate text-slate-500 sm:max-w-xs`}
                        title={formatCell(row.fileName)}
                      >
                        {formatCell(row.fileName)}
                      </td>
                      <td className={`${dt.td} ${dt.tdNum} whitespace-nowrap`}>{formatFileSize(row.size)}</td>
                      <td className={`${dt.td} whitespace-nowrap`}>
                        <Badge variant="primary">{formatContactsCount(row.contactsCount)}</Badge>
                      </td>
                      <td className={`${dt.td} whitespace-nowrap`}>{formatDateTime(row.createdAt)}</td>
                      <td className={`${dt.td} text-right whitespace-nowrap`}>
                        <div className="flex flex-wrap justify-end gap-2">
                          {row.id != null && row.id !== '' ? (
                            <>
                              <Link
                                to={`/uploaded-files/${row.id}/contacts`}
                                className="inline-flex min-h-9 items-center justify-center rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.98]"
                              >
                                View contacts
                              </Link>
                              {canDeleteUploadedFile ? (
                                <Button
                                  type="button"
                                  variant="danger"
                                  size="sm"
                                  onClick={() => void handleDeleteFile(row.id)}
                                  disabled={deletingId != null}
                                >
                                  {deletingId === row.id ? 'Deleting…' : 'Delete'}
                                </Button>
                              ) : null}
                            </>
                          ) : (
                            <span className="text-sm text-slate-500">—</span>
                          )}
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
    </div>
  )
}
