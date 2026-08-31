import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, Pencil, Trash2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { claimDocumentsApi } from '@/api/services'
import type { ClaimDocument } from '@/types'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { SearchBar, SelectFilter, FilterBar } from '@/components/ui/SearchFilter'
import { Pagination } from '@/components/ui/Pagination'
import { TableSkeleton } from '@/components/ui/Skeleton'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { Drawer } from '@/components/ui/Drawer'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { formatDate } from '@/utils/format'
import { usePagination, useSearch } from '@/hooks/usePagination'

const DOC_TYPES = [
  { value: 'STANDARD_TRIP_LOG', label: 'Standard Trip Log' },
  { value: 'MILE_25_VERIFICATION', label: '25+ Mile Verification' },
  { value: 'OTHER', label: 'Other' },
]
const DOC_STATUSES = [
  { value: 'MISSING', label: 'Missing' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'COMPLETE', label: 'Complete' },
]

export function ClaimDocumentsPage() {
  const qc = useQueryClient()
  const { page, pageSize, setPage, reset } = usePagination()
  const { search, debouncedSearch, setSearch } = useSearch()
  const [docType, setDocType] = useState('')
  const [docStatus, setDocStatus] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<ClaimDocument | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ClaimDocument | null>(null)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['claim-documents', page, pageSize, debouncedSearch, docType, docStatus],
    queryFn: () => claimDocumentsApi.list({ page, page_size: pageSize, search: debouncedSearch, document_type: docType, status: docStatus }),
  })

  const createMutation = useMutation({ mutationFn: claimDocumentsApi.create, onSuccess: () => { toast.success('Document created'); qc.invalidateQueries({ queryKey: ['claim-documents'] }); setDrawerOpen(false) } })
  const updateMutation = useMutation({ mutationFn: ({ id, data }: { id: number; data: Partial<ClaimDocument> }) => claimDocumentsApi.update(id, data), onSuccess: () => { toast.success('Document updated'); qc.invalidateQueries({ queryKey: ['claim-documents'] }); setDrawerOpen(false) } })
  const deleteMutation = useMutation({ mutationFn: (id: number) => claimDocumentsApi.delete(id), onSuccess: () => { toast.success('Document removed'); qc.invalidateQueries({ queryKey: ['claim-documents'] }); setDeleteTarget(null) } })

  const rows = data?.data.data ?? []
  const total = data?.data.count ?? 0

  function docStatusVariant(s: string) {
    return s === 'COMPLETE' ? 'success' : s === 'MISSING' ? 'danger' : 'warning'
  }

  return (
    <div className="space-y-5">
      <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Claim Documents</h1>
          <p className="text-sm text-slate-500 mt-0.5">Trip logs and 25+ mile verification forms required for EDI submission</p>
        </div>
        <button onClick={() => { setEditing(null); setDrawerOpen(true) }} className="btn-primary"><Plus className="w-4 h-4" />Add Document</button>
      </motion.div>

      <div className="card">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex flex-wrap gap-3 flex-1">
            <SearchBar value={search} onChange={v => { setSearch(v); reset() }} placeholder="Search file name…" className="w-64" />
            <FilterBar>
              <SelectFilter value={docType} onChange={v => { setDocType(v); reset() }} options={DOC_TYPES} placeholder="All Types" className="w-48" />
              <SelectFilter value={docStatus} onChange={v => { setDocStatus(v); reset() }} options={DOC_STATUSES} placeholder="All Statuses" className="w-36" />
            </FilterBar>
          </div>
          <button onClick={() => refetch()} className="btn-ghost p-2"><RefreshCw className="w-4 h-4" /></button>
        </div>

        {isLoading ? <TableSkeleton /> : isError ? <ErrorState onRetry={() => refetch()} /> : rows.length === 0 ? (
          <EmptyState title="No documents" message="Add claim documents to satisfy submission requirements." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-800/50"><tr>
                  <th className="table-th">Claim</th>
                  <th className="table-th">Document Type</th>
                  <th className="table-th">File Name</th>
                  <th className="table-th">Signed</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Created</th>
                  <th className="table-th w-20">Actions</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rows.map((d, i) => (
                    <motion.tr key={d.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="table-td font-mono text-xs">#{d.claim}</td>
                      <td className="table-td text-xs">{DOC_TYPES.find(t => t.value === d.document_type)?.label ?? d.document_type}</td>
                      <td className="table-td text-xs text-slate-500">{d.file_name ?? '—'}</td>
                      <td className="table-td"><StatusBadge variant={d.is_signed ? 'success' : 'neutral'} label={d.is_signed ? 'Signed' : 'Unsigned'} dot /></td>
                      <td className="table-td"><StatusBadge variant={docStatusVariant(d.status) as any} label={d.status} dot /></td>
                      <td className="table-td text-xs text-slate-500">{formatDate(d.created_at)}</td>
                      <td className="table-td">
                        <div className="flex gap-1">
                          <button onClick={() => { setEditing(d); setDrawerOpen(true) }} className="btn-ghost p-1.5"><Pencil className="w-3.5 h-3.5" /></button>
                          <button onClick={() => setDeleteTarget(d)} className="btn-ghost p-1.5 text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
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

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editing ? 'Edit Document' : 'Add Document'}
        footer={<div className="flex justify-end gap-3"><button className="btn-secondary" onClick={() => setDrawerOpen(false)}>Cancel</button><button className="btn-primary" form="doc-form" type="submit">{editing ? 'Update' : 'Add'}</button></div>}
      >
        <form id="doc-form" onSubmit={e => {
          e.preventDefault()
          const fd = new FormData(e.target as HTMLFormElement)
          const d: Partial<ClaimDocument> = {
            claim: parseInt(fd.get('claim') as string),
            document_type: fd.get('document_type') as string,
            file_name: fd.get('file_name') as string || undefined,
            is_signed: fd.get('is_signed') === 'on',
            status: fd.get('status') as string,
          }
          editing ? updateMutation.mutate({ id: editing.id, data: d }) : createMutation.mutate(d)
        }} className="space-y-4">
          <div><label className="label">Claim ID *</label><input required type="number" name="claim" className="input" defaultValue={editing?.claim} /></div>
          <div>
            <label className="label">Document Type *</label>
            <select name="document_type" required className="input" defaultValue={editing?.document_type ?? 'STANDARD_TRIP_LOG'}>
              {DOC_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <div><label className="label">File Name</label><input name="file_name" className="input" defaultValue={editing?.file_name ?? ''} /></div>
          <div>
            <label className="label">Status</label>
            <select name="status" className="input" defaultValue={editing?.status ?? 'PENDING'}>
              {DOC_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" name="is_signed" className="rounded" defaultChecked={editing?.is_signed} />
            <span className="text-sm text-slate-700 dark:text-slate-300">Document is signed</span>
          </label>
        </form>
      </Drawer>

      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Remove Document" message="Remove this document?" confirmLabel="Remove" loading={deleteMutation.isPending} />
    </div>
  )
}
