import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

export default function AppLayout() {
  const { user } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)

  const variant = user?.role === 'user' ? 'user' : 'admin'

  const closeMobile = () => setMobileOpen(false)

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 antialiased">
      {mobileOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-sm lg:hidden"
          aria-label="Close menu"
          onClick={closeMobile}
        />
      ) : null}

      <aside
        className="fixed inset-y-0 left-0 z-50 hidden w-[17rem] shadow-2xl shadow-slate-900/25 lg:block"
        aria-label="Sidebar"
      >
        <Sidebar variant={variant} />
      </aside>

      <aside
        className={[
          'fixed inset-y-0 left-0 z-50 w-[min(17rem,88vw)] max-w-[100vw] border-r border-slate-800/80 bg-slate-900 shadow-2xl transition-transform duration-300 ease-out lg:hidden',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
        aria-hidden={!mobileOpen}
      >
        <Sidebar variant={variant} onNavigate={closeMobile} />
      </aside>

      <div className="flex min-h-screen flex-col lg:pl-[17rem]">
        <Topbar onMenuClick={() => setMobileOpen(true)} />
        <main className="flex-1 px-4 py-6 sm:px-5 sm:py-8 lg:px-8 lg:py-10 xl:px-10">
          <div className="mx-auto w-full max-w-[1600px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
