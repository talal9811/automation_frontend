import { useCallback, useEffect, useState } from 'react'
import api from '../api/axios'
import { Alert } from '../components/ui/Alert'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { PaginationBar } from '../components/ui/PaginationBar'
import { Select } from '../components/ui/Select'
import { EmptyState } from '../components/ui/EmptyState'
import { LoadingState } from '../components/ui/LoadingState'
import { PageHeader } from '../components/ui/PageHeader'
import { tableClass as dt } from '../lib/tableClasses'
import { formatDateTime } from '../utils/formatDate'

function extractLogsList(data) {
  if (Array.isArray(data)) {
    return data
  }
  if (data && Array.isArray(data.logs)) {
    return data.logs
  }
  if (data && Array.isArray(data.emailLogs)) {
    return data.emailLogs
  }
  if (data && Array.isArray(data.data)) {
    return data.data
  }
  return []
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

function normalizeTemplateOption(row) {
  return {
    id: pick(row, 'id'),
    templateName: pick(row, 'template_name', 'templateName'),
  }
}

function normalizeUploadedFileOption(row) {
  return {
    id: pick(row, 'id'),
    originalName: pick(row, 'original_name', 'originalName', 'filename', 'name'),
  }
}

function normalizeLog(row) {
  const first = pick(row, 'contact_first_name', 'first_name', 'firstName')
  const last = pick(row, 'contact_last_name', 'last_name', 'lastName')
  const combined =
    [first, last].filter((p) => p !== undefined && p !== null && String(p).trim() !== '').join(' ').trim() ||
    null

  const uploaded = pick(row, 'uploaded_file', 'uploadedFile', 'file')
  let uploadedLabel = ''
  if (uploaded && typeof uploaded === 'object') {
    uploadedLabel = String(
      pick(uploaded, 'original_name', 'originalName', 'filename', 'name') ?? '',
    ).trim()
  }
  if (!uploadedLabel) {
    uploadedLabel = String(
      pick(row, 'uploaded_file_name', 'uploadedFileName', 'original_name', 'file_name', 'filename') ?? '',
    ).trim()
  }

  return {
    id: pick(row, 'id'),
    recipientEmail: pick(row, 'recipient_email', 'recipientEmail', 'to_email', 'email'),
    status: pick(row, 'status'),
    contactName: pick(row, 'contact_name', 'contactName') ?? combined,
    templateName: pick(row, 'template_name', 'templateName'),
    uploadedFile: uploadedLabel || '—',
    errorMessage: pick(row, 'error_message', 'errorMessage', 'error'),
    sentAt: pick(row, 'sent_at', 'sentAt', 'created_at', 'createdAt'),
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

function formatTemplateLabel(t) {
  const name = formatCell(t.templateName)
  const idPart = t.id !== undefined && t.id !== null ? String(t.id) : '—'
  return `${name} - ID: ${idPart}`
}

function formatUploadedFileLabel(file) {
  const name = formatCell(file.originalName)
  const idPart = file.id !== undefined && file.id !== null ? String(file.id) : '—'
  return `${name} - File ID: ${idPart}`
}

function statusVariant(status) {
  const s = String(status ?? '').toLowerCase().trim()
  if (s === 'sent') return 'success'
  if (s === 'failed') return 'danger'
  return 'muted'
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

export default function EmailLogs() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [templateId, setTemplateId] = useState('')
  const [uploadedFileId, setUploadedFileId] = useState('')
  const [templates, setTemplates] = useState([])
  const [uploadedFiles, setUploadedFiles] = useState([])
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  })

  const debouncedSearch = useDebouncedSearch(search, 350)

  useEffect(() => {
    const id = window.setTimeout(() => setPage(1), 0)
    return () => window.clearTimeout(id)
  }, [debouncedSearch, statusFilter, templateId, uploadedFileId])

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    setErrorMessage('')

    try {
      const searchParam = debouncedSearch
      const statusParam = statusFilter === '' ? undefined : statusFilter
      const templateIdParam = templateId === '' ? undefined : templateId
      const uploadedFileIdParam = uploadedFileId === '' ? undefined : uploadedFileId

      const { data } = await api.get('email-logs', {
        params: {
          page,
          limit,
          ...(searchParam !== '' ? { search: searchParam } : {}),
          ...(statusParam !== undefined ? { status: statusParam } : {}),
          ...(templateIdParam !== undefined ? { templateId: templateIdParam } : {}),
          ...(uploadedFileIdParam !== undefined ? { uploadedFileId: uploadedFileIdParam } : {}),
        },
      })
      const list = extractLogsList(data).map(normalizeLog)
      setLogs(list)

      const pag = data?.pagination
      if (pag && typeof pag === 'object') {
        setPagination({
          page: Number(pag.page) || page,
          limit: Number(pag.limit) || limit,
          total: Number(pag.total) || 0,
          totalPages: Number(pag.totalPages) || 0,
        })
      } else {
        setPagination({
          page,
          limit,
          total: list.length,
          totalPages: list.length > 0 ? 1 : 0,
        })
      }
    } catch (err) {
      setErrorMessage(getRequestErrorMessage(err, 'Failed to load email logs.'))
      setLogs([])
      setPagination({ page: 1, limit, total: 0, totalPages: 0 })
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, statusFilter, templateId, uploadedFileId, page, limit])

  useEffect(() => {
    let cancelled = false
    const id = window.setTimeout(() => {
      void (async () => {
        try {
          const [templatesRes, filesRes] = await Promise.all([api.get('templates'), api.get('uploaded-files')])
          if (cancelled) {
            return
          }
          setTemplates(extractTemplatesList(templatesRes.data).map(normalizeTemplateOption))
          setUploadedFiles(extractUploadedFilesList(filesRes.data).map(normalizeUploadedFileOption))
        } catch {
          if (!cancelled) {
            setTemplates([])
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
    const id = window.setTimeout(() => void fetchLogs(), 0)
    return () => window.clearTimeout(id)
  }, [fetchLogs])

  function handleClearFilters() {
    setSearch('')
    setStatusFilter('')
    setTemplateId('')
    setUploadedFileId('')
    setPage(1)
  }

  function handleLimitChange(e) {
    const next = Number(e.target.value)
    if (Number.isFinite(next) && next > 0) {
      setLimit(next)
      setPage(1)
    }
  }

  return (
    <div className="space-y-8 lg:space-y-10">
      <PageHeader
        eyebrow="Deliverability"
        title="Email logs"
        description="History of sent and failed email attempts, with filters for troubleshooting sends."
      />

      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
          <CardDescription>Combine search with status, template, and uploaded file.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-12">
            <div className="min-w-0 sm:col-span-2 lg:col-span-4">
              <Input
                id="email-logs-search"
                label="Search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Recipient, template, file, or error…"
                hint="Matches recipient, contact, template, file name, or error text."
                autoComplete="off"
              />
            </div>
            <div className="min-w-0 lg:col-span-2">
              <Select id="email-logs-status" label="Status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">All statuses</option>
                <option value="sent">Sent</option>
                <option value="failed">Failed</option>
              </Select>
            </div>
            <div className="min-w-0 sm:col-span-2 lg:col-span-3">
              <Select id="email-logs-template" label="Template" value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
                <option value="">All templates</option>
                {templates
                  .filter((t) => t.id !== undefined && t.id !== null && String(t.id).trim() !== '')
                  .map((t) => (
                    <option key={String(t.id)} value={String(t.id)}>
                      {formatTemplateLabel(t)}
                    </option>
                  ))}
              </Select>
            </div>
            <div className="min-w-0 sm:col-span-2 lg:col-span-3">
              <Select id="email-logs-file" label="Uploaded file" value={uploadedFileId} onChange={(e) => setUploadedFileId(e.target.value)}>
                <option value="">All files</option>
                {uploadedFiles
                  .filter((f) => f.id !== undefined && f.id !== null && String(f.id).trim() !== '')
                  .map((f) => (
                    <option key={String(f.id)} value={String(f.id)}>
                      {formatUploadedFileLabel(f)}
                    </option>
                  ))}
              </Select>
            </div>
            <div className="flex items-end sm:col-span-2 lg:col-span-12">
              <Button type="button" variant="secondary" className="w-full sm:w-auto" onClick={handleClearFilters}>
                Clear filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Log entries</CardTitle>
          <CardDescription>Rows update when you change filters or pagination.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 overflow-visible pb-2">
          {loading ? <LoadingState message="Loading email logs…" compact /> : null}

          {!loading && errorMessage ? <Alert variant="error">{errorMessage}</Alert> : null}

          {!loading && !errorMessage && pagination.total === 0 ? (
            <EmptyState
              title="No email logs match"
              description="Try clearing filters or widening the date range if your backend supports it. New sends will appear here after they are logged."
            />
          ) : null}

          {!loading && !errorMessage && pagination.total > 0 ? (
            <>
              <div className={dt.wrapFlush}>
                <table className={`${dt.table} min-w-[1000px]`}>
                  <thead>
                    <tr className={dt.theadRow}>
                      <th className={dt.th}>ID</th>
                      <th className={dt.th}>Recipient</th>
                      <th className={dt.th}>Status</th>
                      <th className={dt.th}>Contact</th>
                      <th className={dt.th}>Template</th>
                      <th className={dt.th}>File</th>
                      <th className={`${dt.th} min-w-40`}>Error</th>
                      <th className={dt.th}>Sent at</th>
                    </tr>
                  </thead>
                  <tbody className={dt.tbody}>
                    {logs.map((row) => (
                      <tr key={row.id ?? `${row.recipientEmail}-${row.sentAt}`} className={dt.tr}>
                        <td className={`${dt.td} ${dt.tdNum} whitespace-nowrap`}>{formatCell(row.id)}</td>
                        <td
                          className={`${dt.td} max-w-48 truncate`}
                          title={formatCell(row.recipientEmail)}
                        >
                          {formatCell(row.recipientEmail)}
                        </td>
                        <td className={`${dt.td} whitespace-nowrap`}>
                          <Badge variant={statusVariant(row.status)}>{formatCell(row.status)}</Badge>
                        </td>
                        <td
                          className={`${dt.td} max-w-40 truncate`}
                          title={formatCell(row.contactName)}
                        >
                          {formatCell(row.contactName)}
                        </td>
                        <td
                          className={`${dt.td} max-w-40 truncate`}
                          title={formatCell(row.templateName)}
                        >
                          {formatCell(row.templateName)}
                        </td>
                        <td
                          className={`${dt.td} max-w-44 truncate`}
                          title={formatCell(row.uploadedFile)}
                        >
                          {formatCell(row.uploadedFile)}
                        </td>
                        <td className={`${dt.td} max-w-xs text-slate-500`}>
                          <span className="line-clamp-2 wrap-break-word" title={formatCell(row.errorMessage)}>
                            {formatCell(row.errorMessage)}
                          </span>
                        </td>
                        <td className={`${dt.td} whitespace-nowrap`}>{formatDateTime(row.sentAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <PaginationBar
                idPrefix="email-logs"
                showingCount={logs.length}
                totalCount={pagination.total}
                itemLabel="logs"
                limit={limit}
                onLimitChange={handleLimitChange}
                page={page}
                totalPages={pagination.totalPages}
                onPrevious={() => setPage((p) => Math.max(1, p - 1))}
                onNext={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                prevDisabled={page <= 1}
                nextDisabled={pagination.totalPages === 0 || page >= pagination.totalPages}
              />
            </>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}
