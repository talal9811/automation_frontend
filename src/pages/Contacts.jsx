import { useCallback, useEffect, useState } from 'react'
import api from '../api/axios'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { Input } from '../components/ui/Input'
import { LoadingState } from '../components/ui/LoadingState'
import { PageHeader } from '../components/ui/PageHeader'
import { PaginationBar } from '../components/ui/PaginationBar'
import { Select } from '../components/ui/Select'
import { useAuth } from '../context/AuthContext'
import { tableClass as dt } from '../lib/tableClasses'
import { resolveWorkspaceRole } from '../utils/auth'
import { formatDateTime } from '../utils/formatDate'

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

function normalizeUploadedFileOption(row) {
  return {
    id: pickField(row, 'id'),
    originalName: pickField(row, 'original_name', 'originalName', 'filename', 'name'),
  }
}

function normalizeContact(row) {
  return {
    id: pickField(row, 'id'),
    firstName: pickField(row, 'first_name', 'firstName'),
    lastName: pickField(row, 'last_name', 'lastName'),
    email: pickField(row, 'email'),
    companyName: pickField(row, 'company_name', 'companyName'),
    phone: pickField(row, 'phone'),
    uploadedFileId: pickField(row, 'uploaded_file_id', 'uploadedFileId'),
    createdAt: pickField(row, 'created_at', 'createdAt'),
  }
}

function formatCell(value) {
  if (value === undefined || value === null || value === '') {
    return '—'
  }
  return String(value)
}

function formatUploadedFileLabel(file) {
  const name = formatCell(file.originalName)
  const idPart = file.id !== undefined && file.id !== null ? String(file.id) : '—'
  return `${name} - File ID: ${idPart}`
}

function useDebouncedSearch(rawSearch, delayMs) {
  const [debounced, setDebounced] = useState(() => rawSearch.trim())

  useEffect(() => {
    const trimmed = rawSearch.trim()
    const id = window.setTimeout(() => {
      setDebounced(trimmed)
    }, trimmed === '' ? 0 : delayMs)
    return () => {
      window.clearTimeout(id)
    }
  }, [rawSearch, delayMs])

  return debounced
}

export default function Contacts() {
  const { user } = useAuth()
  const workspaceRole = resolveWorkspaceRole(user)
  const showBulkDeleteContacts = workspaceRole !== 'viewer'
  const showCalendlyAction = workspaceRole === 'admin' || workspaceRole === 'manager'

  const [contacts, setContacts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [sendingCalendlyId, setSendingCalendlyId] = useState(null)
  const [search, setSearch] = useState('')
  const [uploadedFileId, setUploadedFileId] = useState('')
  const [uploadedFiles, setUploadedFiles] = useState([])
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  })

  const debouncedSearch = useDebouncedSearch(search, 350)

  useEffect(() => {
    const id = window.setTimeout(() => setPage(1), 0)
    return () => window.clearTimeout(id)
  }, [debouncedSearch, uploadedFileId])

  const fetchContacts = useCallback(
    async (opts) => {
      const pageForRequest = opts?.page ?? page
      const limitForRequest = opts?.limit ?? limit

      setLoading(true)
      setError('')

      try {
        const searchParam = debouncedSearch
        const uploadedFileIdParam = uploadedFileId === '' ? undefined : uploadedFileId

        const { data } = await api.get('contacts', {
          params: {
            ...(searchParam !== '' ? { search: searchParam } : {}),
            ...(uploadedFileIdParam !== undefined ? { uploadedFileId: uploadedFileIdParam } : {}),
            page: pageForRequest,
            limit: limitForRequest,
          },
        })
        const list = extractContactsList(data).map(normalizeContact)
        setContacts(list)

        const raw = data?.pagination
        if (raw && typeof raw === 'object') {
          const total = Number(raw.total)
          const totalPages = Number(raw.totalPages)
          const resolvedPage = Math.max(1, Number(raw.page) || pageForRequest)
          const safeTotal = Number.isFinite(total) && total >= 0 ? total : list.length
          const safeTotalPages =
            Number.isFinite(totalPages) && totalPages >= 1
              ? totalPages
              : Math.max(1, Math.ceil(safeTotal / limitForRequest) || 1)
          setPagination({
            page: resolvedPage,
            limit: limitForRequest,
            total: safeTotal,
            totalPages: safeTotalPages,
          })
          setPage(resolvedPage)
        } else {
          const resolvedPage = pageForRequest
          const resolvedLimit = limitForRequest
          setPagination({
            page: resolvedPage,
            limit: resolvedLimit,
            total: list.length,
            totalPages: Math.max(1, Math.ceil(list.length / resolvedLimit) || 1),
          })
          setPage(resolvedPage)
        }
      } catch (err) {
        const message =
          err.response?.data?.message ??
          (typeof err.response?.data === 'string' ? err.response.data : null) ??
          err.message ??
          'Failed to load contacts.'
        setError(message)
        setContacts([])
        setPagination((prev) => ({
          ...prev,
          total: 0,
          totalPages: 1,
          page: 1,
          limit: limitForRequest,
        }))
        setPage(1)
      } finally {
        setLoading(false)
      }
    },
    [debouncedSearch, uploadedFileId, page, limit],
  )

  useEffect(() => {
    let cancelled = false
    const id = window.setTimeout(() => {
      void (async () => {
        try {
          const { data } = await api.get('uploaded-files')
          if (cancelled) {
            return
          }
          const list = extractUploadedFilesList(data).map(normalizeUploadedFileOption)
          setUploadedFiles(list)
        } catch {
          if (!cancelled) {
            setUploadedFiles([])
          }
        }
      })()
    }, 0)
    return () => {
      cancelled = true
      window.clearTimeout(id)
    }
  }, [])

  useEffect(() => {
    const id = window.setTimeout(() => void fetchContacts(), 0)
    return () => window.clearTimeout(id)
  }, [fetchContacts])

  async function handleDeleteAllContacts() {
    const confirmed = window.confirm(
      'Are you sure you want to delete all contacts? This action cannot be undone.',
    )
    if (!confirmed) {
      return
    }

    setIsDeleting(true)
    setDeleteError('')
    setSuccessMessage('')
    setErrorMessage('')

    try {
      await api.delete('contacts')
      setSuccessMessage('All contacts were deleted successfully.')
      await fetchContacts({ page: 1 })
    } catch (err) {
      const data = err.response?.data
      const message =
        (typeof data === 'object' && data !== null && data.message) ??
        (typeof data === 'object' && data !== null && data.error) ??
        (typeof data === 'string' ? data : null) ??
        err.message ??
        'Failed to delete contacts.'
      setDeleteError(String(message))
    } finally {
      setIsDeleting(false)
    }
  }

  function handleClearFilters() {
    setSearch('')
    setUploadedFileId('')
    setPage(1)
  }

  function handleLimitChange(event) {
    const next = Number(event.target.value)
    if (Number.isFinite(next)) {
      setLimit(next)
      setPage(1)
    }
  }

  async function handleSendCalendlyLink(contact) {
    if (contact.id === undefined || contact.id === null || contact.id === '') {
      return
    }

    const confirmed = window.confirm('Send Calendly booking link to this contact?')
    if (!confirmed) {
      return
    }

    setSuccessMessage('')
    setErrorMessage('')
    setSendingCalendlyId(contact.id)

    try {
      await api.post(`calendly/send-link/${contact.id}`)
      const email = formatCell(contact.email)
      setSuccessMessage(`Calendly link sent successfully to ${email}`)
    } catch (err) {
      const data = err.response?.data
      const message =
        (typeof data === 'object' && data !== null && data.message) ??
        (typeof data === 'object' && data !== null && data.error) ??
        (typeof data === 'string' ? data : null) ??
        err.message ??
        'Failed to send Calendly link.'
      setErrorMessage(String(message))
    } finally {
      setSendingCalendlyId(null)
    }
  }

  return (
    <div className="space-y-8 lg:space-y-10">
      <PageHeader
        eyebrow="Directory"
        title="Contacts"
        description="Search and filter every contact in your database. Results update after you pause typing."
      />

      <Card>
        <CardHeader>
          <CardTitle>Search &amp; filters</CardTitle>
          <CardDescription>Combine free-text search with an optional uploaded file scope.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
              <label htmlFor="contacts-search" className="shrink-0 text-sm font-medium text-slate-700">
                Search
              </label>
              <div className="min-w-0 flex-1 sm:min-w-[12rem]">
                <Input
                  id="contacts-search"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, email, phone, or company..."
                  autoComplete="off"
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
              <label htmlFor="contacts-uploaded-file" className="shrink-0 text-sm font-medium text-slate-700">
                Uploaded file
              </label>
              <div className="w-full sm:w-52 sm:shrink-0">
                <Select
                  id="contacts-uploaded-file"
                  value={uploadedFileId}
                  onChange={(e) => setUploadedFileId(e.target.value)}
                >
                  <option value="">All files</option>
                  {uploadedFiles
                    .filter((file) => file.id !== undefined && file.id !== null && String(file.id).trim() !== '')
                    .map((file) => (
                      <option key={String(file.id)} value={String(file.id)}>
                        {formatUploadedFileLabel(file)}
                      </option>
                    ))}
                </Select>
              </div>
            </div>
            <Button
              type="button"
              variant="secondary"
              className="w-full shrink-0 sm:w-auto"
              onClick={handleClearFilters}
            >
              Clear filters
            </Button>
          </div>
          <p className="text-xs leading-relaxed text-slate-500">
            Search waits briefly after you stop typing before querying.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-6 overflow-visible pb-2">
          {loading ? <LoadingState message="Loading contacts…" compact /> : null}

          {!loading && error ? <Alert variant="error">{error}</Alert> : null}

          {!loading && !error && successMessage ? <Alert variant="success">{successMessage}</Alert> : null}

          {!loading && !error && errorMessage ? <Alert variant="error">{errorMessage}</Alert> : null}

          {!loading && !error && deleteError ? <Alert variant="error">{deleteError}</Alert> : null}

          {!loading && !error && contacts.length === 0 ? (
            <EmptyState
              title="No contacts match"
              description="Try widening your search, choosing a different uploaded file, or clearing filters."
            />
          ) : null}

          {!loading && !error && contacts.length > 0 ? (
            <>
              {showBulkDeleteContacts ? (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <Button type="button" variant="danger" disabled={isDeleting} onClick={() => void handleDeleteAllContacts()}>
                    {isDeleting ? 'Deleting…' : 'Delete all contacts'}
                  </Button>
                  {isDeleting ? (
                    <span className="text-sm text-slate-600" aria-live="polite">
                      Deleting contacts…
                    </span>
                  ) : null}
                </div>
              ) : null}

              <div className={dt.wrapFlush}>
                <table className={`${dt.table} min-w-[900px]`}>
                  <thead>
                    <tr className={dt.theadRow}>
                      <th className={dt.th}>ID</th>
                      <th className={dt.th}>First name</th>
                      <th className={dt.th}>Last name</th>
                      <th className={dt.th}>Email</th>
                      <th className={dt.th}>Company</th>
                      <th className={dt.th}>Phone</th>
                      <th className={dt.th}>File ID</th>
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
                        <td className={`${dt.td} max-w-56 truncate`} title={formatCell(row.email)}>
                          {formatCell(row.email)}
                        </td>
                        <td className={`${dt.td} max-w-48 truncate`} title={formatCell(row.companyName)}>
                          {formatCell(row.companyName)}
                        </td>
                        <td className={`${dt.td} whitespace-nowrap`}>{formatCell(row.phone)}</td>
                        <td className={`${dt.td} font-mono text-xs ${dt.tdMuted} whitespace-nowrap`}>
                          {formatCell(row.uploadedFileId)}
                        </td>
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
            </>
          ) : null}

          {!loading && !error && pagination.total > 0 ? (
            <PaginationBar
              idPrefix="contacts"
              className="pt-6"
              showingCount={contacts.length}
              totalCount={pagination.total}
              itemLabel="contacts"
              limit={limit}
              onLimitChange={handleLimitChange}
              page={page}
              totalPages={pagination.totalPages}
              onPrevious={() => setPage((p) => Math.max(1, p - 1))}
              onNext={() => setPage((p) => p + 1)}
              prevDisabled={page <= 1 || loading}
              nextDisabled={page >= pagination.totalPages || loading}
            />
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}
