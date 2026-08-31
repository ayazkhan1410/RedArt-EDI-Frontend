import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, Pencil, Trash2, RefreshCw, MapPin } from 'lucide-react'
import { toast } from 'sonner'
import { patientsApi } from '@/api/services'
import type { Patient } from '@/types'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { SearchBar, FilterBar, SelectFilter } from '@/components/ui/SearchFilter'
import { Pagination } from '@/components/ui/Pagination'
import { TableSkeleton } from '@/components/ui/Skeleton'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { Drawer } from '@/components/ui/Drawer'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { formatDate } from '@/utils/format'
import { usePagination, useSearch } from '@/hooks/usePagination'

export function PatientsPage() {
  const qc = useQueryClient()
  const { page, pageSize, setPage, reset } = usePagination()
  const { search, debouncedSearch, setSearch } = useSearch()
  const [county, setCounty] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<Patient | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Patient | null>(null)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['patients', page, pageSize, debouncedSearch, county],
    queryFn: () => patientsApi.list({ page, page_size: pageSize, search: debouncedSearch, county }),
  })

  const createMutation = useMutation({ mutationFn: patientsApi.create, onSuccess: () => { toast.success('Patient created'); qc.invalidateQueries({ queryKey: ['patients'] }); setDrawerOpen(false) } })
  const updateMutation = useMutation({ mutationFn: ({ id, data }: { id: number; data: Partial<Patient> }) => patientsApi.update(id, data), onSuccess: () => { toast.success('Patient updated'); qc.invalidateQueries({ queryKey: ['patients'] }); setDrawerOpen(false) } })
  const deleteMutation = useMutation({ mutationFn: (id: number) => patientsApi.delete(id), onSuccess: () => { toast.success('Patient deactivated'); qc.invalidateQueries({ queryKey: ['patients'] }); setDeleteTarget(null) } })

  const rows = data?.data.data ?? []
  const total = data?.data.count ?? 0

  return (
    <div className="space-y-5">
      <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Patients</h1>
          <p className="text-sm text-slate-500 mt-0.5">Medicaid members — county determines long-distance rules</p>
        </div>
        <button onClick={() => { setEditing(null); setDrawerOpen(true) }} className="btn-primary"><Plus className="w-4 h-4" />New Patient</button>
      </motion.div>

      <div className="card">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex flex-wrap gap-3 flex-1">
            <SearchBar value={search} onChange={v => { setSearch(v); reset() }} placeholder="Search name, Medicaid ID…" className="w-64" />
            <FilterBar>
              <input className="input w-36" value={county} onChange={e => { setCounty(e.target.value); reset() }} placeholder="Filter by county" />
            </FilterBar>
          </div>
          <button onClick={() => refetch()} className="btn-ghost p-2"><RefreshCw className="w-4 h-4" /></button>
        </div>

        {isLoading ? <TableSkeleton /> : isError ? <ErrorState onRetry={() => refetch()} /> : rows.length === 0 ? (
          <EmptyState title="No patients" message="Add patients to start managing NEMT trips and claims." action={<button onClick={() => { setEditing(null); setDrawerOpen(true) }} className="btn-primary"><Plus className="w-4 h-4" />Add Patient</button>} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-800/50"><tr>
                  <th className="table-th">Name</th>
                  <th className="table-th">Medicaid ID</th>
                  <th className="table-th">DOB</th>
                  <th className="table-th">County</th>
                  <th className="table-th">Location</th>
                  <th className="table-th">Status</th>
                  <th className="table-th w-20">Actions</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rows.map((p, i) => (
                    <motion.tr key={p.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="table-td font-medium">{p.first_name} {p.last_name}</td>
                      <td className="table-td font-mono text-xs">{p.medicaid_member_id ?? '—'}</td>
                      <td className="table-td text-xs">{formatDate(p.date_of_birth)}</td>
                      <td className="table-td">
                        {p.county ? (
                          <span className="flex items-center gap-1"><MapPin className="w-3 h-3 text-slate-400" />{p.county}</span>
                        ) : '—'}
                      </td>
                      <td className="table-td text-xs text-slate-500">{[p.city, p.state].filter(Boolean).join(', ') || '—'}</td>
                      <td className="table-td"><StatusBadge variant={p.is_active ? 'success' : 'neutral'} label={p.is_active ? 'Active' : 'Inactive'} dot /></td>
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

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editing ? 'Edit Patient' : 'New Patient'}
        footer={<div className="flex justify-end gap-3"><button className="btn-secondary" onClick={() => setDrawerOpen(false)}>Cancel</button><button className="btn-primary" form="patient-form" type="submit">{editing ? 'Update' : 'Create'}</button></div>}
      >
        <PatientForm initial={editing} onSubmit={d => editing ? updateMutation.mutate({ id: editing.id, data: d }) : createMutation.mutate(d)} />
      </Drawer>

      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Deactivate Patient" message={`Deactivate "${deleteTarget?.first_name} ${deleteTarget?.last_name}"?`} confirmLabel="Deactivate" loading={deleteMutation.isPending} />
    </div>
  )
}

function PatientForm({ initial, onSubmit }: { initial: Patient | null; onSubmit: (d: Partial<Patient>) => void }) {
  const [form, setForm] = useState({
    first_name: initial?.first_name ?? '', last_name: initial?.last_name ?? '',
    medicaid_member_id: initial?.medicaid_member_id ?? '', date_of_birth: initial?.date_of_birth ?? '',
    county: initial?.county ?? '', gender: initial?.gender ?? '',
    address: initial?.address ?? '', city: initial?.city ?? '', state: initial?.state ?? '', zip_code: initial?.zip_code ?? '',
    phone: initial?.phone ?? '',
  })
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  return (
    <form id="patient-form" onSubmit={e => { e.preventDefault(); onSubmit(form) }} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label">First Name *</label><input required className="input" value={form.first_name} onChange={e => set('first_name', e.target.value)} /></div>
        <div><label className="label">Last Name *</label><input required className="input" value={form.last_name} onChange={e => set('last_name', e.target.value)} /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label">Medicaid Member ID</label><input className="input font-mono" value={form.medicaid_member_id} onChange={e => set('medicaid_member_id', e.target.value)} /></div>
        <div><label className="label">Date of Birth</label><input type="date" className="input" value={form.date_of_birth} onChange={e => set('date_of_birth', e.target.value)} /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label">County</label><input className="input" value={form.county} onChange={e => set('county', e.target.value)} placeholder="e.g. Denver" /></div>
        <div>
          <label className="label">Gender</label>
          <select className="input" value={form.gender} onChange={e => set('gender', e.target.value)}>
            <option value="">Select</option>
            <option value="M">Male</option><option value="F">Female</option><option value="U">Unknown</option>
          </select>
        </div>
      </div>
      <div><label className="label">Address</label><input className="input" value={form.address} onChange={e => set('address', e.target.value)} /></div>
      <div className="grid grid-cols-3 gap-3">
        <div><label className="label">City</label><input className="input" value={form.city} onChange={e => set('city', e.target.value)} /></div>
        <div><label className="label">State</label><input className="input" value={form.state} maxLength={2} onChange={e => set('state', e.target.value)} /></div>
        <div><label className="label">ZIP</label><input className="input font-mono" value={form.zip_code} onChange={e => set('zip_code', e.target.value)} /></div>
      </div>
      <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={e => set('phone', e.target.value)} /></div>
    </form>
  )
}
