import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { RefreshCw, Clock, CheckCircle2, XCircle, Activity } from 'lucide-react'
import { transferLogsApi } from '@/api/services'
import { StatusBadge, transferLogStatusBadge } from '@/components/ui/StatusBadge'
import { SelectFilter, FilterBar } from '@/components/ui/SearchFilter'
import { Pagination } from '@/components/ui/Pagination'
import { TableSkeleton } from '@/components/ui/Skeleton'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { formatDateTime } from '@/utils/format'
import { usePagination } from '@/hooks/usePagination'

export function TransferLogsPage() {
  const { page, pageSize, setPage, reset } = usePagination()
  const [channel, setChannel] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['transfer-logs', page, pageSize, channel, statusFilter],
    queryFn: () => transferLogsApi.list({ page, page_size: pageSize, channel, status: statusFilter }),
  })

  const rows = data?.data.data ?? []
  const total = data?.data.count ?? 0

  return (
    <div className="space-y-5">
      <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="page-title">EDI Transfer Logs</h1>
          <p className="text-sm text-slate-500 mt-0.5">SFTP / S3 upload attempts — retry history and error details</p>
        </div>
        <button onClick={() => refetch()} className="btn-secondary"><RefreshCw className="w-4 h-4" />Refresh</button>
      </motion.div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Attempts', value: total, icon: Activity, bg: 'bg-brand-600' },
          { label: 'Successful', value: rows.filter(r => r.status === 'SUCCESS').length, icon: CheckCircle2, bg: 'bg-emerald-500' },
          { label: 'Failed', value: rows.filter(r => r.status === 'FAILED').length, icon: XCircle, bg: 'bg-red-500' },
          { label: 'In Progress', value: rows.filter(r => r.status === 'IN_PROGRESS').length, icon: Clock, bg: 'bg-amber-500' },
        ].map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="card p-4 flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-white flex-shrink-0 ${stat.bg}`}>
              <stat.icon className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-slate-500">{stat.label}</p>
              <p className="text-xl font-bold tabular-nums">{stat.value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="card">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap gap-3 items-center justify-between">
          <FilterBar>
            <SelectFilter value={channel} onChange={v => { setChannel(v); reset() }} options={[{ value: 'SFTP', label: 'SFTP' }, { value: 'S3', label: 'S3' }]} placeholder="All Channels" className="w-36" />
            <SelectFilter value={statusFilter} onChange={v => { setStatusFilter(v); reset() }} options={[{ value: 'PENDING', label: 'Pending' }, { value: 'IN_PROGRESS', label: 'In Progress' }, { value: 'SUCCESS', label: 'Success' }, { value: 'FAILED', label: 'Failed' }]} placeholder="All Statuses" className="w-36" />
          </FilterBar>
          <button onClick={() => refetch()} className="btn-ghost p-2"><RefreshCw className="w-4 h-4" /></button>
        </div>

        {isLoading ? <TableSkeleton cols={8} /> : isError ? <ErrorState onRetry={() => refetch()} /> : rows.length === 0 ? (
          <EmptyState title="No transfer logs" message="Transfer logs will appear here after EDI file upload attempts." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-800/50"><tr>
                  <th className="table-th">EDI File</th>
                  <th className="table-th">Channel</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Attempt #</th>
                  <th className="table-th">Remote Path</th>
                  <th className="table-th">Message</th>
                  <th className="table-th">Started</th>
                  <th className="table-th">Finished</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rows.map((t, i) => {
                    const ts = transferLogStatusBadge(t.status)
                    return (
                      <motion.tr key={t.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="table-td font-mono text-xs">{t.filename ?? `#${t.edi_file}`}</td>
                        <td className="table-td"><span className="font-mono text-xs">{t.channel}</span></td>
                        <td className="table-td"><StatusBadge variant={ts.variant} label={ts.label} dot /></td>
                        <td className="table-td text-center font-bold">{t.attempt}</td>
                        <td className="table-td font-mono text-xs max-w-[160px] truncate text-slate-500">{t.remote_path ?? '—'}</td>
                        <td className="table-td text-xs max-w-[200px] truncate text-slate-500">{t.message ?? '—'}</td>
                        <td className="table-td text-xs text-slate-500">{t.started_at ? formatDateTime(t.started_at) : '—'}</td>
                        <td className="table-td text-xs text-slate-500">{t.finished_at ? formatDateTime(t.finished_at) : '—'}</td>
                      </motion.tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className="px-4 pb-3"><Pagination page={page} pageSize={pageSize} total={total} onPage={setPage} /></div>
          </>
        )}
      </div>
    </div>
  )
}
