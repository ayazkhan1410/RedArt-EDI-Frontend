import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, Pencil, Trash2, RefreshCw, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { batchesApi, batchClaimsApi } from '@/api/services'
import type { SubmissionBatch } from '@/types'
import { StatusBadge, batchStatusBadge, envBadge } from '@/components/ui/StatusBadge'
import { SearchBar, SelectFilter, FilterBar } from '@/components/ui/SearchFilter'
import { Pagination } from '@/components/ui/Pagination'
import { TableSkeleton } from '@/components/ui/Skeleton'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { Drawer } from '@/components/ui/Drawer'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { formatDate, formatCurrency } from '@/utils/format'
import { usePagination, useSearch } from '@/hooks/usePagination'

const BATCH_STATUSES = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'READY', label: 'Ready' },
  { value: 'GENERATED', label: 'Generated' },
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'ACKNOWLEDGED', label: 'Acknowledged' },
  { value: 'FAILED', label: 'Failed' },
]

export function BatchesPage() {
  const qc = useQueryClient()
  const { page, pageSize, setPage, reset } = usePagination()
  const { search, debouncedSearch, setSearch } = useSearch()
  const [statusFilter, setStatusFilter] = useState('')
  const [envFilter, setEnvFilter] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [addClaimDrawer, setAddClaimDrawer] = useState<SubmissionBatch | null>(null)
  const [editing, setEditing] = useState<SubmissionBatch | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<SubmissionBatch | null>(null)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['batches', page, pageSize, debouncedSearch, statusFilter, envFilter],
    queryFn: () => batchesApi.list({ page, page_size: pageSize, search: debouncedSearch, status: statusFilter, environment: envFilter }),
  })

  const createMutation = useMutation({ mutationFn: batchesApi.create, onSuccess: () => { toast.success('Batch created'); qc.invalidateQueries({ queryKey: ['batches'] }); setDrawerOpen(false) } })
  const updateMutation = useMutation({ mutationFn: ({ id, data }: { id: number; data: Partial<SubmissionBatch> }) => batchesApi.update(id, data), onSuccess: () => { toast.success('Batch updated'); qc.invalidateQueries({ queryKey: ['batches'] }); setDrawerOpen(false) } })
  const deleteMutation = useMutation({ mutationFn: (id: number) => batchesApi.delete(id), onSuccess: () => { toast.success('Batch deactivated'); qc.invalidateQueries({ queryKey: ['batches'] }); setDeleteTarget(null) } })
  const addClaimMutation = useMutation({
    mutationFn: ({ batchId, claim_id, st02 }: { batchId: number; claim_id: number; st02?: string }) => batchesApi.addClaim(batchId, { claim_id, st02 }),
    onSuccess: () => { toast.success('Claim added to batch'); qc.invalidateQueries({ queryKey: ['batches'] }); setAddClaimDrawer(null) },
  })

  const rows = data?.data.data ?? []
  const total = data?.data.count ?? 0

  return (
    <div className="space-y-5">
      <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Submission Batches</h1>
          <p className="text-sm text-slate-500 mt-0.5">Claim groups ready for 837P generation and SFTP submission</p>
        </div>
        <button onClick={() => { setEditing(null); setDrawerOpen(true) }} className="btn-primary"><Plus className="w-4 h-4" />New Batch</button>
      </motion.div>

      <div className="card">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex flex-wrap gap-3 flex-1">
            <SearchBar value={search} onChange={v => { setSearch(v); reset() }} placeholder="Search batch number…" className="w-64" />
            <FilterBar>
              <SelectFilter value={statusFilter} onChange={v => { setStatusFilter(v); reset() }} options={BATCH_STATUSES} placeholder="All Statuses" className="w-44" />
              <SelectFilter value={envFilter} onChange={v => { setEnvFilter(v); reset() }} options={[{ value: 'TEST', label: 'Test' }, { value: 'PRODUCTION', label: 'Production' }]} placeholder="All Environments" className="w-44" />
            </FilterBar>
          </div>
          <button onClick={() => refetch()} className="btn-ghost p-2"><RefreshCw className="w-4 h-4" /></button>
        </div>

        {isLoading ? <TableSkeleton cols={7} /> : isError ? <ErrorState onRetry={() => refetch()} /> : rows.length === 0 ? (
          <EmptyState title="No batches" message="Create a submission batch and add claims to it before generating 837P files." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-800/50"><tr>
                  <th className="table-th">Batch #</th>
                  <th className="table-th">Environment</th>
                  <th className="table-th">Claims</th>
                  <th className="table-th">Total Amount</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Created</th>
                  <th className="table-th w-28">Actions</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rows.map((b, i) => {
                    const bs = batchStatusBadge(b.status)
                    const eb = envBadge(b.environment)
                    return (
                      <motion.tr key={b.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="table-td font-mono text-xs font-semibold">{b.batch_number}</td>
                        <td className="table-td"><StatusBadge variant={eb.variant} label={eb.label} /></td>
                        <td className="table-td"><span className="font-bold text-brand-700 dark:text-brand-400">{b.claim_count}</span></td>
                        <td className="table-td font-medium">{formatCurrency(b.total_amount)}</td>
                        <td className="table-td"><StatusBadge variant={bs.variant} label={bs.label} dot /></td>
                        <td className="table-td text-xs text-slate-500">{formatDate(b.created_at)}</td>
                        <td className="table-td">
                          <div className="flex items-center gap-1">
                            <button onClick={() => setAddClaimDrawer(b)} className="btn-ghost p-1.5 text-brand-600" title="Add claim"><UserPlus className="w-3.5 h-3.5" /></button>
                            <button onClick={() => { setEditing(b); setDrawerOpen(true) }} className="btn-ghost p-1.5"><Pencil className="w-3.5 h-3.5" /></button>
                            <button onClick={() => setDeleteTarget(b)} className="btn-ghost p-1.5 text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </td>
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

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editing ? 'Edit Batch' : 'New Batch'}
        footer={<div className="flex justify-end gap-3"><button className="btn-secondary" onClick={() => setDrawerOpen(false)}>Cancel</button><button className="btn-primary" form="batch-form" type="submit">{editing ? 'Update' : 'Create'}</button></div>}
      >
        <form id="batch-form" onSubmit={e => {
          e.preventDefault()
          const fd = new FormData(e.target as HTMLFormElement)
          const d: Partial<SubmissionBatch> = {
            batch_number: fd.get('batch_number') as string,
            trading_partner: parseInt(fd.get('trading_partner') as string),
            environment: fd.get('environment') as 'TEST' | 'PRODUCTION',
            status: fd.get('status') as any,
          }
          editing ? updateMutation.mutate({ id: editing.id, data: d }) : createMutation.mutate(d)
        }} className="space-y-4">
          <div><label className="label">Batch Number *</label><input required name="batch_number" className="input font-mono" defaultValue={editing?.batch_number} /></div>
          <div><label className="label">Trading Partner ID *</label><input required type="number" name="trading_partner" className="input" defaultValue={editing?.trading_partner} /></div>
          <div>
            <label className="label">Environment</label>
            <select name="environment" className="input" defaultValue={editing?.environment ?? 'TEST'}>
              <option value="TEST">TEST</option>
              <option value="PRODUCTION">PRODUCTION</option>
            </select>
          </div>
          <div>
            <label className="label">Status</label>
            <select name="status" className="input" defaultValue={editing?.status ?? 'DRAFT'}>
              {BATCH_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
        </form>
      </Drawer>

      {/* Add Claim to Batch drawer */}
      <Drawer open={!!addClaimDrawer} onClose={() => setAddClaimDrawer(null)} title={`Add Claim to Batch ${addClaimDrawer?.batch_number}`}
        footer={<div className="flex justify-end gap-3"><button className="btn-secondary" onClick={() => setAddClaimDrawer(null)}>Cancel</button><button className="btn-primary" form="add-claim-form" type="submit">Add Claim</button></div>}
      >
        <form id="add-claim-form" onSubmit={e => {
          e.preventDefault()
          const fd = new FormData(e.target as HTMLFormElement)
          if (!addClaimDrawer) return
          addClaimMutation.mutate({ batchId: addClaimDrawer.id, claim_id: parseInt(fd.get('claim_id') as string), st02: fd.get('st02') as string || undefined })
        }} className="space-y-4">
          <div><label className="label">Claim ID *</label><input required type="number" name="claim_id" className="input" /></div>
          <div><label className="label">ST02 (optional)</label><input name="st02" className="input font-mono" placeholder="Transaction set identifier" /></div>
        </form>
      </Drawer>

      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Deactivate Batch" message={`Deactivate batch "${deleteTarget?.batch_number}"?`} confirmLabel="Deactivate" loading={deleteMutation.isPending} />
    </div>
  )
}
