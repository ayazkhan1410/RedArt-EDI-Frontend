import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, Trash2, RefreshCw, Hash, Zap } from 'lucide-react'
import { toast } from 'sonner'
import { controlNumbersApi } from '@/api/services'
import type { EDIControlNumber } from '@/types'
import { StatusBadge, envBadge } from '@/components/ui/StatusBadge'
import { SelectFilter, FilterBar } from '@/components/ui/SearchFilter'
import { Pagination } from '@/components/ui/Pagination'
import { TableSkeleton } from '@/components/ui/Skeleton'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { Drawer } from '@/components/ui/Drawer'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { formatDate } from '@/utils/format'
import { usePagination } from '@/hooks/usePagination'

export function ControlNumbersPage() {
  const qc = useQueryClient()
  const { page, pageSize, setPage, reset } = usePagination()
  const [envFilter, setEnvFilter] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [allocateDrawer, setAllocateDrawer] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<EDIControlNumber | null>(null)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['control-numbers', page, pageSize, envFilter],
    queryFn: () => controlNumbersApi.list({ page, page_size: pageSize, environment: envFilter }),
  })

  const createMutation = useMutation({ mutationFn: controlNumbersApi.create, onSuccess: () => { toast.success('Control number created'); qc.invalidateQueries({ queryKey: ['control-numbers'] }); setDrawerOpen(false) } })
  const allocateMutation = useMutation({ mutationFn: controlNumbersApi.allocate, onSuccess: () => { toast.success('Control numbers allocated'); qc.invalidateQueries({ queryKey: ['control-numbers'] }); setAllocateDrawer(false) } })
  const deleteMutation = useMutation({ mutationFn: (id: number) => controlNumbersApi.delete(id), onSuccess: () => { toast.success('Removed'); qc.invalidateQueries({ queryKey: ['control-numbers'] }); setDeleteTarget(null) } })

  const rows = data?.data.data ?? []
  const total = data?.data.count ?? 0

  return (
    <div className="space-y-5">
      <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="page-title">EDI Control Numbers</h1>
          <p className="text-sm text-slate-500 mt-0.5">ISA13 / GS06 interchange control numbers per batch</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setAllocateDrawer(true)} className="btn-secondary"><Zap className="w-4 h-4 text-amber-500" />Auto-Allocate</button>
          <button onClick={() => setDrawerOpen(true)} className="btn-primary"><Plus className="w-4 h-4" />Manual Create</button>
        </div>
      </motion.div>

      <div className="card">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap gap-3 items-center justify-between">
          <FilterBar>
            <SelectFilter value={envFilter} onChange={v => { setEnvFilter(v); reset() }} options={[{ value: 'TEST', label: 'Test' }, { value: 'PRODUCTION', label: 'Production' }]} placeholder="All Environments" className="w-44" />
          </FilterBar>
          <button onClick={() => refetch()} className="btn-ghost p-2"><RefreshCw className="w-4 h-4" /></button>
        </div>

        {isLoading ? <TableSkeleton cols={6} /> : isError ? <ErrorState onRetry={() => refetch()} /> : rows.length === 0 ? (
          <EmptyState title="No control numbers" message="Allocate control numbers to batches before generating 837P." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-800/50"><tr>
                  <th className="table-th">Batch</th>
                  <th className="table-th">ISA13</th>
                  <th className="table-th">GS06</th>
                  <th className="table-th">Environment</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Created</th>
                  <th className="table-th w-16">Actions</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rows.map((cn, i) => {
                    const eb = envBadge(cn.environment)
                    return (
                      <motion.tr key={cn.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="table-td font-mono text-xs">{cn.batch_number ?? `#${cn.batch}`}</td>
                        <td className="table-td"><span className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded flex items-center gap-1 w-fit"><Hash className="w-3 h-3" />{cn.isa13}</span></td>
                        <td className="table-td font-mono text-xs">{cn.gs06}</td>
                        <td className="table-td"><StatusBadge variant={eb.variant} label={eb.label} /></td>
                        <td className="table-td"><StatusBadge variant={cn.is_active ? 'success' : 'neutral'} label={cn.is_active ? 'Active' : 'Inactive'} dot /></td>
                        <td className="table-td text-xs text-slate-500">{formatDate(cn.created_at)}</td>
                        <td className="table-td">
                          <button onClick={() => setDeleteTarget(cn)} className="btn-ghost p-1.5 text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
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

      {/* Allocate Drawer */}
      <Drawer open={allocateDrawer} onClose={() => setAllocateDrawer(false)} title="Auto-Allocate Control Numbers" size="sm"
        footer={<div className="flex justify-end gap-3"><button className="btn-secondary" onClick={() => setAllocateDrawer(false)}>Cancel</button><button className="btn-primary" form="alloc-form" type="submit" disabled={allocateMutation.isPending}>{allocateMutation.isPending ? 'Allocating…' : 'Allocate'}</button></div>}
      >
        <form id="alloc-form" onSubmit={e => {
          e.preventDefault()
          const fd = new FormData(e.target as HTMLFormElement)
          allocateMutation.mutate({ batch_id: parseInt(fd.get('batch_id') as string), environment: fd.get('environment') as string || undefined, isa13: fd.get('isa13') as string || undefined, gs06: fd.get('gs06') as string || undefined })
        }} className="space-y-4">
          <div><label className="label">Batch ID *</label><input required type="number" name="batch_id" className="input" /></div>
          <div>
            <label className="label">Environment</label>
            <select name="environment" className="input"><option value="">Auto-detect</option><option value="TEST">TEST</option><option value="PRODUCTION">PRODUCTION</option></select>
          </div>
          <div><label className="label">ISA13 (override)</label><input name="isa13" className="input font-mono" maxLength={9} /></div>
          <div><label className="label">GS06 (override)</label><input name="gs06" className="input font-mono" maxLength={9} /></div>
        </form>
      </Drawer>

      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Remove Control Number" message="Remove this control number?" confirmLabel="Remove" loading={deleteMutation.isPending} />
    </div>
  )
}
