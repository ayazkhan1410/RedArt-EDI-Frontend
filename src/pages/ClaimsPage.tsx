import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, Pencil, Trash2, RefreshCw, FileCheck } from 'lucide-react'
import { toast } from 'sonner'
import { claimsApi } from '@/api/services'
import type { Claim } from '@/types'
import { StatusBadge, claimStatusBadge } from '@/components/ui/StatusBadge'
import { SearchBar, SelectFilter, FilterBar } from '@/components/ui/SearchFilter'
import { Pagination } from '@/components/ui/Pagination'
import { TableSkeleton } from '@/components/ui/Skeleton'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { Drawer } from '@/components/ui/Drawer'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EDILifecycleTimeline } from '@/components/edi/LifecycleTimeline'
import { formatDate, formatCurrency } from '@/utils/format'
import { usePagination, useSearch } from '@/hooks/usePagination'

const CLAIM_STATUS_OPTIONS = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'DOCUMENTS_REQUIRED', label: 'Docs Required' },
  { value: 'DOCUMENTS_COMPLETE', label: 'Docs Complete' },
  { value: 'READY_FOR_837P', label: 'Ready for 837P' },
  { value: 'EDI_SENT', label: 'EDI Sent' },
  { value: 'EDI_ACCEPTED', label: 'EDI Accepted' },
  { value: 'ATTACHMENT_REQUIRED', label: 'Attachment Req.' },
  { value: 'UNDER_REVIEW', label: 'Under Review' },
  { value: 'PAID', label: 'Paid' },
  { value: 'DENIED', label: 'Denied' },
]

export function ClaimsPage() {
  const qc = useQueryClient()
  const { page, pageSize, setPage, reset } = usePagination()
  const { search, debouncedSearch, setSearch } = useSearch()
  const [statusFilter, setStatusFilter] = useState('')
  const [attachmentRequired, setAttachmentRequired] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<Claim | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Claim | null>(null)
  const [selectedClaim, setSelectedClaim] = useState<Claim | null>(null)
  const [fromTripDrawer, setFromTripDrawer] = useState(false)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['claims', page, pageSize, debouncedSearch, statusFilter, attachmentRequired],
    queryFn: () => claimsApi.list({
      page, page_size: pageSize, search: debouncedSearch,
      status: statusFilter,
      ...(attachmentRequired ? { attachment_required: attachmentRequired === 'true' } : {}),
    }),
  })

  const createMutation = useMutation({ mutationFn: claimsApi.create, onSuccess: () => { toast.success('Claim created'); qc.invalidateQueries({ queryKey: ['claims'] }); setDrawerOpen(false) } })
  const updateMutation = useMutation({ mutationFn: ({ id, data }: { id: number; data: Partial<Claim> }) => claimsApi.update(id, data), onSuccess: () => { toast.success('Claim updated'); qc.invalidateQueries({ queryKey: ['claims'] }); setDrawerOpen(false) } })
  const deleteMutation = useMutation({ mutationFn: (id: number) => claimsApi.delete(id), onSuccess: () => { toast.success('Claim deactivated'); qc.invalidateQueries({ queryKey: ['claims'] }); setDeleteTarget(null) } })
  const fromTripMutation = useMutation({ mutationFn: claimsApi.fromTrip, onSuccess: () => { toast.success('Claim created from trip'); qc.invalidateQueries({ queryKey: ['claims'] }); setFromTripDrawer(false) } })

  const rows = data?.data.data ?? []
  const total = data?.data.count ?? 0

  return (
    <div className="space-y-5">
      <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Claims</h1>
          <p className="text-sm text-slate-500 mt-0.5">X12 837P claim management — full EDI lifecycle</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setFromTripDrawer(true)} className="btn-secondary"><FileCheck className="w-4 h-4" />From Trip</button>
          <button onClick={() => { setEditing(null); setDrawerOpen(true) }} className="btn-primary"><Plus className="w-4 h-4" />New Claim</button>
        </div>
      </motion.div>

      {/* Selected claim lifecycle */}
      {selectedClaim && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Claim #{selectedClaim.claim_number ?? selectedClaim.id} — {selectedClaim.trip_label ?? `Trip ${selectedClaim.trip}`}
            </span>
            <button onClick={() => setSelectedClaim(null)} className="btn-ghost text-xs px-2 py-1">Dismiss</button>
          </div>
          <EDILifecycleTimeline claimStatus={selectedClaim.status} />
        </motion.div>
      )}

      <div className="card">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex flex-wrap gap-3 flex-1">
            <SearchBar value={search} onChange={v => { setSearch(v); reset() }} placeholder="Search claim #, patient…" className="w-64" />
            <FilterBar>
              <SelectFilter value={statusFilter} onChange={v => { setStatusFilter(v); reset() }} options={CLAIM_STATUS_OPTIONS} placeholder="All Statuses" className="w-48" />
              <SelectFilter value={attachmentRequired} onChange={v => { setAttachmentRequired(v); reset() }} options={[{ value: 'true', label: 'Attachment Required' }, { value: 'false', label: 'No Attachment' }]} placeholder="All Claims" className="w-44" />
            </FilterBar>
          </div>
          <button onClick={() => refetch()} className="btn-ghost p-2"><RefreshCw className="w-4 h-4" /></button>
        </div>

        {isLoading ? <TableSkeleton cols={7} /> : isError ? <ErrorState onRetry={() => refetch()} /> : rows.length === 0 ? (
          <EmptyState title="No claims" message="Create claims from trips to begin the 837P workflow." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-800/50"><tr>
                  <th className="table-th">Claim #</th>
                  <th className="table-th">Trip</th>
                  <th className="table-th">Diagnosis</th>
                  <th className="table-th">Charge</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Attachment</th>
                  <th className="table-th">Created</th>
                  <th className="table-th w-20">Actions</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rows.map((c, i) => {
                    const sb = claimStatusBadge(c.status)
                    return (
                      <motion.tr key={c.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                        onClick={() => setSelectedClaim(c)}
                      >
                        <td className="table-td font-mono text-xs">{c.claim_number ?? `#${c.id}`}</td>
                        <td className="table-td text-xs text-slate-500">{c.trip_label ?? `Trip ${c.trip}`}</td>
                        <td className="table-td font-mono text-xs">{c.diagnosis_code ?? '—'}</td>
                        <td className="table-td font-medium">{formatCurrency(c.total_charge)}</td>
                        <td className="table-td" onClick={e => e.stopPropagation()}><StatusBadge variant={sb.variant} label={sb.label} dot /></td>
                        <td className="table-td">
                          {c.attachment_required
                            ? <StatusBadge variant="warning" label="Required" dot />
                            : <StatusBadge variant="neutral" label="None" />}
                        </td>
                        <td className="table-td text-xs text-slate-500">{formatDate(c.created_at)}</td>
                        <td className="table-td" onClick={e => e.stopPropagation()}>
                          <div className="flex items-center gap-1">
                            <button onClick={() => { setEditing(c); setDrawerOpen(true) }} className="btn-ghost p-1.5"><Pencil className="w-3.5 h-3.5" /></button>
                            <button onClick={() => setDeleteTarget(c)} className="btn-ghost p-1.5 text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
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

      {/* Create claim drawer */}
      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editing ? 'Edit Claim' : 'New Claim'}
        footer={<div className="flex justify-end gap-3"><button className="btn-secondary" onClick={() => setDrawerOpen(false)}>Cancel</button><button className="btn-primary" form="claim-form" type="submit">{editing ? 'Update' : 'Create'}</button></div>}
      >
        <ClaimForm initial={editing} onSubmit={d => editing ? updateMutation.mutate({ id: editing.id, data: d }) : createMutation.mutate(d)} />
      </Drawer>

      {/* Create from trip drawer */}
      <Drawer open={fromTripDrawer} onClose={() => setFromTripDrawer(false)} title="Create Claim from Trip"
        footer={<div className="flex justify-end gap-3"><button className="btn-secondary" onClick={() => setFromTripDrawer(false)}>Cancel</button><button className="btn-primary" form="from-trip-form" type="submit">Create</button></div>}
      >
        <form id="from-trip-form" onSubmit={e => {
          e.preventDefault()
          const fd = new FormData(e.target as HTMLFormElement)
          fromTripMutation.mutate({
            trip_id: parseInt(fd.get('trip_id') as string),
            claim_number: fd.get('claim_number') as string || undefined,
            diagnosis_code: fd.get('diagnosis_code') as string || undefined,
            place_of_service: fd.get('place_of_service') as string || undefined,
            procedure_code: fd.get('procedure_code') as string || undefined,
            create_service_line: fd.get('create_service_line') === 'on',
          })
        }} className="space-y-4">
          <div className="card p-3 bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800/50 text-sm text-blue-700 dark:text-blue-300">
            Creates a claim linked to a trip. Patient and provider are resolved through the trip — no need to specify separately.
          </div>
          <div><label className="label">Trip ID *</label><input required type="number" name="trip_id" className="input" /></div>
          <div><label className="label">Claim Number</label><input name="claim_number" className="input" placeholder="Optional" /></div>
          <div><label className="label">Diagnosis Code</label><input name="diagnosis_code" className="input font-mono" placeholder="e.g. R68.89" /></div>
          <div><label className="label">Place of Service</label><input name="place_of_service" className="input font-mono" placeholder="e.g. 41" /></div>
          <div><label className="label">Procedure Code</label><input name="procedure_code" className="input font-mono" placeholder="e.g. A0100" /></div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" name="create_service_line" className="rounded" defaultChecked />
            <span className="text-sm text-slate-700 dark:text-slate-300">Auto-create service line</span>
          </label>
        </form>
      </Drawer>

      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Deactivate Claim" message={`Deactivate claim "${deleteTarget?.claim_number}"?`} confirmLabel="Deactivate" loading={deleteMutation.isPending} />
    </div>
  )
}

function ClaimForm({ initial, onSubmit }: { initial: Claim | null; onSubmit: (d: Partial<Claim>) => void }) {
  const [form, setForm] = useState({
    claim_number: initial?.claim_number ?? '', external_id: initial?.external_id ?? '',
    trip: initial?.trip ?? ('' as unknown as number), diagnosis_code: initial?.diagnosis_code ?? '',
    place_of_service: initial?.place_of_service ?? '', total_charge: initial?.total_charge ?? '',
    status: initial?.status ?? 'DRAFT',
  })
  const set = (k: string, v: string | number) => setForm(f => ({ ...f, [k]: v }))

  return (
    <form id="claim-form" onSubmit={e => { e.preventDefault(); onSubmit(form) }} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label">Claim Number</label><input className="input" value={form.claim_number} onChange={e => set('claim_number', e.target.value)} /></div>
        <div><label className="label">External ID</label><input className="input" value={form.external_id} onChange={e => set('external_id', e.target.value)} /></div>
      </div>
      <div><label className="label">Trip ID *</label><input required type="number" className="input" value={form.trip as number} onChange={e => set('trip', parseInt(e.target.value))} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label">Diagnosis Code</label><input className="input font-mono" value={form.diagnosis_code} onChange={e => set('diagnosis_code', e.target.value)} /></div>
        <div><label className="label">Place of Service</label><input className="input font-mono" value={form.place_of_service} onChange={e => set('place_of_service', e.target.value)} /></div>
      </div>
      <div><label className="label">Total Charge ($)</label><input type="number" step="0.01" className="input" value={form.total_charge} onChange={e => set('total_charge', e.target.value)} /></div>
      <div>
        <label className="label">Status</label>
        <select className="input" value={form.status} onChange={e => set('status', e.target.value)}>
          {CLAIM_STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>
    </form>
  )
}
