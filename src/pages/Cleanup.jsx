import { useState } from 'react'
import api from '../api/axios'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Modal } from '../components/ui/Modal'
import { PageHeader } from '../components/ui/PageHeader'
import { useAuth } from '../context/AuthContext'
import { resolveWorkspaceRole } from '../utils/auth'

const RESET_PHRASE = 'DELETE ALL DATA'

const ACTIONS = [
  {
    id: 'contacts',
    title: 'Delete all contacts',
    description: 'Removes every contact record from the database.',
    path: 'cleanup/contacts',
    confirm: 'Delete all contacts? This action cannot be undone.',
    variant: 'delete',
  },
  {
    id: 'email-logs',
    title: 'Delete all email logs',
    description: 'Removes all stored email send logs.',
    path: 'cleanup/email-logs',
    confirm: 'Delete all email logs? This action cannot be undone.',
    variant: 'delete',
  },
  {
    id: 'templates',
    title: 'Delete all templates',
    description: 'Removes all email templates.',
    path: 'cleanup/templates',
    confirm: 'Delete all templates? This action cannot be undone.',
    variant: 'delete',
  },
  {
    id: 'uploaded-files',
    title: 'Delete all uploaded files + contacts',
    description: 'Removes uploaded files and related contact data.',
    path: 'cleanup/uploaded-files',
    confirm: 'Delete all uploaded files and related contacts? This action cannot be undone.',
    variant: 'delete',
  },
  {
    id: 'reset-test-data',
    title: 'Reset all test data',
    description: 'Nuclear option for local testing: wipes related data in one step.',
    path: 'cleanup/reset-test-data',
    confirm: null,
    variant: 'reset',
  },
]

function formatSuccessSummary(data) {
  if (data === undefined || data === null) {
    return null
  }
  if (typeof data === 'string') {
    return data
  }
  try {
    return JSON.stringify(data, null, 2)
  } catch {
    return String(data)
  }
}

export default function Cleanup() {
  const { user } = useAuth()
  const canUseCleanup = resolveWorkspaceRole(user) === 'admin'

  const [loadingAction, setLoadingAction] = useState(null)
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [resetModalOpen, setResetModalOpen] = useState(false)
  const [resetPhraseInput, setResetPhraseInput] = useState('')
  const [resetModalError, setResetModalError] = useState('')
  const [lastSuccessPayload, setLastSuccessPayload] = useState(null)

  const isBusy = loadingAction !== null

  const clearFeedback = () => {
    setSuccessMessage('')
    setErrorMessage('')
    setLastSuccessPayload(null)
  }

  const runDelete = async (action, { skipConfirm = false } = {}) => {
    if (!skipConfirm && action.confirm && !window.confirm(action.confirm)) {
      return
    }

    clearFeedback()
    setLoadingAction(action.id)

    try {
      const { data } = await api.delete(action.path)

      const messageText =
        typeof data?.message === 'string' ? data.message : `${action.title} completed successfully.`

      setLastSuccessPayload(data)
      setSuccessMessage(messageText)
    } catch (err) {
      const resData = err.response?.data
      const backendMessage = typeof resData?.message === 'string' ? resData.message : undefined

      setErrorMessage(
        backendMessage ??
          (typeof resData === 'string' ? resData : undefined) ??
          err.message ??
          'Request failed.',
      )
    } finally {
      setLoadingAction(null)
    }
  }

  const openResetModal = () => {
    clearFeedback()
    setResetPhraseInput('')
    setResetModalError('')
    setResetModalOpen(true)
  }

  const closeResetModal = () => {
    if (isBusy) return
    setResetModalOpen(false)
    setResetPhraseInput('')
    setResetModalError('')
  }

  const confirmResetFromModal = async () => {
    if (resetPhraseInput !== RESET_PHRASE) {
      setResetModalError(`Type ${RESET_PHRASE} exactly to confirm.`)
      return
    }
    setResetModalError('')
    setResetModalOpen(false)
    const action = ACTIONS.find((a) => a.id === 'reset-test-data')
    if (action) {
      await runDelete(action, { skipConfirm: true })
    }
  }

  const successSummary = formatSuccessSummary(lastSuccessPayload)

  if (!canUseCleanup) {
    return (
      <div className="mx-auto max-w-lg space-y-6">
        <PageHeader eyebrow="Maintenance" title="Data cleanup" description="Administrator-only area." />
        <Alert variant="error">You do not have permission to use cleanup tools.</Alert>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 lg:space-y-10">
      <PageHeader
        eyebrow="Maintenance"
        title="Data cleanup"
        description="Destructive operations for development and testing. Nothing on this page can be undone."
      />

      <Card className="border-red-200 bg-red-50/80 shadow-md">
        <CardHeader>
          <CardTitle className="text-red-950">Danger zone</CardTitle>
          <CardDescription className="text-red-900">
            This page is for development and testing only. Actions cannot be undone.
          </CardDescription>
        </CardHeader>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        {ACTIONS.map((action) => {
          const isThisLoading = loadingAction === action.id
          const disabled = isBusy

          return (
            <Card key={action.id} className={action.variant === 'reset' ? 'border-red-300 ring-1 ring-red-200' : ''}>
              <CardHeader>
                <CardTitle className="text-base">{action.title}</CardTitle>
                <CardDescription>{action.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  type="button"
                  variant={action.variant === 'reset' ? 'danger' : 'danger'}
                  className={action.variant === 'reset' ? 'w-full bg-red-950 hover:bg-red-900' : 'w-full'}
                  disabled={disabled}
                  aria-busy={isThisLoading}
                  onClick={() => {
                    if (action.variant === 'reset') {
                      openResetModal()
                    } else {
                      void runDelete(action)
                    }
                  }}
                >
                  {isThisLoading ? 'Working…' : action.title}
                </Button>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {isBusy ? (
        <Alert variant="info" title="Please wait">
          Running cleanup…
        </Alert>
      ) : null}

      {errorMessage ? <Alert variant="error">{errorMessage}</Alert> : null}

      {successMessage && !isBusy ? (
        <Card className="border-emerald-200 bg-emerald-50/90">
          <CardContent className="space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Success</p>
              <p className="mt-1 text-sm font-medium text-emerald-950">{successMessage}</p>
            </div>
            {successSummary ? (
              <div className="overflow-hidden rounded-xl border border-emerald-100 bg-white shadow-sm">
                <div className="border-b border-emerald-50 bg-emerald-50/50 px-4 py-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-900">Response summary</p>
                </div>
                <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all p-4 font-mono text-xs leading-relaxed text-slate-800">
                  {successSummary}
                </pre>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <Modal open={resetModalOpen} onClose={closeResetModal} title="Confirm full reset" titleId="reset-modal-title" size="lg">
        <Alert variant="error" title="Irreversible action">
          This will delete all contacts, uploaded files, templates, and email logs in one request.
        </Alert>
        <p className="mt-4 text-sm text-slate-600">
          Type <span className="font-mono font-semibold text-red-600">{RESET_PHRASE}</span> below, then confirm.
        </p>
        <div className="mt-4">
          <Input
            id="reset-phrase"
            label="Confirmation phrase"
            autoComplete="off"
            value={resetPhraseInput}
            onChange={(e) => {
              setResetPhraseInput(e.target.value)
              if (resetModalError) setResetModalError('')
            }}
            disabled={isBusy}
            placeholder={RESET_PHRASE}
          />
        </div>
        {resetModalError ? (
          <div className="mt-3">
            <Alert variant="error">{resetModalError}</Alert>
          </div>
        ) : null}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
          <Button type="button" variant="secondary" onClick={closeResetModal} disabled={isBusy}>
            Cancel
          </Button>
          <Button type="button" variant="danger" onClick={() => void confirmResetFromModal()} disabled={isBusy || resetPhraseInput !== RESET_PHRASE}>
            Permanently reset data
          </Button>
        </div>
      </Modal>
    </div>
  )
}
