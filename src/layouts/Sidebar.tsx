import { NavLink, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, Users, Building2, UserCog, Route, Ruler,
  ClipboardList, FileText, ListChecks, Layers, Paperclip,
  FileCode2, ArrowUpDown, CheckSquare, Key, FolderOpen, Hash,
  ChevronDown, X,
} from 'lucide-react'
import { cn } from '@/utils/format'

interface NavItem {
  to: string
  icon: React.ElementType
  label: string
  group?: string
}

const NAV: NavItem[] = [
  { to: '/',                  icon: LayoutDashboard,  label: 'Dashboard' },
  // Partners & Providers
  { to: '/trading-partners',  icon: Users,            label: 'Trading Partners',      group: 'Partners' },
  { to: '/providers',         icon: Building2,        label: 'Providers',             group: 'Partners' },
  // Patients & Trips
  { to: '/patients',          icon: UserCog,          label: 'Patients',              group: 'NEMT' },
  { to: '/nemt-trips',        icon: Route,            label: 'NEMT Trips',            group: 'NEMT' },
  { to: '/long-distance-rules', icon: Ruler,          label: 'Long Distance Rules',   group: 'NEMT' },
  // Claims
  { to: '/claims',            icon: ClipboardList,    label: 'Claims',                group: 'Claims' },
  { to: '/claim-documents',   icon: FileText,         label: 'Claim Documents',       group: 'Claims' },
  { to: '/service-lines',     icon: ListChecks,       label: 'Service Lines',         group: 'Claims' },
  { to: '/batches',           icon: Layers,           label: 'Submission Batches',    group: 'Claims' },
  { to: '/attachments',       icon: Paperclip,        label: 'Attachments',           group: 'Claims' },
  // EDI
  { to: '/edi-files',         icon: FileCode2,        label: 'EDI Files',             group: 'EDI' },
  { to: '/control-numbers',   icon: Hash,             label: 'Control Numbers',       group: 'EDI' },
  { to: '/transfer-logs',     icon: ArrowUpDown,      label: 'Transfer Logs',         group: 'EDI' },
  { to: '/acknowledgements',  icon: CheckSquare,      label: 'Acknowledgements',      group: 'EDI' },
  // SFTP
  { to: '/sftp-credentials',  icon: Key,              label: 'SFTP Credentials',      group: 'SFTP' },
  { to: '/sftp-directories',  icon: FolderOpen,       label: 'SFTP Directories',      group: 'SFTP' },
]

const GROUPS = ['Partners', 'NEMT', 'Claims', 'EDI', 'SFTP']

interface Props {
  open: boolean
  onClose: () => void
}

export function Sidebar({ open, onClose }: Props) {
  return (
    <>
      {/* Mobile overlay */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-30 bg-black/40 lg:hidden"
            onClick={onClose}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.aside
        initial={false}
        animate={{ x: open ? 0 : '-100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 300 }}
        className={cn(
          'fixed left-0 top-0 bottom-0 z-40 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-700/60 flex flex-col lg:translate-x-0 lg:static lg:z-auto',
        )}
      >
        {/* Logo */}
        <div className="flex items-center justify-between px-5 py-5 border-b border-slate-200 dark:border-slate-700/60 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center flex-shrink-0">
              <FileCode2 className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="font-bold text-slate-900 dark:text-slate-100 text-sm leading-none">RedArt EDI</p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">Healthcare Platform</p>
            </div>
          </div>
          <button onClick={onClose} className="lg:hidden btn-ghost p-1.5">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
          {/* Dashboard always first */}
          <SidebarLink item={NAV[0]} onClick={onClose} />

          {GROUPS.map((group) => (
            <NavGroup key={group} label={group} items={NAV.filter((n) => n.group === group)} onItemClick={onClose} />
          ))}
        </nav>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-700/60 flex-shrink-0">
          <p className="text-[10px] text-slate-400 dark:text-slate-500 text-center">
            Colorado Medicaid NEMT · 837P EDI
          </p>
        </div>
      </motion.aside>
    </>
  )
}

function SidebarLink({ item, onClick }: { item: NavItem; onClick?: () => void }) {
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      onClick={onClick}
      className={({ isActive }) => cn('nav-item', isActive ? 'nav-item-active' : 'nav-item-inactive')}
    >
      {({ isActive }) => (
        <>
          <item.icon className={cn('w-4 h-4 flex-shrink-0', isActive ? 'text-white' : '')} />
          <span className="truncate text-sm">{item.label}</span>
        </>
      )}
    </NavLink>
  )
}

function NavGroup({ label, items, onItemClick }: { label: string; items: NavItem[]; onItemClick?: () => void }) {
  const location = useLocation()
  const hasActive = items.some((i) => location.pathname.startsWith(i.to))

  return (
    <div className="mt-3">
      <p className="px-3 mb-1 text-[10px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
        {label}
      </p>
      <div className="space-y-0.5">
        {items.map((item) => (
          <SidebarLink key={item.to} item={item} onClick={onItemClick} />
        ))}
      </div>
    </div>
  )
}
