import { useCallback, useEffect, useRef, useState } from 'react'
import api from '../api/axios'
import { Alert } from '../components/ui/Alert'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { LoadingState } from '../components/ui/LoadingState'
import { PageHeader } from '../components/ui/PageHeader'
import { StatCard } from '../components/ui/StatCard'
import { tableClass as dt } from '../lib/tableClasses'
import { formatDateTime } from '../utils/formatDate'

const DEFAULT_STATS = {
  totalContacts: 0,
  totalUploadedFiles: 0,
  totalTemplates: 0,
  totalSentEmails: 0,
  totalFailedEmails: 0,
  recentLogs: [],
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

function normalizeRecentLog(row) {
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
    recipientEmail: pick(row, 'recipient_email', 'recipientEmail', 'to_email', 'email'),
    status: pick(row, 'status'),
    templateName: pick(row, 'template_name', 'templateName'),
    uploadedFile: uploadedLabel || '—',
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

function statusVariant(status) {
  const s = String(status ?? '').toLowerCase().trim()
  if (s === 'sent') return 'success'
  if (s === 'failed') return 'danger'
  return 'muted'
}

const emptyLogsIcon = (
  <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>
)

export default function Dashboard() {
  const [stats, setStats] = useState(() => ({ ...DEFAULT_STATS }))
  const [initialLoading, setInitialLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [refreshError, setRefreshError] = useState('')
  const cancelledRef = useRef(false)

  const fetchStats = useCallback(async (mode) => {
    const isInitial = mode === 'initial'

    if (isInitial) {
      setInitialLoading(true)
      setErrorMessage('')
    } else {
      setRefreshing(true)
      setRefreshError('')
    }

    try {
      const response = await api.get('dashboard/stats')

      if (cancelledRef.current) {
        return
      }

      const apiStats = response.data.stats
      setStats({
        ...DEFAULT_STATS,
        ...(apiStats && typeof apiStats === 'object' ? apiStats : {}),
        recentLogs: Array.isArray(apiStats?.recentLogs) ? apiStats.recentLogs : [],
      })
      if (!isInitial) {
        setRefreshError('')
      }
    } catch (err) {
      if (cancelledRef.current) {
        return
      }
      const msg = getRequestErrorMessage(err, 'Failed to load dashboard stats.')
      if (isInitial) {
        setErrorMessage(msg)
        setStats({ ...DEFAULT_STATS })
      } else {
        setRefreshError(msg)
      }
    }
    if (!cancelledRef.current) {
      if (isInitial) {
        setInitialLoading(false)
      } else {
        setRefreshing(false)
      }
    }
  }, [])

  useEffect(() => {
    cancelledRef.current = false
    const id = window.setTimeout(() => void fetchStats('initial'), 0)
    return () => {
      cancelledRef.current = true
      window.clearTimeout(id)
    }
  }, [fetchStats])

  const recentLogs = (Array.isArray(stats.recentLogs) ? stats.recentLogs : []).map(normalizeRecentLog)

  const statCards = [
    { label: 'Total contacts', value: stats.totalContacts, accent: 'blue' },
    { label: 'Uploaded files', value: stats.totalUploadedFiles, accent: 'slate' },
    { label: 'Email templates', value: stats.totalTemplates, accent: 'violet' },
    { label: 'Sent emails', value: stats.totalSentEmails, accent: 'emerald' },
    { label: 'Failed emails', value: stats.totalFailedEmails, accent: 'rose' },
  ]

  return (
    <div className="space-y-8 lg:space-y-10">
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        description="Monitor imports, templates, sends, and recent delivery activity in one place."
        actions={
          <Button
            type="button"
            variant="secondary"
            onClick={() => void fetchStats('refresh')}
            disabled={initialLoading || refreshing}
            aria-busy={refreshing}
          >
            <svg
              className={['h-4 w-4 text-slate-500', refreshing ? 'animate-spin' : ''].join(' ')}
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              aria-hidden
            >
              <path
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </Button>
        }
      />

      {initialLoading ? (
        <Card>
          <CardContent className="py-4">
            <LoadingState message="Loading dashboard…" compact />
          </CardContent>
        </Card>
      ) : null}

      {!initialLoading && errorMessage ? <Alert variant="error">{errorMessage}</Alert> : null}

      {!initialLoading && !errorMessage ? (
        <>
          {refreshing ? (
            <Alert variant="info" title="Refreshing">
              Updating metrics and recent activity…
            </Alert>
          ) : null}

          {refreshError ? <Alert variant="error">{refreshError}</Alert> : null}

          <section aria-labelledby="dash-metrics">
            <h2 id="dash-metrics" className="sr-only">
              Key metrics
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-5">
              {statCards.map((card) => (
                <StatCard key={card.label} label={card.label} value={card.value} accent={card.accent} />
              ))}
            </div>
          </section>

          <Card>
            <CardHeader>
              <CardTitle>Recent email logs</CardTitle>
              <CardDescription>Latest sends from your system (newest activity first).</CardDescription>
            </CardHeader>
            <CardContent className="px-0 pb-0 sm:px-0 sm:pb-0 lg:px-0">
              {recentLogs.length === 0 ? (
                <div className="px-5 pb-8 pt-2 sm:px-6 lg:px-8">
                  <EmptyState
                    icon={emptyLogsIcon}
                    title="No recent email activity"
                    description="When you send campaigns or the system records deliveries, they will appear here."
                  />
                </div>
              ) : (
                <div className={dt.wrapFlush}>
                  <table className={`${dt.table} min-w-[720px]`}>
                    <thead>
                      <tr className={dt.theadRow}>
                        <th className={dt.th}>Recipient email</th>
                        <th className={dt.th}>Status</th>
                        <th className={dt.th}>Template</th>
                        <th className={dt.th}>Uploaded file</th>
                        <th className={dt.th}>Sent at</th>
                      </tr>
                    </thead>
                    <tbody className={dt.tbody}>
                      {recentLogs.map((row, index) => (
                        <tr key={`${formatCell(row.recipientEmail)}-${formatCell(row.sentAt)}-${index}`} className={dt.tr}>
                          <td className={`${dt.td} max-w-56 truncate`} title={formatCell(row.recipientEmail)}>
                            {formatCell(row.recipientEmail)}
                          </td>
                          <td className={`${dt.td} whitespace-nowrap`}>
                            <Badge variant={statusVariant(row.status)}>{formatCell(row.status)}</Badge>
                          </td>
                          <td className={`${dt.td} max-w-48 truncate`} title={formatCell(row.templateName)}>
                            {formatCell(row.templateName)}
                          </td>
                          <td className={`${dt.td} max-w-48 truncate`} title={formatCell(row.uploadedFile)}>
                            {formatCell(row.uploadedFile)}
                          </td>
                          <td className={`${dt.td} whitespace-nowrap`}>{formatDateTime(row.sentAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  )
}
