import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, Pencil, Trash2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { serviceLinesApi } from '@/api/services'
import type { ClaimServiceLine } from '@/types'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { SearchBar } from '@/components/ui/SearchFilter'
import { Pagination } from '@/components/ui/Pagination'
import { TableSkeleton } from '@/components/ui/Skeleton'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { Drawer } from '@/components/ui/Drawer'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { formatDate, formatCurrency } from '@/utils/format'
import { usePagination, useSearch } from '@/hooks/usePagination'

export function ServiceLinesPage() {
  const qc = useQueryClient()
  const { page, pageSize, setPage, reset } = usePagination()
  const { search, debouncedSearch, setSearch } = useSearch()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<ClaimServiceLine | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ClaimServiceLine | null>(null)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['service-lines', page, pageSize, debouncedSearch],
    queryFn: () => serviceLinesApi.list({ page, page_size: pageSize, search: debouncedSearch }),
  })

  const createMutation = useMutation({ mutationFn: serviceLinesApi.create, onSuccess: () => { toast.success('Service line created'); qc.invalidateQueries({ queryKey: ['service-lines'] }); setDrawerOpen(false) } })
  const updateMutation = useMutation({ mutationFn: ({ id, data }: { id: number; data: Partial<ClaimServiceLine> }) => serviceLinesApi.update(id, data), onSuccess: () => { toast.success('Updated'); qc.invalidateQueries({ queryKey: ['service-lines'] }); setDrawerOpen(false) } })
  const deleteMutation = useMutation({ mutationFn: (id: number) => serviceLinesApi.delete(id), onSuccess: () => { toast.success('Removed'); qc.invalidateQueries({ queryKey: ['service-lines'] }); setDeleteTarget(null) } })

  const rows = data?.data.data ?? []
  const total = data?.data.count ?? 0

  return (
    <div className="space-y-5">
      <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Claim Service Lines</h1>
          <p className="text-sm text-slate-500 mt-0.5">Billable lines per claim — procedure codes, units, mileage, charges</p>
        </div>
        <button onClick={() => { setEditing(null); setDrawerOpen(true) }} className="btn-primary"><Plus className="w-4 h-4" />New Line</button>
      </motion.div>

      <div className="card">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap gap-3 items-center justify-between">
          <SearchBar value={search} onChange={v => { setSearch(v); reset() }} placeholder="Search procedure code…" className="w-64" />
          <button onClick={() => refetch()} className="btn-ghost p-2"><RefreshCw className="w-4 h-4" /></button>
        </div>

        {isLoading ? <TableSkeleton /> : isError ? <ErrorState onRetry={() => refetch()} /> : rows.length === 0 ? (
          <EmptyState title="No service lines" message="Add service lines to detail the billable procedures on each claim." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-800/50"><tr>
                  <th className="table-th">Claim</th>
                  <th className="table-th">Procedure</th>
                  <th className="table-th">Modifier</th>
                  <th className="table-th">Units</th>
                  <th className="table-th">Mileage</th>
                  <th className="table-th">Unit Charge</th>
                  <th className="table-th">Total</th>
                  <th className="table-th">Service Date</th>
                  <th className="table-th w-20">Actions</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rows.map((l, i) => (
                    <motion.tr key={l.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="table-td font-mono text-xs">#{l.claim}</td>
                      <td className="table-td font-mono text-xs font-semibold">{l.procedure_code ?? '—'}</td>
                      <td className="table-td font-mono text-xs">{l.modifier ?? '—'}</td>
                      <td className="table-td text-xs">{l.units}</td>
                      <td className="table-td text-xs">{l.mileage ?? '—'}</td>
                      <td className="table-td text-xs">{formatCurrency(l.unit_charge)}</td>
                      <td className="table-td font-medium">{formatCurrency(l.total_charge)}</td>
                      <td className="table-td text-xs text-slate-500">{formatDate(l.service_date)}</td>
                      <td className="table-td">
                        <div className="flex gap-1">
                          <button onClick={() => { setEditing(l); setDrawerOpen(true) }} className="btn-ghost p-1.5"><Pencil className="w-3.5 h-3.5" /></button>
                          <button onClick={() => setDeleteTarget(l)} className="btn-ghost p-1.5 text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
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

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editing ? 'Edit Service Line' : 'New Service Line'}
        footer={<div className="flex justify-end gap-3"><button className="btn-secondary" onClick={() => setDrawerOpen(false)}>Cancel</button><button className="btn-primary" form="sl-form" type="submit">{editing ? 'Update' : 'Create'}</button></div>}
      >
        <form id="sl-form" onSubmit={e => {
          e.preventDefault()
          const fd = new FormData(e.target as HTMLFormElement)
          const d: Partial<ClaimServiceLine> = {
            claim: parseInt(fd.get('claim') as string),
            procedure_code: fd.get('procedure_code') as string || undefined,
            modifier: fd.get('modifier') as string || undefined,
            units: fd.get('units') as string,
            mileage: fd.get('mileage') as string || undefined,
            unit_charge: fd.get('unit_charge') as string,
            service_date: fd.get('service_date') as string || undefined,
            diagnosis_pointer: fd.get('diagnosis_pointer') as string || undefined,
          }
          editing ? updateMutation.mutate({ id: editing.id, data: d }) : createMutation.mutate(d)
        }} className="space-y-4">
          <div><label className="label">Claim ID *</label><input required type="number" name="claim" className="input" defaultValue={editing?.claim} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Procedure Code</label><input name="procedure_code" className="input font-mono" defaultValue={editing?.procedure_code ?? ''} /></div>
            <div><label className="label">Modifier</label><input name="modifier" className="input font-mono" defaultValue={editing?.modifier ?? ''} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Units *</label><input required type="number" step="0.01" name="units" className="input" defaultValue={editing?.units ?? 1} /></div>
            <div><label className="label">Mileage</label><input type="number" step="0.01" name="mileage" className="input" defaultValue={editing?.mileage ?? ''} /></div>
          </div>
          <div><label className="label">Unit Charge ($) *</label><input required type="number" step="0.01" name="unit_charge" className="input" defaultValue={editing?.unit_charge ?? ''} /></div>
          <div><label className="label">Service Date</label><input type="date" name="service_date" className="input" defaultValue={editing?.service_date ?? ''} /></div>
          <div><label className="label">Diagnosis Pointer</label><input name="diagnosis_pointer" className="input font-mono" defaultValue={editing?.diagnosis_pointer ?? ''} /></div>
        </form>
      </Drawer>

      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Remove Service Line" message="Remove this service line?" confirmLabel="Remove" loading={deleteMutation.isPending} />
    </div>
  )
}
