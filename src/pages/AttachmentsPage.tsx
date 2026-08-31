import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, Pencil, Trash2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { attachmentsApi } from '@/api/services'
import type { AttachmentSubmission } from '@/types'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { SearchBar, SelectFilter, FilterBar } from '@/components/ui/SearchFilter'
import { Pagination } from '@/components/ui/Pagination'
import { TableSkeleton } from '@/components/ui/Skeleton'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { Drawer } from '@/components/ui/Drawer'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { formatDate, formatDateTime } from '@/utils/format'
import { usePagination, useSearch } from '@/hooks/usePagination'

const CHANNELS = [
  { value: 'HCPF_APPROVED_CHANNEL', label: 'HCPF Approved Channel' },
  { value: 'HCPF_PORTAL', label: 'HCPF Provider Portal' },
]
const ATT_STATUSES = [
  { value: 'QUEUED', label: 'Queued' },
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'FAILED', label: 'Failed' },
]

export function AttachmentsPage() {
  const qc = useQueryClient()
  const { page, pageSize, setPage, reset } = usePagination()
  const { search, debouncedSearch, setSearch } = useSearch()
  const [channel, setChannel] = useState('')
  const [attStatus, setAttStatus] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<AttachmentSubmission | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AttachmentSubmission | null>(null)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['attachments', page, pageSize, debouncedSearch, channel, attStatus],
    queryFn: () => attachmentsApi.list({ page, page_size: pageSize, search: debouncedSearch, channel, status: attStatus }),
  })

  const createMutation = useMutation({ mutationFn: attachmentsApi.create, onSuccess: () => { toast.success('Submission created'); qc.invalidateQueries({ queryKey: ['attachments'] }); setDrawerOpen(false) } })
  const updateMutation = useMutation({ mutationFn: ({ id, data }: { id: number; data: Partial<AttachmentSubmission> }) => attachmentsApi.update(id, data), onSuccess: () => { toast.success('Updated'); qc.invalidateQueries({ queryKey: ['attachments'] }); setDrawerOpen(false) } })
  const deleteMutation = useMutation({ mutationFn: (id: number) => attachmentsApi.delete(id), onSuccess: () => { toast.success('Removed'); qc.invalidateQueries({ queryKey: ['attachments'] }); setDeleteTarget(null) } })

  const rows = data?.data.data ?? []
  const total = data?.data.count ?? 0

  function statusVariant(s: string) {
    return s === 'CONFIRMED' ? 'success' : s === 'FAILED' ? 'danger' : s === 'SUBMITTED' ? 'info' : 'neutral'
  }

  return (
    <div className="space-y-5">
      <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Attachment Submissions</h1>
          <p className="text-sm text-slate-500 mt-0.5">HCPF-approved channel submissions — separate from 837P</p>
        </div>
        <button onClick={() => { setEditing(null); setDrawerOpen(true) }} className="btn-primary"><Plus className="w-4 h-4" />New Submission</button>
      </motion.div>

      <div className="card">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex flex-wrap gap-3 flex-1">
            <SearchBar value={search} onChange={v => { setSearch(v); reset() }} placeholder="Search reference…" className="w-64" />
            <FilterBar>
              <SelectFilter value={channel} onChange={v => { setChannel(v); reset() }} options={CHANNELS} placeholder="All Channels" className="w-52" />
              <SelectFilter value={attStatus} onChange={v => { setAttStatus(v); reset() }} options={ATT_STATUSES} placeholder="All Statuses" className="w-36" />
            </FilterBar>
          </div>
          <button onClick={() => refetch()} className="btn-ghost p-2"><RefreshCw className="w-4 h-4" /></button>
        </div>

        {isLoading ? <TableSkeleton cols={6} /> : isError ? <ErrorState onRetry={() => refetch()} /> : rows.length === 0 ? (
          <EmptyState title="No attachment submissions" message="Long-distance claims requiring attachments will appear here." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-800/50"><tr>
                  <th className="table-th">Claim</th>
                  <th className="table-th">Channel</th>
                  <th className="table-th">Reference</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Submitted At</th>
                  <th className="table-th">Confirmed At</th>
                  <th className="table-th w-20">Actions</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rows.map((a, i) => (
                    <motion.tr key={a.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="table-td font-mono text-xs">#{a.claim_number ?? a.claim}</td>
                      <td className="table-td text-xs">{CHANNELS.find(c => c.value === a.channel)?.label ?? a.channel}</td>
                      <td className="table-td font-mono text-xs">{a.submission_reference ?? '—'}</td>
                      <td className="table-td"><StatusBadge variant={statusVariant(a.status) as any} label={a.status} dot /></td>
                      <td className="table-td text-xs text-slate-500">{formatDateTime(a.submitted_at)}</td>
                      <td className="table-td text-xs text-slate-500">{formatDateTime(a.confirmed_at)}</td>
                      <td className="table-td">
                        <div className="flex gap-1">
                          <button onClick={() => { setEditing(a); setDrawerOpen(true) }} className="btn-ghost p-1.5"><Pencil className="w-3.5 h-3.5" /></button>
                          <button onClick={() => setDeleteTarget(a)} className="btn-ghost p-1.5 text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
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

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editing ? 'Edit Submission' : 'New Submission'}
        footer={<div className="flex justify-end gap-3"><button className="btn-secondary" onClick={() => setDrawerOpen(false)}>Cancel</button><button className="btn-primary" form="att-form" type="submit">{editing ? 'Update' : 'Create'}</button></div>}
      >
        <form id="att-form" onSubmit={e => {
          e.preventDefault()
          const fd = new FormData(e.target as HTMLFormElement)
          const d: Partial<AttachmentSubmission> = {
            claim: parseInt(fd.get('claim') as string),
            channel: fd.get('channel') as string,
            submission_reference: fd.get('submission_reference') as string || undefined,
            status: fd.get('status') as string,
            notes: fd.get('notes') as string || undefined,
          }
          editing ? updateMutation.mutate({ id: editing.id, data: d }) : createMutation.mutate(d)
        }} className="space-y-4">
          <div><label className="label">Claim ID *</label><input required type="number" name="claim" className="input" defaultValue={editing?.claim} /></div>
          <div>
            <label className="label">Channel *</label>
            <select name="channel" required className="input" defaultValue={editing?.channel ?? 'HCPF_APPROVED_CHANNEL'}>
              {CHANNELS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
          <div><label className="label">Submission Reference</label><input name="submission_reference" className="input font-mono" defaultValue={editing?.submission_reference ?? ''} /></div>
          <div>
            <label className="label">Status</label>
            <select name="status" className="input" defaultValue={editing?.status ?? 'QUEUED'}>
              {ATT_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <div><label className="label">Notes</label><textarea name="notes" className="input" rows={3} defaultValue={editing?.notes ?? ''} /></div>
        </form>
      </Drawer>

      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Remove Submission" message="Remove this attachment submission?" confirmLabel="Remove" loading={deleteMutation.isPending} />
    </div>
  )
}
