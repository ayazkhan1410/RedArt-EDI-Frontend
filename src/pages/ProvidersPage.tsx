import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, Pencil, Trash2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { providersApi } from '@/api/services'
import type { ProviderBillingProfile } from '@/types'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { SearchBar, SelectFilter, FilterBar } from '@/components/ui/SearchFilter'
import { Pagination } from '@/components/ui/Pagination'
import { TableSkeleton } from '@/components/ui/Skeleton'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { Drawer } from '@/components/ui/Drawer'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { formatDate } from '@/utils/format'
import { usePagination, useSearch } from '@/hooks/usePagination'

const US_STATES = ['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY']

export function ProvidersPage() {
  const qc = useQueryClient()
  const { page, pageSize, setPage, reset } = usePagination()
  const { search, debouncedSearch, setSearch } = useSearch()
  const [state, setState] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<ProviderBillingProfile | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ProviderBillingProfile | null>(null)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['providers', page, pageSize, debouncedSearch, state],
    queryFn: () => providersApi.list({ page, page_size: pageSize, search: debouncedSearch, state }),
  })

  const createMutation = useMutation({
    mutationFn: providersApi.create,
    onSuccess: () => { toast.success('Provider created'); qc.invalidateQueries({ queryKey: ['providers'] }); setDrawerOpen(false) },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<ProviderBillingProfile> }) => providersApi.update(id, data),
    onSuccess: () => { toast.success('Provider updated'); qc.invalidateQueries({ queryKey: ['providers'] }); setDrawerOpen(false) },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => providersApi.delete(id),
    onSuccess: () => { toast.success('Provider deactivated'); qc.invalidateQueries({ queryKey: ['providers'] }); setDeleteTarget(null) },
  })

  const rows = data?.data.data ?? []
  const total = data?.data.count ?? 0

  return (
    <div className="space-y-5">
      <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Provider Billing Profiles</h1>
          <p className="text-sm text-slate-500 mt-0.5">NPI / Medicaid billing identity for claim submission</p>
        </div>
        <button onClick={() => { setEditing(null); setDrawerOpen(true) }} className="btn-primary"><Plus className="w-4 h-4" />New Provider</button>
      </motion.div>

      <div className="card">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex flex-wrap gap-3 flex-1">
            <SearchBar value={search} onChange={(v) => { setSearch(v); reset() }} placeholder="Search name, NPI…" className="w-64" />
            <FilterBar>
              <SelectFilter value={state} onChange={(v) => { setState(v); reset() }} options={US_STATES.map(s => ({ value: s, label: s }))} placeholder="All States" className="w-36" />
            </FilterBar>
          </div>
          <button onClick={() => refetch()} className="btn-ghost p-2"><RefreshCw className="w-4 h-4" /></button>
        </div>

        {isLoading ? <TableSkeleton />
          : isError ? <ErrorState onRetry={() => refetch()} />
          : rows.length === 0 ? <EmptyState title="No providers" message="Add a provider billing profile to start submitting claims." action={<button onClick={() => { setEditing(null); setDrawerOpen(true) }} className="btn-primary"><Plus className="w-4 h-4" />Add Provider</button>} />
          : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-800/50"><tr>
                  <th className="table-th">Legal Name</th>
                  <th className="table-th">Billing Name</th>
                  <th className="table-th">NPI</th>
                  <th className="table-th">Medicaid ID</th>
                  <th className="table-th">State</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Created</th>
                  <th className="table-th w-20">Actions</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rows.map((p, i) => (
                    <motion.tr key={p.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="table-td font-medium">{p.legal_name}</td>
                      <td className="table-td text-slate-500">{p.billing_name ?? '—'}</td>
                      <td className="table-td font-mono text-xs">{p.npi ?? '—'}</td>
                      <td className="table-td font-mono text-xs">{p.medicaid_provider_id ?? '—'}</td>
                      <td className="table-td">{p.state ?? '—'}</td>
                      <td className="table-td"><StatusBadge variant={p.is_active ? 'success' : 'neutral'} label={p.is_active ? 'Active' : 'Inactive'} dot /></td>
                      <td className="table-td text-xs text-slate-500">{formatDate(p.created_at)}</td>
                      <td className="table-td">
                        <div className="flex items-center gap-1">
                          <button onClick={() => { setEditing(p); setDrawerOpen(true) }} className="btn-ghost p-1.5"><Pencil className="w-3.5 h-3.5" /></button>
                          <button onClick={() => setDeleteTarget(p)} className="btn-ghost p-1.5 text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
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

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editing ? 'Edit Provider' : 'New Provider'}
        footer={<div className="flex justify-end gap-3"><button className="btn-secondary" onClick={() => setDrawerOpen(false)}>Cancel</button><button className="btn-primary" form="prov-form" type="submit">{editing ? 'Update' : 'Create'}</button></div>}
      >
        <ProviderForm initial={editing} onSubmit={(d) => editing ? updateMutation.mutate({ id: editing.id, data: d }) : createMutation.mutate(d)} />
      </Drawer>

      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Deactivate Provider" message={`Deactivate "${deleteTarget?.legal_name}"?`} confirmLabel="Deactivate" loading={deleteMutation.isPending} />
    </div>
  )
}

function ProviderForm({ initial, onSubmit }: { initial: ProviderBillingProfile | null; onSubmit: (d: Partial<ProviderBillingProfile>) => void }) {
  const [form, setForm] = useState({
    legal_name: initial?.legal_name ?? '',
    billing_name: initial?.billing_name ?? '',
    npi: initial?.npi ?? '',
    location_id: initial?.location_id ?? '',
    medicaid_provider_id: initial?.medicaid_provider_id ?? '',
    city: initial?.city ?? '',
    state: initial?.state ?? '',
  })
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  return (
    <form id="prov-form" onSubmit={e => { e.preventDefault(); onSubmit(form) }} className="space-y-4">
      <div><label className="label">Legal Name *</label><input required className="input" value={form.legal_name} onChange={e => set('legal_name', e.target.value)} /></div>
      <div><label className="label">Billing Name</label><input className="input" value={form.billing_name} onChange={e => set('billing_name', e.target.value)} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label">NPI</label><input className="input font-mono" value={form.npi} onChange={e => set('npi', e.target.value)} maxLength={10} /></div>
        <div><label className="label">Medicaid Provider ID</label><input className="input font-mono" value={form.medicaid_provider_id} onChange={e => set('medicaid_provider_id', e.target.value)} /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label">City</label><input className="input" value={form.city} onChange={e => set('city', e.target.value)} /></div>
        <div>
          <label className="label">State</label>
          <select className="input" value={form.state} onChange={e => set('state', e.target.value)}>
            <option value="">Select state</option>
            {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div><label className="label">Location ID</label><input className="input" value={form.location_id} onChange={e => set('location_id', e.target.value)} /></div>
    </form>
  )
}
