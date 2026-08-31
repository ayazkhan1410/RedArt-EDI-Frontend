import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Header } from './Header'

const ROUTE_TITLES: Record<string, string> = {
  '/':                  'Dashboard',
  '/trading-partners':  'Trading Partners',
  '/providers':         'Provider Billing Profiles',
  '/patients':          'Patients',
  '/nemt-trips':        'NEMT Trips',
  '/long-distance-rules': 'Long Distance Rules',
  '/claims':            'Claims',
  '/claim-documents':   'Claim Documents',
  '/service-lines':     'Claim Service Lines',
  '/batches':           'Submission Batches',
  '/attachments':       'Attachment Submissions',
  '/edi-files':         'EDI Files',
  '/control-numbers':   'Control Numbers',
  '/transfer-logs':     'Transfer Logs',
  '/acknowledgements':  'EDI Acknowledgements',
  '/sftp-credentials':  'SFTP Credentials',
  '/sftp-directories':  'SFTP Directories',
}

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()
  const title = ROUTE_TITLES[location.pathname] ?? 'RedArt EDI'

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* Sidebar — sticky on desktop, drawer on mobile */}
      <div className="hidden lg:flex lg:flex-shrink-0">
        <div className="w-64">
          <Sidebar open={true} onClose={() => {}} />
        </div>
      </div>
      <div className="lg:hidden">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      </div>

      {/* Main content */}
      <div className="flex flex-col flex-1 overflow-hidden">
        <Header onMenuToggle={() => setSidebarOpen((o) => !o)} title={title} />
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
