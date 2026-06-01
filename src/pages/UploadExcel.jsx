import { useState } from 'react'
import api from '../api/axios'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { LoadingState } from '../components/ui/LoadingState'
import { PageHeader } from '../components/ui/PageHeader'
import { useAuth } from '../context/AuthContext'
import { resolveWorkspaceRole } from '../utils/auth'

const isDev = import.meta.env.DEV

/** Backend may return a numeric count or an array of row records. */
function countOrLength(value) {
  if (value === undefined || value === null) {
    return null
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.max(0, Math.floor(value))
  }
  if (Array.isArray(value)) {
    return value.length
  }
  return null
}

function formatResultStat(value) {
  const n = countOrLength(value)
  if (n === null) {
    return '—'
  }
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(n)
}

export default function UploadExcel() {
  const { user } = useAuth()
  const canUpload = (() => {
    const r = resolveWorkspaceRole(user)
    return r === 'admin' || r === 'manager'
  })()

  const [selectedFile, setSelectedFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [errorDevExtras, setErrorDevExtras] = useState(null)
  const [uploadResult, setUploadResult] = useState(null)
  const [dragOver, setDragOver] = useState(false)

  const clearFeedback = () => {
    setSuccessMessage('')
    setErrorMessage('')
    setErrorDevExtras(null)
    setUploadResult(null)
  }

  const pickFile = (file) => {
    if (!canUpload) return
    if (!file) return
    setSelectedFile(file)
    clearFeedback()
  }

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] ?? null
    pickFile(file)
  }

  const handleDragOver = (e) => {
    if (!canUpload) return
    e.preventDefault()
    e.stopPropagation()
    setDragOver(true)
  }

  const handleDragLeave = (e) => {
    if (!canUpload) return
    e.preventDefault()
    e.stopPropagation()
    setDragOver(false)
  }

  const handleDrop = (e) => {
    if (!canUpload) return
    e.preventDefault()
    e.stopPropagation()
    setDragOver(false)
    const file = e.dataTransfer?.files?.[0] ?? null
    if (!file) return
    const name = file.name?.toLowerCase() ?? ''
    const okExt = name.endsWith('.xlsx') || name.endsWith('.xls')
    if (!okExt) {
      setErrorMessage('Please drop an Excel file (.xlsx or .xls).')
      setUploadResult(null)
      setSelectedFile(null)
      return
    }
    pickFile(file)
  }

  const handleUpload = async () => {
    if (!canUpload) return
    if (!selectedFile) {
      return
    }

    clearFeedback()
    setLoading(true)

    try {
      const formData = new FormData()
      formData.append('file', selectedFile)

      const { data } = await api.post('upload/excel', formData)

      const messageText =
        typeof data?.message === 'string' ? data.message : 'Upload completed successfully.'
      setSuccessMessage(messageText)
      setUploadResult(data ?? null)
    } catch (error) {
      const resData = error.response?.data
      const backendMessage = typeof resData?.message === 'string' ? resData.message : undefined

      setErrorMessage(
        backendMessage ??
          (typeof resData === 'string' ? resData : undefined) ??
          error.message ??
          'Upload failed.',
      )
      setUploadResult(null)

      if (isDev && resData && typeof resData === 'object' && !Array.isArray(resData)) {
        const { error: errField, detail, code } = resData
        if (errField !== undefined || detail !== undefined || code !== undefined) {
          setErrorDevExtras({ error: errField, detail, code })
        } else {
          setErrorDevExtras(null)
        }
      } else {
        setErrorDevExtras(null)
      }
    } finally {
      setLoading(false)
    }
  }

  const fileId = uploadResult?.fileId
  const savedContacts = uploadResult?.savedContacts
  const skippedRows = uploadResult?.skippedRows

  const skippedRowsCount = countOrLength(skippedRows)
  const hasSkippedRows = (skippedRowsCount ?? 0) > 0

  return (
    <div className="mx-auto max-w-2xl space-y-8 lg:space-y-10">
      <PageHeader
        eyebrow="Import"
        title="Upload Excel"
        description="Import contacts from a spreadsheet (.xlsx or .xls). Rows need a valid email column as configured on the server."
      />

      <Card>
        <CardHeader>
          <CardTitle>Upload file</CardTitle>
          <CardDescription>Drag and drop your spreadsheet, or browse to select a file.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {!canUpload ? (
            <Alert variant="info" title="View-only access">
              Uploading spreadsheets is limited to managers and administrators. You can still browse other areas of the app.
            </Alert>
          ) : null}

          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={[
              'rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors',
              dragOver ? 'border-blue-500 bg-blue-50/70 ring-2 ring-blue-500/20' : 'border-slate-200 bg-slate-50/80',
              !canUpload ? 'pointer-events-none opacity-60' : '',
            ].join(' ')}
          >
            <input
              id="excel-file"
              name="file"
              type="file"
              accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
              onChange={handleFileChange}
              disabled={loading || !canUpload}
              className="sr-only"
            />
            <label htmlFor="excel-file" className={canUpload ? 'cursor-pointer' : 'cursor-not-allowed'}>
              <p className="text-sm font-semibold text-slate-900">Drop Excel file here</p>
              <p className="mt-1 text-xs text-slate-600">or click to browse from your computer</p>
            </label>
            {selectedFile ? (
              <p className="mt-4 truncate text-sm text-slate-600" title={selectedFile.name}>
                Selected: <span className="font-medium text-slate-900">{selectedFile.name}</span>
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
            {canUpload ? (
              <>
                <Button type="button" variant="secondary" disabled={loading} onClick={() => document.getElementById('excel-file')?.click()}>
                  Choose file
                </Button>
                <Button type="button" disabled={!selectedFile || loading} onClick={() => void handleUpload()}>
                  {loading ? 'Uploading…' : 'Upload'}
                </Button>
              </>
            ) : null}
          </div>

          {loading ? <LoadingState message="Uploading and parsing your file…" compact /> : null}

          {errorMessage ? (
            <Alert variant="error" role="alert">
              <p className="font-medium">{errorMessage}</p>
              {isDev && errorDevExtras ? (
                <dl className="mt-3 space-y-2 border-t border-red-200/80 pt-3 font-mono text-xs">
                  {errorDevExtras.error !== undefined ? (
                    <div>
                      <dt className="font-sans font-semibold">error</dt>
                      <dd className="mt-0.5 break-all whitespace-pre-wrap">
                        {typeof errorDevExtras.error === 'object'
                          ? JSON.stringify(errorDevExtras.error, null, 2)
                          : String(errorDevExtras.error)}
                      </dd>
                    </div>
                  ) : null}
                  {errorDevExtras.detail !== undefined ? (
                    <div>
                      <dt className="font-sans font-semibold">detail</dt>
                      <dd className="mt-0.5 break-all whitespace-pre-wrap">
                        {typeof errorDevExtras.detail === 'object'
                          ? JSON.stringify(errorDevExtras.detail, null, 2)
                          : String(errorDevExtras.detail)}
                      </dd>
                    </div>
                  ) : null}
                  {errorDevExtras.code !== undefined ? (
                    <div>
                      <dt className="font-sans font-semibold">code</dt>
                      <dd className="mt-0.5 break-all">{String(errorDevExtras.code)}</dd>
                    </div>
                  ) : null}
                </dl>
              ) : null}
            </Alert>
          ) : null}
        </CardContent>
      </Card>

      {successMessage && !loading ? (
        <Card>
          <CardHeader>
            <CardTitle>Upload result</CardTitle>
            <CardDescription>{successMessage}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {uploadResult ? (
              <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-50/80 shadow-sm">
                <dl className="grid gap-px bg-slate-200/90 sm:grid-cols-3">
                  <div className="bg-white p-4 sm:p-5">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">File ID</dt>
                    <dd className="mt-2 break-all font-mono text-base font-semibold tabular-nums text-slate-900">
                      {fileId !== undefined && fileId !== null ? String(fileId) : '—'}
                    </dd>
                  </div>
                  <div className="bg-white p-4 sm:p-5">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Saved contacts</dt>
                    <dd className="mt-2 text-2xl font-bold tabular-nums text-slate-900">{formatResultStat(savedContacts)}</dd>
                  </div>
                  <div className="bg-white p-4 sm:p-5">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Skipped rows</dt>
                    <dd
                      className={[
                        'mt-2 text-2xl font-bold tabular-nums',
                        hasSkippedRows ? 'text-amber-600' : 'text-slate-900',
                      ].join(' ')}
                    >
                      {formatResultStat(skippedRows)}
                    </dd>
                  </div>
                </dl>
              </div>
            ) : null}

            {hasSkippedRows ? (
              <Alert variant="warning" title="Rows skipped">
                Some rows were skipped because they were empty, missing an email, or duplicated.
              </Alert>
            ) : null}

            {Array.isArray(savedContacts) && savedContacts.length > 0 ? (
              <div className="overflow-hidden rounded-lg border border-emerald-100 bg-white">
                <p className="border-b border-emerald-100 bg-emerald-50/80 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-emerald-900">
                  Saved contacts (preview)
                </p>
                <div className="max-h-48 overflow-auto p-3">
                  <pre className="whitespace-pre-wrap break-all font-mono text-xs text-slate-600">
                    {JSON.stringify(savedContacts, null, 2)}
                  </pre>
                </div>
              </div>
            ) : null}

            {Array.isArray(skippedRows) && skippedRows.length > 0 ? (
              <div className="overflow-hidden rounded-lg border border-amber-200 bg-amber-50/50">
                <p className="border-b border-amber-100 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-amber-900">
                  Skipped rows (preview)
                </p>
                <div className="max-h-48 overflow-auto p-3">
                  <pre className="whitespace-pre-wrap break-all font-mono text-xs text-amber-950">
                    {JSON.stringify(skippedRows, null, 2)}
                  </pre>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
