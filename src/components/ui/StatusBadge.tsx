import { cn } from '@/utils/format'

type Variant = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'purple'

const variants: Record<Variant, string> = {
  success: 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/50',
  warning: 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800/50',
  danger:  'bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-800/50',
  info:    'bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-800/50',
  neutral: 'bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
  purple:  'bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-950/40 dark:text-purple-400 dark:border-purple-800/50',
}

const dots: Record<Variant, string> = {
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger:  'bg-red-500',
  info:    'bg-blue-500',
  neutral: 'bg-slate-400',
  purple:  'bg-purple-500',
}

interface BadgeProps {
  variant?: Variant
  label: string
  dot?: boolean
  className?: string
}

export function StatusBadge({ variant = 'neutral', label, dot = false, className }: BadgeProps) {
  return (
    <span className={cn('badge-base', variants[variant], className)}>
      {dot && <span className={cn('w-1.5 h-1.5 rounded-full flex-shrink-0', dots[variant])} />}
      {label}
    </span>
  )
}

// Map backend enum values to badge props
export function claimStatusBadge(status: string) {
  const map: Record<string, { variant: Variant; label: string }> = {
    DRAFT:                { variant: 'neutral',  label: 'Draft' },
    DOCUMENTS_REQUIRED:   { variant: 'warning',  label: 'Docs Required' },
    DOCUMENTS_COMPLETE:   { variant: 'info',     label: 'Docs Complete' },
    READY_FOR_837P:       { variant: 'purple',   label: 'Ready for 837P' },
    EDI_SENT:             { variant: 'info',     label: 'EDI Sent' },
    EDI_ACCEPTED:         { variant: 'success',  label: 'EDI Accepted' },
    ATTACHMENT_REQUIRED:  { variant: 'warning',  label: 'Attachment Req.' },
    ATTACHMENT_QUEUED:    { variant: 'info',     label: 'Attachment Queued' },
    ATTACHMENT_SUBMITTED: { variant: 'info',     label: 'Attachment Submitted' },
    ATTACHMENT_CONFIRMED: { variant: 'success',  label: 'Attachment OK' },
    UNDER_REVIEW:         { variant: 'warning',  label: 'Under Review' },
    PAID:                 { variant: 'success',  label: 'Paid' },
    DENIED:               { variant: 'danger',   label: 'Denied' },
  }
  return map[status] ?? { variant: 'neutral' as Variant, label: status }
}

export function batchStatusBadge(status: string) {
  const map: Record<string, { variant: Variant; label: string }> = {
    DRAFT:        { variant: 'neutral', label: 'Draft' },
    READY:        { variant: 'info',    label: 'Ready' },
    GENERATED:    { variant: 'purple',  label: 'Generated' },
    SUBMITTED:    { variant: 'info',    label: 'Submitted' },
    ACKNOWLEDGED: { variant: 'success', label: 'Acknowledged' },
    FAILED:       { variant: 'danger',  label: 'Failed' },
  }
  return map[status] ?? { variant: 'neutral' as Variant, label: status }
}

export function ediFileStatusBadge(status: string) {
  const map: Record<string, { variant: Variant; label: string }> = {
    GENERATED:    { variant: 'neutral', label: 'Generated' },
    UPLOAD_QUEUED:{ variant: 'warning', label: 'Upload Queued' },
    UPLOADED:     { variant: 'info',    label: 'Uploaded' },
    ACKNOWLEDGED: { variant: 'success', label: 'Acknowledged' },
    FAILED:       { variant: 'danger',  label: 'Failed' },
    ARCHIVED:     { variant: 'neutral', label: 'Archived' },
  }
  return map[status] ?? { variant: 'neutral' as Variant, label: status }
}

export function transferLogStatusBadge(status: string) {
  const map: Record<string, { variant: Variant; label: string }> = {
    PENDING:     { variant: 'neutral', label: 'Pending' },
    IN_PROGRESS: { variant: 'info',    label: 'In Progress' },
    SUCCESS:     { variant: 'success', label: 'Success' },
    FAILED:      { variant: 'danger',  label: 'Failed' },
  }
  return map[status] ?? { variant: 'neutral' as Variant, label: status }
}

export function ackStatusBadge(status: string) {
  const map: Record<string, { variant: Variant; label: string }> = {
    ACCEPTED: { variant: 'success', label: 'Accepted' },
    REJECTED: { variant: 'danger',  label: 'Rejected' },
    PARTIAL:  { variant: 'warning', label: 'Partial' },
    ERROR:    { variant: 'danger',  label: 'Error' },
  }
  return map[status] ?? { variant: 'neutral' as Variant, label: status }
}

export function envBadge(env: string) {
  return env === 'PRODUCTION'
    ? { variant: 'danger' as Variant, label: 'Production' }
    : { variant: 'info' as Variant, label: 'Test' }
}
