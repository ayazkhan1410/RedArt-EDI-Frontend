import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, Pencil, Trash2, RefreshCw, FolderOpen } from 'lucide-react'
import { toast } from 'sonner'
import { sftpDirectoriesApi } from '@/api/services'
import type { SFTPDirectory } from '@/types'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { SearchBar, SelectFilter, FilterBar } from '@/components/ui/SearchFilter'
import { Pagination } from '@/components/ui/Pagination'
import { TableSkeleton } from '@/components/ui/Skeleton'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { Drawer } from '@/components/ui/Drawer'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { formatDate } from '@/utils/format'
import { usePagination, useSearch } from '@/hooks/usePagination'

const PURPOSES = [
  { value: 'OUTBOUND_837P', label: 'Outbound 837P' },
  { value: 'INBOUND_999',   label: 'Inbound 999' },
  { value: 'INBOUND_277',   label: 'Inbound 277' },
  { value: 'INBOUND_835',   label: 'Inbound 835' },
  { value: 'GENERAL',       label: 'General' },
]

const PURPOSE_COLORS: Record<string, string> = {
  OUTBOUND_837P: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-400 dark:border-purple-800/50',
  INBOUND_999:   'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/50',
  INBOUND_277:   'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-800/50',
  INBOUND_835:   'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800/50',
  GENERAL:       'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
}

export function SFTPDirectoriesPage() {
  const qc = useQueryClient()
  const { page, pageSize, setPage, reset } = usePagination()
  const { search, debouncedSearch, setSearch } = useSearch()
  const [purposeFilter, setPurposeFilter] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<SFTPDirectory | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<SFTPDirectory | null>(null)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['sftp-directories', page, pageSize, debouncedSearch, purposeFilter],
    queryFn: () => sftpDirectoriesApi.list({ page, page_size: pageSize, search: debouncedSearch, purpose: purposeFilter }),
  })

  const createMutation = useMutation({
    mutationFn: sftpDirectoriesApi.create,
    onSuccess: () => { toast.success('SFTP directory created'); qc.invalidateQueries({ queryKey: ['sftp-directories'] }); setDrawerOpen(false) },
  })
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Record<string, unknown> }) => sftpDirectoriesApi.update(id, data),
    onSuccess: () => { toast.success('SFTP directory updated'); qc.invalidateQueries({ queryKey: ['sftp-directories'] }); setDrawerOpen(false) },
  })
  const deleteMutation = useMutation({
    mutationFn: (id: number) => sftpDirectoriesApi.delete(id),
    onSuccess: () => { toast.success('Directory deactivated'); qc.invalidateQueries({ queryKey: ['sftp-directories'] }); setDeleteTarget(null) },
  })

  const rows = data?.data.data ?? []
  const total = data?.data.count ?? 0

  function openCreate() { setEditing(null); setDrawerOpen(true) }
  function openEdit(d: SFTPDirectory) { setEditing(d); setDrawerOpen(true) }

  return (
    <div className="space-y-5">
      <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="page-title">SFTP Directories</h1>
          <p className="text-sm text-slate-500 mt-0.5">Remote paths for outbound 837P and inbound 999 / 277 / 835 files</p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <Plus className="w-4 h-4" />New Directory
        </button>
      </motion.div>

      {/* Purpose legend */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="card p-4"
      >
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs text-slate-500 mr-1">Directory purpose:</span>
          {PURPOSES.map(p => (
            <span key={p.value} className={`badge-base border ${PURPOSE_COLORS[p.value]}`}>
              {p.label}
            </span>
          ))}
        </div>
      </motion.div>

      <div className="card">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex flex-wrap gap-3 flex-1">
            <SearchBar value={search} onChange={v => { setSearch(v); reset() }} placeholder="Search name, path, credentials…" className="w-64" />
            <FilterBar>
              <SelectFilter
                value={purposeFilter}
                onChange={v => { setPurposeFilter(v); reset() }}
                options={PURPOSES}
                placeholder="All Purposes"
                className="w-44"
              />
            </FilterBar>
          </div>
          <button onClick={() => refetch()} className="btn-ghost p-2"><RefreshCw className="w-4 h-4" /></button>
        </div>

        {isLoading ? <TableSkeleton cols={7} /> : isError ? <ErrorState onRetry={() => refetch()} /> : rows.length === 0 ? (
          <EmptyState
            title="No SFTP directories"
            message="Configure remote paths to enable sending and receiving EDI files."
            action={<button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4" />Add Directory</button>}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-800/50">
                  <tr>
                    <th className="table-th">Credentials</th>
                    <th className="table-th">Name</th>
                    <th className="table-th">Purpose</th>
                    <th className="table-th">Sending Path</th>
                    <th className="table-th">Receiving Path</th>
                    <th className="table-th">Status</th>
                    <th className="table-th">Created</th>
                    <th className="table-th w-20">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rows.map((dir, i) => (
                    <motion.tr
                      key={dir.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.025 }}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="table-td font-medium">
                        <div className="flex items-center gap-2">
                          <FolderOpen className="w-3.5 h-3.5 text-slate-400" />
                          {dir.credentials_name ?? `#${dir.credentials}`}
                        </div>
                      </td>
                      <td className="table-td">{dir.name ?? '—'}</td>
                      <td className="table-td">
                        <span className={`badge-base border ${PURPOSE_COLORS[dir.purpose] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                          {PURPOSES.find(p => p.value === dir.purpose)?.label ?? dir.purpose}
                        </span>
                      </td>
                      <td className="table-td font-mono text-xs text-slate-500 max-w-[180px] truncate" title={dir.sending_path}>
                        {dir.sending_path}
                      </td>
                      <td className="table-td font-mono text-xs text-slate-500 max-w-[180px] truncate" title={dir.receiving_path}>
                        {dir.receiving_path}
                      </td>
                      <td className="table-td">
                        <StatusBadge variant={dir.is_active ? 'success' : 'neutral'} label={dir.is_active ? 'Active' : 'Inactive'} dot />
                      </td>
                      <td className="table-td text-xs text-slate-500">{formatDate(dir.created_at)}</td>
                      <td className="table-td">
                        <div className="flex items-center gap-1">
                          <button onClick={() => openEdit(dir)} className="btn-ghost p-1.5"><Pencil className="w-3.5 h-3.5" /></button>
                          <button onClick={() => setDeleteTarget(dir)} className="btn-ghost p-1.5 text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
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
        title={editing ? 'Edit SFTP Directory' : 'New SFTP Directory'}
        footer={
          <div className="flex justify-end gap-3">
            <button className="btn-secondary" onClick={() => setDrawerOpen(false)}>Cancel</button>
            <button
              className="btn-primary"
              form="sftp-dir-form"
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {createMutation.isPending || updateMutation.isPending ? 'Saving…' : editing ? 'Update' : 'Create'}
            </button>
          </div>
        }
      >
        <SFTPDirectoryForm
          initial={editing}
          onSubmit={d => editing
            ? updateMutation.mutate({ id: editing.id, data: d })
            : createMutation.mutate(d)
          }
        />
      </Drawer>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Deactivate SFTP Directory"
        message={`Deactivate "${deleteTarget?.name ?? `Directory #${deleteTarget?.id}`}"?`}
        confirmLabel="Deactivate"
        loading={deleteMutation.isPending}
      />
    </div>
  )
}

function SFTPDirectoryForm({
  initial,
  onSubmit,
}: {
  initial: SFTPDirectory | null
  onSubmit: (d: Record<string, unknown>) => void
}) {
  return (
    <form
      id="sftp-dir-form"
      onSubmit={e => {
        e.preventDefault()
        const fd = new FormData(e.target as HTMLFormElement)
        onSubmit({
          credentials: parseInt(fd.get('credentials') as string),
          name: fd.get('name') || undefined,
          purpose: fd.get('purpose'),
          sending_path: fd.get('sending_path'),
          receiving_path: fd.get('receiving_path'),
          is_active: fd.get('is_active') === 'on',
        })
      }}
      className="space-y-4"
    >
      <div>
        <label className="label">SFTP Credentials ID *</label>
        <input required type="number" name="credentials" className="input" defaultValue={initial?.credentials} />
      </div>
      <div>
        <label className="label">Directory Name (optional)</label>
        <input name="name" className="input" defaultValue={initial?.name ?? ''} placeholder="e.g. HCPF 837P Outbound" />
      </div>
      <div>
        <label className="label">Purpose</label>
        <select name="purpose" className="input" defaultValue={initial?.purpose ?? 'OUTBOUND_837P'}>
          {PURPOSES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
        </select>
      </div>
      <div>
        <label className="label">Sending Path *</label>
        <input
          required
          name="sending_path"
          className="input font-mono"
          defaultValue={initial?.sending_path ?? ''}
          placeholder="/outbound/837p"
        />
        <p className="text-xs text-slate-500 mt-1">Use forward slashes. No trailing slash required.</p>
      </div>
      <div>
        <label className="label">Receiving Path *</label>
        <input
          required
          name="receiving_path"
          className="input font-mono"
          defaultValue={initial?.receiving_path ?? ''}
          placeholder="/inbound/999"
        />
      </div>
      <label className="flex items-center gap-2 cursor-pointer">
        <input type="checkbox" name="is_active" className="rounded" defaultChecked={initial?.is_active ?? true} />
        <span className="text-sm text-slate-700 dark:text-slate-300">Active</span>
      </label>
    </form>
  )
}
