import { useSyncExternalStore } from 'react'
import { NavLink } from 'react-router-dom'
import { getCurrentRole } from '../../utils/auth'

const linkBase =
  'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-blue-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900'

function linkClass({ isActive }) {
  return [
    linkBase,
    isActive
      ? 'bg-white/[0.12] text-white shadow-sm ring-1 ring-white/10'
      : 'text-slate-300 hover:bg-white/[0.06] hover:text-white',
  ].join(' ')
}

function NavIcon({ active, children }) {
  return (
    <span
      className={[
        'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 transition-colors',
        active
          ? 'bg-blue-500/25 text-blue-100 ring-blue-400/35'
          : 'bg-white/[0.06] text-slate-400 ring-white/[0.06] group-hover:bg-white/[0.1] group-hover:text-slate-200',
      ].join(' ')}
    >
      {children}
    </span>
  )
}

function subscribeAdminUserKey(onStoreChange) {
  window.addEventListener('storage', onStoreChange)
  return () => window.removeEventListener('storage', onStoreChange)
}

/** Snapshot for useSyncExternalStore: role string or sentinel when absent. */
function getWorkspaceRoleSnapshot() {
  return getCurrentRole() ?? '__none__'
}

/** Primary paths allowed per role (order follows workspaceNavAll) */
const ROLE_PRIMARY_PATHS = {
  admin: ['/dashboard', '/upload', '/contacts', '/uploaded-files', '/templates', '/send-emails', '/email-logs', '/email-settings', '/calendly-settings', '/cleanup'],
  manager: ['/dashboard', '/upload', '/contacts', '/uploaded-files', '/templates', '/send-emails', '/email-logs', '/email-settings', '/calendly-settings'],
  viewer: ['/dashboard', '/contacts', '/uploaded-files', '/templates', '/email-logs'],
}

const workspaceNavAll = [
  {
    to: '/dashboard',
    label: 'Dashboard',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
      </svg>
    ),
  },
  {
    to: '/upload',
    label: 'Upload Excel',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
      </svg>
    ),
  },
  {
    to: '/contacts',
    label: 'Contacts',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
      </svg>
    ),
  },
  {
    to: '/uploaded-files',
    label: 'Uploaded Files',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
      </svg>
    ),
  },
  {
    to: '/templates',
    label: 'Email Templates',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    to: '/send-emails',
    label: 'Send Emails',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
      </svg>
    ),
  },
  {
    to: '/email-logs',
    label: 'Email Logs',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
      </svg>
    ),
  },
  {
    to: '/email-settings',
    label: 'Email Settings',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
  {
    to: '/calendly-settings',
    label: 'Calendly Template',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
        />
      </svg>
    ),
  },
  {
    to: '/cleanup',
    label: 'Cleanup',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
      </svg>
    ),
  },
]

const usersLink = {
  to: '/users',
  label: 'Users',
  icon: (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  ),
}

const profileLink = {
  to: '/profile',
  label: 'Profile',
  icon: (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  ),
}

const userNav = [
  {
    to: '/user',
    label: 'Home',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    ),
  },
  profileLink,
]

function filterWorkspacePrimary(role) {
  const allowed = new Set(ROLE_PRIMARY_PATHS[role])
  return workspaceNavAll.filter((item) => allowed.has(item.to))
}

function workspaceSecondary(role) {
  if (role === 'admin') return [usersLink, profileLink]
  if (role === 'manager' || role === 'viewer') return [profileLink]
  return []
}

export default function Sidebar({ variant, onNavigate }) {
  const roleSnap = useSyncExternalStore(subscribeAdminUserKey, getWorkspaceRoleSnapshot, () => '__none__')
  const storedRole = roleSnap === '__none__' ? null : roleSnap
  const workspaceRole = storedRole ?? (variant === 'admin' ? 'admin' : null)
  const useWorkspaceNav = workspaceRole != null

  const items = useWorkspaceNav ? filterWorkspacePrimary(workspaceRole) : userNav
  const secondary = useWorkspaceNav ? workspaceSecondary(workspaceRole) : []

  const homeTo = useWorkspaceNav ? '/dashboard' : '/user'

  const handleClick = () => {
    onNavigate?.()
  }

  return (
    <div className="flex h-full flex-col bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 text-white">
      <div className="border-b border-white/[0.08] px-4 py-6 sm:px-5">
        <NavLink
          to={homeTo}
          onClick={handleClick}
          className="flex items-center gap-3 rounded-xl p-1 outline-none ring-offset-2 ring-offset-slate-900 transition-opacity hover:opacity-95 focus-visible:ring-2 focus-visible:ring-blue-500/50"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-sm font-bold text-white shadow-lg shadow-blue-900/40">
            A
          </span>
          <span className="min-w-0">
            <span className="block truncate text-base font-semibold tracking-tight">Automation</span>
            <span className="mt-0.5 block text-xs text-slate-400">Email automation</span>
          </span>
        </NavLink>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4 sm:px-4" aria-label="Main">
        {items.map((item) => (
          <NavLink key={item.to} to={item.to} className={linkClass} onClick={handleClick} end={item.to === '/user'}>
            {({ isActive }) => (
              <>
                <NavIcon active={isActive}>{item.icon}</NavIcon>
                <span className="truncate">{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {secondary.length > 0 ? (
        <div className="border-t border-white/[0.08] px-3 py-4 sm:px-4">
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">Account</p>
          <div className="space-y-0.5">
            {secondary.map((item) => (
              <NavLink key={item.to} to={item.to} className={linkClass} onClick={handleClick}>
                {({ isActive }) => (
                  <>
                    <NavIcon active={isActive}>{item.icon}</NavIcon>
                    <span className="truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}
