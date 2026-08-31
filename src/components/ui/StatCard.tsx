import { motion } from 'framer-motion'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { cn } from '@/utils/format'

interface StatCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: React.ReactNode
  iconBg?: string
  trend?: number
  loading?: boolean
  delay?: number
  onClick?: () => void
}

export function StatCard({ title, value, subtitle, icon, iconBg = 'bg-brand-600', trend, loading, delay = 0, onClick }: StatCardProps) {
  if (loading) {
    return (
      <div className="card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="h-4 w-24 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
          <div className="h-9 w-9 bg-slate-200 dark:bg-slate-700 rounded-xl animate-pulse" />
        </div>
        <div className="h-8 w-20 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
        <div className="h-3 w-32 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
      onClick={onClick}
      className={cn(
        'card p-5 group transition-all duration-200',
        onClick && 'cursor-pointer hover:shadow-md hover:-translate-y-0.5 hover:border-brand-200 dark:hover:border-brand-800/60',
      )}
    >
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
        <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center text-white flex-shrink-0', iconBg)}>
          {icon}
        </div>
      </div>
      <p className="text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">{value}</p>
      <div className="flex items-center gap-1.5 mt-1.5">
        {trend !== undefined && (
          trend > 0 ? (
            <span className="flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400 text-xs font-medium">
              <TrendingUp className="w-3 h-3" />{trend}%
            </span>
          ) : trend < 0 ? (
            <span className="flex items-center gap-0.5 text-red-500 text-xs font-medium">
              <TrendingDown className="w-3 h-3" />{Math.abs(trend)}%
            </span>
          ) : (
            <span className="flex items-center gap-0.5 text-slate-400 text-xs">
              <Minus className="w-3 h-3" />0%
            </span>
          )
        )}
        {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
    </motion.div>
  )
}
