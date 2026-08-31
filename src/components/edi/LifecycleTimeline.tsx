import { motion } from 'framer-motion'
import { CheckCircle2, Clock, FileText, Send, ArrowRight, AlertCircle, Inbox } from 'lucide-react'
import { cn } from '@/utils/format'

type LifecycleStage =
  | 'claim'
  | 'validation'
  | 'batch'
  | '837p'
  | 'sftp'
  | '999'
  | '277ca'
  | '835'

interface StageConfig {
  id: LifecycleStage
  label: string
  sublabel: string
  icon: React.ElementType
}

const STAGES: StageConfig[] = [
  { id: 'claim',      label: 'Claim',         sublabel: 'Created / Documented',  icon: FileText },
  { id: 'validation', label: 'Validation',    sublabel: 'Doc completeness check', icon: CheckCircle2 },
  { id: 'batch',      label: 'Batch',         sublabel: 'Grouped for submission', icon: Inbox },
  { id: '837p',       label: '837P',          sublabel: 'EDI file generated',     icon: Clock },
  { id: 'sftp',       label: 'SFTP Upload',   sublabel: 'Sent to payer',          icon: Send },
  { id: '999',        label: '999 ACK',       sublabel: 'Structural accept',      icon: CheckCircle2 },
  { id: '277ca',      label: '277CA',         sublabel: 'Claim status (future)',  icon: AlertCircle },
  { id: '835',        label: '835',           sublabel: 'Remittance (future)',    icon: AlertCircle },
]

type StageStatus = 'completed' | 'active' | 'pending' | 'future'

interface Props {
  activeStage?: LifecycleStage
  claimStatus?: string
  className?: string
}

function stageStatusFromClaim(claimStatus: string): LifecycleStage {
  if (['PAID', 'DENIED'].includes(claimStatus)) return '835'
  if (claimStatus === 'EDI_ACCEPTED') return '999'
  if (claimStatus === 'EDI_SENT') return 'sftp'
  if (claimStatus === 'READY_FOR_837P') return '837p'
  if (['DOCUMENTS_COMPLETE'].includes(claimStatus)) return 'batch'
  if (['DOCUMENTS_REQUIRED', 'ATTACHMENT_REQUIRED'].includes(claimStatus)) return 'validation'
  return 'claim'
}

export function EDILifecycleTimeline({ activeStage, claimStatus, className }: Props) {
  const current: LifecycleStage = activeStage ?? (claimStatus ? stageStatusFromClaim(claimStatus) : 'claim')
  const currentIdx = STAGES.findIndex((s) => s.id === current)

  function getStatus(idx: number): StageStatus {
    if (idx < currentIdx) return 'completed'
    if (idx === currentIdx) return 'active'
    if (STAGES[idx].id === '277ca' || STAGES[idx].id === '835') return 'future'
    return 'pending'
  }

  return (
    <div className={cn('w-full', className)}>
      <div className="flex items-start gap-0 overflow-x-auto pb-2">
        {STAGES.map((stage, idx) => {
          const status = getStatus(idx)
          const Icon = stage.icon
          const isLast = idx === STAGES.length - 1

          return (
            <div key={stage.id} className="flex items-start flex-shrink-0">
              <div className="flex flex-col items-center min-w-[80px]">
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: idx * 0.06, duration: 0.2 }}
                  className={cn(
                    'w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all duration-300',
                    status === 'completed' && 'bg-brand-600 border-brand-600 text-white',
                    status === 'active' && 'bg-brand-50 border-brand-600 text-brand-600 dark:bg-brand-950/40 dark:border-brand-400 dark:text-brand-400 ring-4 ring-brand-100 dark:ring-brand-900/40',
                    status === 'pending' && 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 text-slate-400',
                    status === 'future' && 'bg-slate-50 dark:bg-slate-900/50 border-dashed border-slate-300 dark:border-slate-700 text-slate-300 dark:text-slate-600',
                  )}
                >
                  <Icon className="w-4 h-4" />
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.06 + 0.1 }}
                  className="mt-2 text-center px-1"
                >
                  <p className={cn(
                    'text-xs font-semibold leading-tight',
                    status === 'completed' && 'text-brand-700 dark:text-brand-400',
                    status === 'active' && 'text-brand-700 dark:text-brand-300',
                    (status === 'pending' || status === 'future') && 'text-slate-400 dark:text-slate-500',
                  )}>
                    {stage.label}
                  </p>
                  <p className={cn(
                    'text-[10px] leading-tight mt-0.5',
                    status === 'future' ? 'text-slate-300 dark:text-slate-600' : 'text-slate-400 dark:text-slate-500',
                  )}>
                    {stage.sublabel}
                  </p>
                </motion.div>
              </div>
              {!isLast && (
                <div className="flex items-center mt-4">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ delay: idx * 0.06 + 0.05, duration: 0.25 }}
                    className={cn(
                      'h-0.5 w-6 origin-left',
                      idx < currentIdx ? 'bg-brand-500' : 'bg-slate-200 dark:bg-slate-700',
                    )}
                  />
                  <ArrowRight className={cn(
                    'w-3 h-3 flex-shrink-0',
                    idx < currentIdx ? 'text-brand-400' : 'text-slate-300 dark:text-slate-600',
                  )} />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
