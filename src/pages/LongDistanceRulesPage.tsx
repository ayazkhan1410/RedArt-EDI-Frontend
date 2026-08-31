import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, Pencil, Trash2, RefreshCw, Info } from 'lucide-react'
import { toast } from 'sonner'
import { longDistanceRulesApi } from '@/api/services'
import type { LongDistanceRule } from '@/types'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Pagination } from '@/components/ui/Pagination'
import { TableSkeleton } from '@/components/ui/Skeleton'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { Drawer } from '@/components/ui/Drawer'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { formatDate } from '@/utils/format'
import { usePagination } from '@/hooks/usePagination'

export function LongDistanceRulesPage() {
  const qc = useQueryClient()
  const { page, pageSize, setPage } = usePagination(50)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<LongDistanceRule | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<LongDistanceRule | null>(null)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['long-distance-rules', page],
    queryFn: () => longDistanceRulesApi.list({ page, page_size: pageSize }),
  })

  const createMutation = useMutation({ mutationFn: longDistanceRulesApi.create, onSuccess: () => { toast.success('Rule created'); qc.invalidateQueries({ queryKey: ['long-distance-rules'] }); setDrawerOpen(false) } })
  const updateMutation = useMutation({ mutationFn: ({ id, data }: { id: number; data: Partial<LongDistanceRule> }) => longDistanceRulesApi.update(id, data), onSuccess: () => { toast.success('Rule updated'); qc.invalidateQueries({ queryKey: ['long-distance-rules'] }); setDrawerOpen(false) } })
  const deleteMutation = useMutation({ mutationFn: (id: number) => longDistanceRulesApi.delete(id), onSuccess: () => { toast.success('Rule deactivated'); qc.invalidateQueries({ queryKey: ['long-distance-rules'] }); setDeleteTarget(null) } })

  const rows = data?.data.data ?? []
  const total = data?.data.count ?? 0

  return (
    <div className="space-y-5">
      <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Long Distance Rules</h1>
          <p className="text-sm text-slate-500 mt-0.5">52/125 mile review &amp; 25+ mile verification thresholds by county type</p>
        </div>
        <button onClick={() => { setEditing(null); setDrawerOpen(true) }} className="btn-primary"><Plus className="w-4 h-4" />New Rule</button>
      </motion.div>

      <div className="card p-4 flex items-start gap-3 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/50">
        <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
        <p className="text-sm text-amber-700 dark:text-amber-300">These rules are loaded from the database — not hard-coded. STANDARD = 52 mile threshold; DESIGNATED_RURAL = 125 mile threshold.</p>
      </div>

      <div className="card">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-end">
          <button onClick={() => refetch()} className="btn-ghost p-2"><RefreshCw className="w-4 h-4" /></button>
        </div>

        {isLoading ? <TableSkeleton cols={6} /> : isError ? <ErrorState onRetry={() => refetch()} /> : rows.length === 0 ? (
          <EmptyState title="No rules configured" message="Add long-distance rules to enforce mileage thresholds." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-800/50"><tr>
                  <th className="table-th">County Type</th>
                  <th className="table-th">Review Threshold (miles)</th>
                  <th className="table-th">Verification Threshold (miles)</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Created</th>
                  <th className="table-th w-20">Actions</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rows.map((r, i) => (
                    <motion.tr key={r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.04 }} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="table-td"><span className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">{r.county_type}</span></td>
                      <td className="table-td"><span className="font-bold text-brand-700 dark:text-brand-400">{r.review_threshold}</span> miles</td>
                      <td className="table-td"><span className="font-bold text-amber-600 dark:text-amber-400">{r.verification_threshold}</span> miles</td>
                      <td className="table-td"><StatusBadge variant={r.is_active ? 'success' : 'neutral'} label={r.is_active ? 'Active' : 'Inactive'} dot /></td>
                      <td className="table-td text-xs text-slate-500">{formatDate(r.created_at)}</td>
                      <td className="table-td">
                        <div className="flex items-center gap-1">
                          <button onClick={() => { setEditing(r); setDrawerOpen(true) }} className="btn-ghost p-1.5"><Pencil className="w-3.5 h-3.5" /></button>
                          <button onClick={() => setDeleteTarget(r)} className="btn-ghost p-1.5 text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 pb-3"><Pagination page={page} pageSize={pageSize} total={total} onPage={setPage} /></div>
          </>
        )}
      </div>

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editing ? 'Edit Rule' : 'New Long Distance Rule'}
        footer={<div className="flex justify-end gap-3"><button className="btn-secondary" onClick={() => setDrawerOpen(false)}>Cancel</button><button className="btn-primary" form="ld-form" type="submit">{editing ? 'Update' : 'Create'}</button></div>}
      >
        <form id="ld-form" onSubmit={e => {
          e.preventDefault()
          const fd = new FormData(e.target as HTMLFormElement)
          const d = { county_type: fd.get('county_type') as string, review_threshold: parseFloat(fd.get('review_threshold') as string), verification_threshold: parseFloat(fd.get('verification_threshold') as string) }
          editing ? updateMutation.mutate({ id: editing.id, data: d }) : createMutation.mutate(d)
        }} className="space-y-4">
          <div><label className="label">County Type *</label>
            <select name="county_type" required className="input" defaultValue={editing?.county_type ?? 'STANDARD'}>
              <option value="STANDARD">STANDARD</option>
              <option value="DESIGNATED_RURAL">DESIGNATED_RURAL</option>
            </select>
          </div>
          <div><label className="label">Review Threshold (miles) *</label><input required type="number" step="0.1" name="review_threshold" className="input" defaultValue={editing?.review_threshold ?? 52} /></div>
          <div><label className="label">Verification Threshold (miles) *</label><input required type="number" step="0.1" name="verification_threshold" className="input" defaultValue={editing?.verification_threshold ?? 25} /></div>
        </form>
      </Drawer>

      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Deactivate Rule" message="Deactivate this rule?" confirmLabel="Deactivate" loading={deleteMutation.isPending} />
    </div>
  )
}
