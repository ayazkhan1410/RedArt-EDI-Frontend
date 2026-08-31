import { motion } from 'framer-motion'
import { Inbox, AlertCircle, WifiOff } from 'lucide-react'

interface EmptyStateProps {
  title?: string
  message?: string
  action?: React.ReactNode
  icon?: React.ReactNode
}

export function EmptyState({ title = 'No results', message = 'Nothing to show here yet.', action, icon }: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-16 px-4 text-center"
    >
      <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
        {icon ?? <Inbox className="w-7 h-7 text-slate-400" />}
      </div>
      <h3 className="font-semibold text-slate-700 dark:text-slate-300 mb-1">{title}</h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </motion.div>
  )
}

interface ErrorStateProps {
  message?: string
  onRetry?: () => void
  offline?: boolean
}

export function ErrorState({ message, onRetry, offline }: ErrorStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col items-center justify-center py-16 px-4 text-center"
    >
      <div className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-950/40 flex items-center justify-center mb-4">
        {offline ? (
          <WifiOff className="w-7 h-7 text-red-400" />
        ) : (
          <AlertCircle className="w-7 h-7 text-red-400" />
        )}
      </div>
      <h3 className="font-semibold text-slate-700 dark:text-slate-300 mb-1">
        {offline ? 'Connection problem' : 'Something went wrong'}
      </h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs mb-4">
        {message ?? 'Unable to load data. Check the backend connection.'}
      </p>
      {onRetry && (
        <button onClick={onRetry} className="btn-secondary text-xs">
          Try again
        </button>
      )}
    </motion.div>
  )
}
