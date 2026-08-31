import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, Pencil, Trash2, RefreshCw, Route, AlertCircle, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import { nemtTripsApi } from '@/api/services'
import type { NemtTrip } from '@/types'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { SearchBar } from '@/components/ui/SearchFilter'
import { Pagination } from '@/components/ui/Pagination'
import { TableSkeleton } from '@/components/ui/Skeleton'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { Drawer } from '@/components/ui/Drawer'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { formatDate, formatCurrency } from '@/utils/format'
import { usePagination, useSearch } from '@/hooks/usePagination'

export function NemtTripsPage() {
  const qc = useQueryClient()
  const { page, pageSize, setPage, reset } = usePagination()
  const { search, debouncedSearch, setSearch } = useSearch()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<NemtTrip | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<NemtTrip | null>(null)
  const [ldCheckId, setLdCheckId] = useState<number | null>(null)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['nemt-trips', page, pageSize, debouncedSearch],
    queryFn: () => nemtTripsApi.list({ page, page_size: pageSize, search: debouncedSearch }),
  })

  const { data: ldData } = useQuery({
    queryKey: ['ld-check', ldCheckId],
    queryFn: () => nemtTripsApi.longDistanceCheck(ldCheckId!),
    enabled: ldCheckId !== null,
  })

  const createMutation = useMutation({ mutationFn: nemtTripsApi.create, onSuccess: () => { toast.success('Trip created'); qc.invalidateQueries({ queryKey: ['nemt-trips'] }); setDrawerOpen(false) } })
  const updateMutation = useMutation({ mutationFn: ({ id, data }: { id: number; data: Partial<NemtTrip> }) => nemtTripsApi.update(id, data), onSuccess: () => { toast.success('Trip updated'); qc.invalidateQueries({ queryKey: ['nemt-trips'] }); setDrawerOpen(false) } })
  const deleteMutation = useMutation({ mutationFn: (id: number) => nemtTripsApi.delete(id), onSuccess: () => { toast.success('Trip deactivated'); qc.invalidateQueries({ queryKey: ['nemt-trips'] }); setDeleteTarget(null) } })

  const rows = data?.data.data ?? []
  const total = data?.data.count ?? 0

  return (
    <div className="space-y-5">
      <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="page-title">NEMT Trips</h1>
          <p className="text-sm text-slate-500 mt-0.5">Non-Emergency Medical Transport rides &amp; long-distance checks</p>
        </div>
        <button onClick={() => { setEditing(null); setDrawerOpen(true) }} className="btn-primary"><Plus className="w-4 h-4" />New Trip</button>
      </motion.div>

      {ldCheckId && ldData && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card p-4 border-l-4 border-brand-500">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <Route className="w-4 h-4 text-brand-600" />
              <span className="font-semibold text-sm">Long Distance Check — Trip #{ldCheckId}</span>
            </div>
            <button onClick={() => setLdCheckId(null)} className="btn-ghost text-xs px-2 py-1">Dismiss</button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-3">
            {[
              { label: 'One-Way Miles', value: ldData.data.data?.one_way_miles },
              { label: 'Mileage Units', value: ldData.data.data?.mileage_units },
              { label: 'County Type',   value: ldData.data.data?.county_type },
              { label: 'Review Threshold', value: ldData.data.data?.review_threshold },
            ].map(({ label, value }) => (
              <div key={label}>
                <p className="text-xs text-slate-500">{label}</p>
                <p className="font-semibold text-sm">{value ?? '—'}</p>
              </div>
            ))}
          </div>
          <div className="flex gap-3 mt-3">
            <StatusBadge variant={ldData.data.data?.needs_verification ? 'warning' : 'success'} label={ldData.data.data?.needs_verification ? 'Verification Required' : 'No Verification Needed'} dot />
            <StatusBadge variant={ldData.data.data?.attachment_required ? 'warning' : 'neutral'} label={ldData.data.data?.attachment_required ? 'Attachment Required' : 'No Attachment'} dot />
          </div>
        </motion.div>
      )}

      <div className="card">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap gap-3 items-center justify-between">
          <SearchBar value={search} onChange={v => { setSearch(v); reset() }} placeholder="Search patient, pickup, dropoff…" className="w-72" />
          <button onClick={() => refetch()} className="btn-ghost p-2"><RefreshCw className="w-4 h-4" /></button>
        </div>

        {isLoading ? <TableSkeleton /> : isError ? <ErrorState onRetry={() => refetch()} /> : rows.length === 0 ? (
          <EmptyState title="No trips" message="Add NEMT trips to begin the EDI billing workflow." action={<button onClick={() => { setEditing(null); setDrawerOpen(true) }} className="btn-primary"><Plus className="w-4 h-4" />Add Trip</button>} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-800/50"><tr>
                  <th className="table-th">Patient</th>
                  <th className="table-th">Provider</th>
                  <th className="table-th">Service Date</th>
                  <th className="table-th">Route</th>
                  <th className="table-th">Miles</th>
                  <th className="table-th">Charge</th>
                  <th className="table-th">Status</th>
                  <th className="table-th w-24">Actions</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rows.map((t, i) => (
                    <motion.tr key={t.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="table-td font-medium text-sm">{t.patient_name ?? `Patient #${t.patient}`}</td>
                      <td className="table-td text-slate-500 text-xs">{t.provider_name ?? `Provider #${t.provider}`}</td>
                      <td className="table-td text-xs">{formatDate(t.service_date)}</td>
                      <td className="table-td text-xs text-slate-500 max-w-[180px] truncate">{t.pickup} → {t.dropoff}</td>
                      <td className="table-td font-mono text-xs">{t.one_way_miles}</td>
                      <td className="table-td font-medium">{formatCurrency(t.charge)}</td>
                      <td className="table-td"><StatusBadge variant={t.is_active ? 'success' : 'neutral'} label={t.is_active ? 'Active' : 'Inactive'} dot /></td>
                      <td className="table-td">
                        <div className="flex items-center gap-1">
                          <button onClick={() => setLdCheckId(t.id)} className="btn-ghost p-1.5" title="Long distance check"><Route className="w-3.5 h-3.5 text-brand-500" /></button>
                          <button onClick={() => { setEditing(t); setDrawerOpen(true) }} className="btn-ghost p-1.5"><Pencil className="w-3.5 h-3.5" /></button>
                          <button onClick={() => setDeleteTarget(t)} className="btn-ghost p-1.5 text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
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

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editing ? 'Edit Trip' : 'New Trip'}
        footer={<div className="flex justify-end gap-3"><button className="btn-secondary" onClick={() => setDrawerOpen(false)}>Cancel</button><button className="btn-primary" form="trip-form" type="submit">{editing ? 'Update' : 'Create'}</button></div>}
      >
        <TripForm initial={editing} onSubmit={d => editing ? updateMutation.mutate({ id: editing.id, data: d }) : createMutation.mutate(d)} />
      </Drawer>

      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Deactivate Trip" message="Deactivate this trip?" confirmLabel="Deactivate" loading={deleteMutation.isPending} />
    </div>
  )
}

function TripForm({ initial, onSubmit }: { initial: NemtTrip | null; onSubmit: (d: Partial<NemtTrip>) => void }) {
  const [form, setForm] = useState({
    patient: initial?.patient ?? ('' as unknown as number),
    provider: initial?.provider ?? ('' as unknown as number),
    service_date: initial?.service_date ?? '',
    pickup: initial?.pickup ?? '',
    dropoff: initial?.dropoff ?? '',
    one_way_miles: initial?.one_way_miles ?? '',
    mileage_units: initial?.mileage_units ?? '',
    charge: initial?.charge ?? '',
  })
  const set = (k: string, v: string | number) => setForm(f => ({ ...f, [k]: v }))

  return (
    <form id="trip-form" onSubmit={e => { e.preventDefault(); onSubmit(form) }} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label">Patient ID *</label><input required type="number" className="input" value={form.patient as number} onChange={e => set('patient', parseInt(e.target.value))} /></div>
        <div><label className="label">Provider ID *</label><input required type="number" className="input" value={form.provider as number} onChange={e => set('provider', parseInt(e.target.value))} /></div>
      </div>
      <div><label className="label">Service Date *</label><input required type="date" className="input" value={form.service_date} onChange={e => set('service_date', e.target.value)} /></div>
      <div><label className="label">Pickup *</label><input required className="input" value={form.pickup} onChange={e => set('pickup', e.target.value)} /></div>
      <div><label className="label">Dropoff *</label><input required className="input" value={form.dropoff} onChange={e => set('dropoff', e.target.value)} /></div>
      <div className="grid grid-cols-3 gap-3">
        <div><label className="label">One-way Miles</label><input type="number" step="0.01" className="input" value={form.one_way_miles} onChange={e => set('one_way_miles', e.target.value)} /></div>
        <div><label className="label">Mileage Units</label><input type="number" step="0.01" className="input" value={form.mileage_units} onChange={e => set('mileage_units', e.target.value)} /></div>
        <div><label className="label">Charge ($)</label><input type="number" step="0.01" className="input" value={form.charge} onChange={e => set('charge', e.target.value)} /></div>
      </div>
    </form>
  )
}
