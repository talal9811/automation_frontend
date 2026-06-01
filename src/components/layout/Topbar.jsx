import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getAuthToken } from '../../lib/authToken'
import { titleForPath } from '../../lib/routeTitles'
import { resolveWorkspaceRole } from '../../utils/auth'
import { Button } from '../ui/Button'

export default function Topbar({ onMenuClick }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, loading, logout } = useAuth()
  const hasSession = Boolean(user) || Boolean(getAuthToken())
  const title = titleForPath(location.pathname)

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const workspaceRole = resolveWorkspaceRole(user)
  const roleLabel =
    workspaceRole === 'admin'
      ? 'Administrator'
      : workspaceRole === 'manager'
        ? 'Manager'
        : workspaceRole === 'viewer'
          ? 'Viewer'
          : user?.role === 'user'
            ? 'User'
            : user?.role === 'admin'
              ? 'Administrator'
              : null

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/90 shadow-sm shadow-slate-900/[0.03] backdrop-blur-md supports-[backdrop-filter]:bg-white/80">
      <div className="flex min-h-14 items-center justify-between gap-3 px-4 py-2.5 sm:min-h-16 sm:gap-4 sm:px-5 lg:px-8">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <button
            type="button"
            className="inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-800 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 lg:hidden"
            aria-label="Open menu"
            onClick={onMenuClick}
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <div className="min-w-0 py-0.5 lg:hidden">
            <h1 className="truncate text-lg font-bold tracking-tight text-slate-900">{title}</h1>
          </div>

          <div className="hidden min-w-0 py-0.5 lg:block">
            <p className="text-sm font-semibold tracking-tight text-slate-900">Automation</p>
            <p className="text-xs text-slate-500">Email automation workspace</p>
          </div>
        </div>

        <div className="flex max-w-[55%] flex-shrink-0 items-center gap-2 sm:max-w-none sm:gap-3">
          {loading && !user ? (
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" aria-label="Loading" />
          ) : user ? (
            <div className="min-w-0 text-right">
              <p className="truncate text-xs font-medium text-slate-900 sm:text-sm">{user.email}</p>
              {roleLabel ? <p className="truncate text-[10px] text-slate-500 sm:text-xs">{roleLabel}</p> : null}
            </div>
          ) : null}
          {hasSession && user ? (
            <Button type="button" variant="dangerOutline" size="sm" onClick={handleLogout} className="shrink-0">
              Logout
            </Button>
          ) : !loading && !user ? (
            <Button type="button" variant="primary" size="sm" onClick={() => navigate('/login')} className="shrink-0">
              Login
            </Button>
          ) : null}
        </div>
      </div>
    </header>
  )
}
