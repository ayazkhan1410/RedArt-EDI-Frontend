import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, Pencil, Trash2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { tradingPartnersApi } from '@/api/services'
import type { TradingPartner } from '@/types'
import { StatusBadge, envBadge } from '@/components/ui/StatusBadge'
import { SearchBar, SelectFilter, FilterBar } from '@/components/ui/SearchFilter'
import { Pagination } from '@/components/ui/Pagination'
import { TableSkeleton } from '@/components/ui/Skeleton'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { Drawer } from '@/components/ui/Drawer'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { formatDate } from '@/utils/format'
import { usePagination, useSearch } from '@/hooks/usePagination'

export function TradingPartnersPage() {
  const qc = useQueryClient()
  const { page, pageSize, setPage, reset } = usePagination()
  const { search, debouncedSearch, setSearch } = useSearch()
  const [env, setEnv] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<TradingPartner | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<TradingPartner | null>(null)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['trading-partners', page, pageSize, debouncedSearch, env],
    queryFn: () => tradingPartnersApi.list({ page, page_size: pageSize, search: debouncedSearch, environment: env }),
  })

  const createMutation = useMutation({
    mutationFn: tradingPartnersApi.create,
    onSuccess: () => { toast.success('Trading partner created'); qc.invalidateQueries({ queryKey: ['trading-partners'] }); setDrawerOpen(false) },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<TradingPartner> }) => tradingPartnersApi.update(id, data),
    onSuccess: () => { toast.success('Trading partner updated'); qc.invalidateQueries({ queryKey: ['trading-partners'] }); setEditing(null); setDrawerOpen(false) },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => tradingPartnersApi.delete(id),
    onSuccess: () => { toast.success('Trading partner deactivated'); qc.invalidateQueries({ queryKey: ['trading-partners'] }); setDeleteTarget(null) },
  })

  const rows = data?.data.data ?? []
  const total = data?.data.count ?? 0

  function openCreate() { setEditing(null); setDrawerOpen(true) }
  function openEdit(tp: TradingPartner) { setEditing(tp); setDrawerOpen(true) }

  return (
    <div className="space-y-5">
      <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Trading Partners</h1>
          <p className="text-sm text-slate-500 mt-0.5">EDI submitter configurations (ISA/GS sender &amp; receiver IDs)</p>
        </div>
        <button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4" />New Partner</button>
      </motion.div>

      <div className="card">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex flex-wrap gap-3 flex-1">
            <SearchBar value={search} onChange={(v) => { setSearch(v); reset() }} placeholder="Search name, sender ID…" className="w-64" />
            <FilterBar>
              <SelectFilter value={env} onChange={(v) => { setEnv(v); reset() }} options={[{ value: 'TEST', label: 'Test' }, { value: 'PRODUCTION', label: 'Production' }]} placeholder="All Environments" className="w-44" />
            </FilterBar>
          </div>
          <button onClick={() => refetch()} className="btn-ghost p-2"><RefreshCw className="w-4 h-4" /></button>
        </div>

        {isLoading ? (
          <TableSkeleton rows={6} cols={5} />
        ) : isError ? (
          <ErrorState onRetry={() => refetch()} />
        ) : rows.length === 0 ? (
          <EmptyState title="No trading partners" message="Create your first trading partner to start submitting EDI." action={<button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4" />Add Partner</button>} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-800/50"><tr>
                  <th className="table-th">Name</th>
                  <th className="table-th">Sender ID</th>
                  <th className="table-th">Receiver ID</th>
                  <th className="table-th">Environment</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Created</th>
                  <th className="table-th w-20">Actions</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rows.map((tp, i) => {
                    const eb = envBadge(tp.environment)
                    return (
                      <motion.tr key={tp.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="table-td font-medium">{tp.name}</td>
                        <td className="table-td font-mono text-xs">{tp.sender_id}</td>
                        <td className="table-td font-mono text-xs">{tp.receiver_id}</td>
                        <td className="table-td"><StatusBadge variant={eb.variant} label={eb.label} /></td>
                        <td className="table-td"><StatusBadge variant={tp.is_active ? 'success' : 'neutral'} label={tp.is_active ? 'Active' : 'Inactive'} dot /></td>
                        <td className="table-td text-xs text-slate-500">{formatDate(tp.created_at)}</td>
                        <td className="table-td">
                          <div className="flex items-center gap-1">
                            <button onClick={() => openEdit(tp)} className="btn-ghost p-1.5"><Pencil className="w-3.5 h-3.5" /></button>
                            <button onClick={() => setDeleteTarget(tp)} className="btn-ghost p-1.5 text-red-500 hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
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

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editing ? 'Edit Trading Partner' : 'New Trading Partner'}
        footer={
          <div className="flex justify-end gap-3">
            <button className="btn-secondary" onClick={() => setDrawerOpen(false)}>Cancel</button>
            <button className="btn-primary" form="tp-form" type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
              {createMutation.isPending || updateMutation.isPending ? 'Saving…' : editing ? 'Update' : 'Create'}
            </button>
          </div>
        }
      >
        <TradingPartnerForm
          initial={editing}
          onSubmit={(d) => editing ? updateMutation.mutate({ id: editing.id, data: d }) : createMutation.mutate(d)}
        />
      </Drawer>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Deactivate Trading Partner"
        message={`Are you sure you want to deactivate "${deleteTarget?.name}"?`}
        confirmLabel="Deactivate"
        loading={deleteMutation.isPending}
      />
    </div>
  )
}

function TradingPartnerForm({ initial, onSubmit }: { initial: TradingPartner | null; onSubmit: (d: Partial<TradingPartner>) => void }) {
  const [form, setForm] = useState({
    name: initial?.name ?? '',
    sender_id: initial?.sender_id ?? '',
    receiver_id: initial?.receiver_id ?? '',
    environment: initial?.environment ?? 'TEST',
  })
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }))

  return (
    <form id="tp-form" onSubmit={(e) => { e.preventDefault(); onSubmit(form) }} className="space-y-4">
      <div><label className="label">Name *</label><input required className="input" value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. HCPF Colorado" /></div>
      <div><label className="label">Sender ID *</label><input required className="input font-mono" value={form.sender_id} onChange={e => set('sender_id', e.target.value)} placeholder="ISA06 sender" /></div>
      <div><label className="label">Receiver ID *</label><input required className="input font-mono" value={form.receiver_id} onChange={e => set('receiver_id', e.target.value)} placeholder="ISA08 receiver" /></div>
      <div>
        <label className="label">Environment *</label>
        <select className="input" value={form.environment} onChange={e => set('environment', e.target.value)}>
          <option value="TEST">TEST</option>
          <option value="PRODUCTION">PRODUCTION</option>
        </select>
      </div>
    </form>
  )
}
