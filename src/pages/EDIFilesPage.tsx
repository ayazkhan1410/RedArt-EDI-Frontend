import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, Pencil, Trash2, RefreshCw, Zap, Upload, CheckCircle2, FileCode2 } from 'lucide-react'
import { toast } from 'sonner'
import { ediFilesApi } from '@/api/services'
import type { EDIFile } from '@/types'
import { StatusBadge, ediFileStatusBadge, envBadge } from '@/components/ui/StatusBadge'
import { SearchBar, SelectFilter, FilterBar } from '@/components/ui/SearchFilter'
import { Pagination } from '@/components/ui/Pagination'
import { TableSkeleton } from '@/components/ui/Skeleton'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { Drawer } from '@/components/ui/Drawer'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { formatDate, formatDateTime } from '@/utils/format'
import { usePagination, useSearch } from '@/hooks/usePagination'

const EDI_STATUSES = [
  { value: 'GENERATED', label: 'Generated' },
  { value: 'UPLOAD_QUEUED', label: 'Upload Queued' },
  { value: 'UPLOADED', label: 'Uploaded' },
  { value: 'ACKNOWLEDGED', label: 'Acknowledged' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'ARCHIVED', label: 'Archived' },
]

export function EDIFilesPage() {
  const qc = useQueryClient()
  const { page, pageSize, setPage, reset } = usePagination()
  const { search, debouncedSearch, setSearch } = useSearch()
  const [statusFilter, setStatusFilter] = useState('')
  const [txnType, setTxnType] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [fromBatchDrawer, setFromBatchDrawer] = useState(false)
  const [generate837Drawer, setGenerate837Drawer] = useState(false)
  const [editing, setEditing] = useState<EDIFile | null>(null)
  const [uploadTarget, setUploadTarget] = useState<EDIFile | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<EDIFile | null>(null)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['edi-files', page, pageSize, debouncedSearch, statusFilter, txnType],
    queryFn: () => ediFilesApi.list({ page, page_size: pageSize, search: debouncedSearch, status: statusFilter, transaction_type: txnType }),
  })

  const fromBatchMutation = useMutation({ mutationFn: ediFilesApi.fromBatch, onSuccess: () => { toast.success('EDI file created from batch'); qc.invalidateQueries({ queryKey: ['edi-files'] }); setFromBatchDrawer(false) } })
  const generate837Mutation = useMutation({ mutationFn: ediFilesApi.generate837P, onSuccess: () => { toast.success('837P generated successfully'); qc.invalidateQueries({ queryKey: ['edi-files'] }); setGenerate837Drawer(false) } })
  const markUploadedMutation = useMutation({ mutationFn: ({ id }: { id: number }) => ediFilesApi.markUploaded(id), onSuccess: () => { toast.success('Marked as uploaded'); qc.invalidateQueries({ queryKey: ['edi-files'] }); setUploadTarget(null) } })
  const queueUploadMutation = useMutation({ mutationFn: ({ id }: { id: number }) => ediFilesApi.queueUpload(id), onSuccess: () => { toast.success('Upload queued'); qc.invalidateQueries({ queryKey: ['edi-files'] }) } })
  const deleteMutation = useMutation({ mutationFn: (id: number) => ediFilesApi.delete(id), onSuccess: () => { toast.success('EDI file removed'); qc.invalidateQueries({ queryKey: ['edi-files'] }); setDeleteTarget(null) } })

  const rows = data?.data.data ?? []
  const total = data?.data.count ?? 0

  return (
    <div className="space-y-5">
      <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="page-title">EDI Files</h1>
          <p className="text-sm text-slate-500 mt-0.5">837P / 999 / 277 EDI file lifecycle management</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setGenerate837Drawer(true)} className="btn-secondary"><Zap className="w-4 h-4 text-amber-500" />Generate 837P</button>
          <button onClick={() => setFromBatchDrawer(true)} className="btn-secondary"><FileCode2 className="w-4 h-4" />From Batch</button>
          <button onClick={() => { setEditing(null); setDrawerOpen(true) }} className="btn-primary"><Plus className="w-4 h-4" />New File</button>
        </div>
      </motion.div>

      <div className="card">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex flex-wrap gap-3 flex-1">
            <SearchBar value={search} onChange={v => { setSearch(v); reset() }} placeholder="Search filename, hash…" className="w-64" />
            <FilterBar>
              <SelectFilter value={statusFilter} onChange={v => { setStatusFilter(v); reset() }} options={EDI_STATUSES} placeholder="All Statuses" className="w-44" />
              <SelectFilter value={txnType} onChange={v => { setTxnType(v); reset() }}
                options={[{ value: '837P', label: '837P' }, { value: '999', label: '999' }, { value: '277', label: '277' }]}
                placeholder="All Types" className="w-32" />
            </FilterBar>
          </div>
          <button onClick={() => refetch()} className="btn-ghost p-2"><RefreshCw className="w-4 h-4" /></button>
        </div>

        {isLoading ? <TableSkeleton cols={7} /> : isError ? <ErrorState onRetry={() => refetch()} /> : rows.length === 0 ? (
          <EmptyState title="No EDI files" message="Generate 837P files from ready batches to begin the submission process." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-800/50"><tr>
                  <th className="table-th">Filename</th>
                  <th className="table-th">Batch</th>
                  <th className="table-th">Type</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Uploaded At</th>
                  <th className="table-th">Created</th>
                  <th className="table-th w-28">Actions</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rows.map((f, i) => {
                    const fs = ediFileStatusBadge(f.status)
                    return (
                      <motion.tr key={f.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="table-td font-mono text-xs">{f.filename ?? `edi-${f.id}.txt`}</td>
                        <td className="table-td font-mono text-xs text-slate-500">{f.batch_number ?? `#${f.batch}`}</td>
                        <td className="table-td"><span className="font-mono text-xs bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-400 px-2 py-0.5 rounded border border-purple-200 dark:border-purple-800/50">{f.transaction_type}</span></td>
                        <td className="table-td"><StatusBadge variant={fs.variant} label={fs.label} dot /></td>
                        <td className="table-td text-xs text-slate-500">{f.uploaded_at ? formatDateTime(f.uploaded_at) : '—'}</td>
                        <td className="table-td text-xs text-slate-500">{formatDate(f.created_at)}</td>
                        <td className="table-td">
                          <div className="flex items-center gap-1">
                            <button onClick={() => queueUploadMutation.mutate({ id: f.id })} className="btn-ghost p-1.5 text-brand-600" title="Queue upload"><Upload className="w-3.5 h-3.5" /></button>
                            <button onClick={() => setUploadTarget(f)} className="btn-ghost p-1.5 text-emerald-600" title="Mark uploaded"><CheckCircle2 className="w-3.5 h-3.5" /></button>
                            <button onClick={() => { setEditing(f); setDrawerOpen(true) }} className="btn-ghost p-1.5"><Pencil className="w-3.5 h-3.5" /></button>
                            <button onClick={() => setDeleteTarget(f)} className="btn-ghost p-1.5 text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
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

      {/* Generate 837P */}
      <Drawer open={generate837Drawer} onClose={() => setGenerate837Drawer(false)} title="Generate 837P EDI File" size="sm"
        footer={<div className="flex justify-end gap-3"><button className="btn-secondary" onClick={() => setGenerate837Drawer(false)}>Cancel</button><button className="btn-primary" form="gen-form" type="submit" disabled={generate837Mutation.isPending}>{generate837Mutation.isPending ? 'Generating…' : 'Generate'}</button></div>}
      >
        <form id="gen-form" onSubmit={e => { e.preventDefault(); const fd = new FormData(e.target as HTMLFormElement); generate837Mutation.mutate({ batch_id: parseInt(fd.get('batch_id') as string) }) }} className="space-y-4">
          <div className="card p-3 bg-purple-50 dark:bg-purple-950/30 border-purple-200 dark:border-purple-800/50 text-sm text-purple-700 dark:text-purple-300">
            The batch must be in READY status and pass all readiness checks before 837P generation.
          </div>
          <div><label className="label">Batch ID *</label><input required type="number" name="batch_id" className="input" /></div>
        </form>
      </Drawer>

      {/* From Batch */}
      <Drawer open={fromBatchDrawer} onClose={() => setFromBatchDrawer(false)} title="Create EDI File from Batch" size="sm"
        footer={<div className="flex justify-end gap-3"><button className="btn-secondary" onClick={() => setFromBatchDrawer(false)}>Cancel</button><button className="btn-primary" form="frombatch-form" type="submit">Create</button></div>}
      >
        <form id="frombatch-form" onSubmit={e => { e.preventDefault(); const fd = new FormData(e.target as HTMLFormElement); fromBatchMutation.mutate({ batch_id: parseInt(fd.get('batch_id') as string), transaction_type: fd.get('transaction_type') as string, filename: fd.get('filename') as string || undefined }) }} className="space-y-4">
          <div><label className="label">Batch ID *</label><input required type="number" name="batch_id" className="input" /></div>
          <div>
            <label className="label">Transaction Type</label>
            <select name="transaction_type" className="input" defaultValue="837P">
              <option value="837P">837P</option><option value="999">999</option><option value="277">277</option>
            </select>
          </div>
          <div><label className="label">Filename (optional)</label><input name="filename" className="input font-mono" /></div>
        </form>
      </Drawer>

      <ConfirmDialog open={!!uploadTarget} onClose={() => setUploadTarget(null)} onConfirm={() => uploadTarget && markUploadedMutation.mutate({ id: uploadTarget.id })}
        title="Mark as Uploaded" message={`Mark "${uploadTarget?.filename ?? `EDI #${uploadTarget?.id}`}" as uploaded?`} confirmLabel="Mark Uploaded" variant="warning" loading={markUploadedMutation.isPending} />

      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Remove EDI File" message="Remove this EDI file?" confirmLabel="Remove" loading={deleteMutation.isPending} />
    </div>
  )
}
