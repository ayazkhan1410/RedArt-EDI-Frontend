import { Menu, Sun, Moon, Bell } from 'lucide-react'
import { useTheme } from '@/hooks/useTheme'
import { motion } from 'framer-motion'

interface Props {
  onMenuToggle: () => void
  title?: string
}

export function Header({ onMenuToggle, title }: Props) {
  const { theme, toggle } = useTheme()

  return (
    <header className="h-14 flex-shrink-0 flex items-center justify-between gap-4 px-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700/60 sticky top-0 z-20">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuToggle}
          className="btn-ghost p-2 lg:hidden"
          aria-label="Toggle menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        {title && (
          <motion.h1
            key={title}
            initial={{ opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-sm font-semibold text-slate-700 dark:text-slate-300 hidden sm:block"
          >
            {title}
          </motion.h1>
        )}
      </div>

      <div className="flex items-center gap-1">
        {/* Future notification bell */}
        <button className="btn-ghost p-2 relative" aria-label="Notifications">
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-brand-500 rounded-full" />
        </button>
        <button onClick={toggle} className="btn-ghost p-2" aria-label="Toggle theme">
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </header>
  )
}
