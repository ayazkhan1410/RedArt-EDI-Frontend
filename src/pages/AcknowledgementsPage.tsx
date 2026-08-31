import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, Pencil, Trash2, RefreshCw, CheckSquare } from 'lucide-react'
import { toast } from 'sonner'
import { acknowledgementsApi } from '@/api/services'
import type { EDIAcknowledgement } from '@/types'
import { StatusBadge, ackStatusBadge } from '@/components/ui/StatusBadge'
import { SearchBar, SelectFilter, FilterBar } from '@/components/ui/SearchFilter'
import { Pagination } from '@/components/ui/Pagination'
import { TableSkeleton } from '@/components/ui/Skeleton'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { Drawer } from '@/components/ui/Drawer'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { formatDate, formatDateTime } from '@/utils/format'
import { usePagination, useSearch } from '@/hooks/usePagination'

const ACK_STATUSES = [
  { value: 'ACCEPTED', label: 'Accepted' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'PARTIAL',  label: 'Partial' },
  { value: 'ERROR',    label: 'Error' },
]

const ACK_TYPES = [
  { value: '999', label: '999 – Implementation ACK' },
  { value: '277', label: '277 – Claim Status' },
  { value: 'OTHER', label: 'Other' },
]

export function AcknowledgementsPage() {
  const qc = useQueryClient()
  const { page, pageSize, setPage, reset } = usePagination()
  const { search, debouncedSearch, setSearch } = useSearch()
  const [statusFilter, setStatusFilter] = useState('')
  const [ackTypeFilter, setAckTypeFilter] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [applyDrawer, setApplyDrawer] = useState(false)
  const [editing, setEditing] = useState<EDIAcknowledgement | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<EDIAcknowledgement | null>(null)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['acks', page, pageSize, debouncedSearch, statusFilter, ackTypeFilter],
    queryFn: () => acknowledgementsApi.list({
      page, page_size: pageSize, search: debouncedSearch,
      status: statusFilter, ack_type: ackTypeFilter,
    }),
  })

  const createMutation = useMutation({
    mutationFn: acknowledgementsApi.create,
    onSuccess: () => { toast.success('Acknowledgement created'); qc.invalidateQueries({ queryKey: ['acks'] }); setDrawerOpen(false) },
  })
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<EDIAcknowledgement> }) => acknowledgementsApi.update(id, data),
    onSuccess: () => { toast.success('Acknowledgement updated'); qc.invalidateQueries({ queryKey: ['acks'] }); setDrawerOpen(false) },
  })
  const deleteMutation = useMutation({
    mutationFn: (id: number) => acknowledgementsApi.delete(id),
    onSuccess: () => { toast.success('Acknowledgement removed'); qc.invalidateQueries({ queryKey: ['acks'] }); setDeleteTarget(null) },
  })
  const applyMutation = useMutation({
    mutationFn: acknowledgementsApi.apply,
    onSuccess: () => { toast.success('Acknowledgement applied to batch'); qc.invalidateQueries({ queryKey: ['acks'] }); setApplyDrawer(false) },
  })

  const rows = data?.data.data ?? []
  const total = data?.data.count ?? 0

  return (
    <div className="space-y-5">
      <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="page-title">EDI Acknowledgements</h1>
          <p className="text-sm text-slate-500 mt-0.5">999 / 277 inbound acknowledgements from payer</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setApplyDrawer(true)} className="btn-secondary">
            <CheckSquare className="w-4 h-4 text-emerald-500" />Apply ACK to Batch
          </button>
          <button onClick={() => { setEditing(null); setDrawerOpen(true) }} className="btn-primary">
            <Plus className="w-4 h-4" />New ACK
          </button>
        </div>
      </motion.div>

      <div className="card">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex flex-wrap gap-3 flex-1">
            <SearchBar value={search} onChange={v => { setSearch(v); reset() }} placeholder="Search batch #, ST02…" className="w-64" />
            <FilterBar>
              <SelectFilter value={statusFilter} onChange={v => { setStatusFilter(v); reset() }} options={ACK_STATUSES} placeholder="All Statuses" className="w-40" />
              <SelectFilter value={ackTypeFilter} onChange={v => { setAckTypeFilter(v); reset() }} options={ACK_TYPES} placeholder="All Types" className="w-44" />
            </FilterBar>
          </div>
          <button onClick={() => refetch()} className="btn-ghost p-2"><RefreshCw className="w-4 h-4" /></button>
        </div>

        {isLoading ? <TableSkeleton cols={8} /> : isError ? <ErrorState onRetry={() => refetch()} /> : rows.length === 0 ? (
          <EmptyState
            title="No acknowledgements"
            message="999 and 277 inbound acknowledgements from the payer will appear here."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-800/50">
                  <tr>
                    <th className="table-th">Batch #</th>
                    <th className="table-th">ACK Type</th>
                    <th className="table-th">Status</th>
                    <th className="table-th">ST02</th>
                    <th className="table-th">Raw File Ref</th>
                    <th className="table-th">Acknowledged At</th>
                    <th className="table-th">Created</th>
                    <th className="table-th w-20">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rows.map((ack, i) => {
                    const sb = ackStatusBadge(ack.status)
                    return (
                      <motion.tr
                        key={ack.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: i * 0.025 }}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="table-td font-mono text-xs font-semibold">
                          {ack.batch_number ?? `#${ack.batch}`}
                        </td>
                        <td className="table-td">
                          <span className="font-mono text-xs bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 px-2 py-0.5 rounded border border-indigo-200 dark:border-indigo-800/50">
                            {ack.ack_type}
                          </span>
                        </td>
                        <td className="table-td"><StatusBadge variant={sb.variant} label={sb.label} dot /></td>
                        <td className="table-td font-mono text-xs">{ack.affected_st02 ?? '—'}</td>
                        <td className="table-td font-mono text-xs text-slate-500 truncate max-w-[160px]">
                          {ack.raw_file_ref ?? '—'}
                        </td>
                        <td className="table-td text-xs text-slate-500">
                          {ack.acknowledged_at ? formatDateTime(ack.acknowledged_at) : '—'}
                        </td>
                        <td className="table-td text-xs text-slate-500">{formatDate(ack.created_at)}</td>
                        <td className="table-td">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => { setEditing(ack); setDrawerOpen(true) }}
                              className="btn-ghost p-1.5"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeleteTarget(ack)}
                              className="btn-ghost p-1.5 text-red-500"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className="px-4 pb-3">
              <Pagination page={page} pageSize={pageSize} total={total} onPage={setPage} />
            </div>
          </>
        )}
      </div>

      {/* Create / Edit drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editing ? 'Edit Acknowledgement' : 'New Acknowledgement'}
        footer={
          <div className="flex justify-end gap-3">
            <button className="btn-secondary" onClick={() => setDrawerOpen(false)}>Cancel</button>
            <button className="btn-primary" form="ack-form" type="submit">
              {editing ? 'Update' : 'Create'}
            </button>
          </div>
        }
      >
        <AckForm
          initial={editing}
          onSubmit={d => editing
            ? updateMutation.mutate({ id: editing.id, data: d as Partial<EDIAcknowledgement> })
            : createMutation.mutate(d as Partial<EDIAcknowledgement>)
          }
        />
      </Drawer>

      {/* Apply ACK to batch drawer */}
      <Drawer
        open={applyDrawer}
        onClose={() => setApplyDrawer(false)}
        title="Apply Acknowledgement to Batch"
        size="sm"
        footer={
          <div className="flex justify-end gap-3">
            <button className="btn-secondary" onClick={() => setApplyDrawer(false)}>Cancel</button>
            <button
              className="btn-primary"
              form="apply-ack-form"
              type="submit"
              disabled={applyMutation.isPending}
            >
              {applyMutation.isPending ? 'Applying…' : 'Apply ACK'}
            </button>
          </div>
        }
      >
        <form
          id="apply-ack-form"
          onSubmit={e => {
            e.preventDefault()
            const fd = new FormData(e.target as HTMLFormElement)
            applyMutation.mutate({
              batch_id: parseInt(fd.get('batch_id') as string),
              ack_type: fd.get('ack_type') as string || undefined,
              status: fd.get('status') as string || undefined,
              affected_st02: fd.get('affected_st02') as string || undefined,
              message: fd.get('message') as string || undefined,
              raw_file_ref: fd.get('raw_file_ref') as string || undefined,
            })
          }}
          className="space-y-4"
        >
          <div className="card p-3 bg-indigo-50 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800/50 text-sm text-indigo-700 dark:text-indigo-300">
            Applies the acknowledgement and updates the batch status accordingly.
          </div>
          <div>
            <label className="label">Batch ID *</label>
            <input required type="number" name="batch_id" className="input" />
          </div>
          <div>
            <label className="label">ACK Type</label>
            <select name="ack_type" className="input" defaultValue="999">
              {ACK_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Status</label>
            <select name="status" className="input" defaultValue="ACCEPTED">
              {ACK_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Affected ST02</label>
            <input name="affected_st02" className="input font-mono" placeholder="Transaction set identifier" />
          </div>
          <div>
            <label className="label">Message</label>
            <input name="message" className="input" placeholder="Optional payer message" />
          </div>
          <div>
            <label className="label">Raw File Reference</label>
            <input name="raw_file_ref" className="input font-mono" placeholder="Path or reference to raw 999 file" />
          </div>
        </form>
      </Drawer>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Remove Acknowledgement"
        message="Remove this acknowledgement record? This cannot be undone."
        confirmLabel="Remove"
        loading={deleteMutation.isPending}
      />
    </div>
  )
}

function AckForm({
  initial,
  onSubmit,
}: {
  initial: EDIAcknowledgement | null
  onSubmit: (d: Record<string, unknown>) => void
}) {
  return (
    <form
      id="ack-form"
      onSubmit={e => {
        e.preventDefault()
        const fd = new FormData(e.target as HTMLFormElement)
        onSubmit({
          batch: parseInt(fd.get('batch') as string),
          edi_file: fd.get('edi_file') ? parseInt(fd.get('edi_file') as string) : undefined,
          ack_type: fd.get('ack_type'),
          status: fd.get('status'),
          affected_st02: fd.get('affected_st02') || undefined,
          raw_file_ref: fd.get('raw_file_ref') || undefined,
          message: fd.get('message') || undefined,
          acknowledged_at: fd.get('acknowledged_at') || undefined,
        })
      }}
      className="space-y-4"
    >
      <div>
        <label className="label">Batch ID *</label>
        <input required type="number" name="batch" className="input" defaultValue={initial?.batch} />
      </div>
      <div>
        <label className="label">EDI File ID (optional)</label>
        <input type="number" name="edi_file" className="input" defaultValue={initial?.edi_file ?? ''} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">ACK Type</label>
          <select name="ack_type" className="input" defaultValue={initial?.ack_type ?? '999'}>
            {ACK_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Status</label>
          <select name="status" className="input" defaultValue={initial?.status ?? 'ACCEPTED'}>
            {ACK_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="label">Affected ST02</label>
        <input name="affected_st02" className="input font-mono" defaultValue={initial?.affected_st02 ?? ''} placeholder="e.g. 0001" />
      </div>
      <div>
        <label className="label">Raw File Reference</label>
        <input name="raw_file_ref" className="input font-mono" defaultValue={initial?.raw_file_ref ?? ''} />
      </div>
      <div>
        <label className="label">Message</label>
        <input name="message" className="input" defaultValue={initial?.message ?? ''} />
      </div>
      <div>
        <label className="label">Acknowledged At</label>
        <input type="datetime-local" name="acknowledged_at" className="input" defaultValue={initial?.acknowledged_at?.slice(0, 16) ?? ''} />
      </div>
    </form>
  )
}
