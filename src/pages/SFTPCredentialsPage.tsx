import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Plus, Pencil, Trash2, RefreshCw, KeyRound, Shield } from 'lucide-react'
import { toast } from 'sonner'
import { sftpCredentialsApi } from '@/api/services'
import type { SFTPCredentials } from '@/types'
import { StatusBadge, envBadge } from '@/components/ui/StatusBadge'
import { SearchBar, SelectFilter, FilterBar } from '@/components/ui/SearchFilter'
import { Pagination } from '@/components/ui/Pagination'
import { TableSkeleton } from '@/components/ui/Skeleton'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { Drawer } from '@/components/ui/Drawer'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { formatDate } from '@/utils/format'
import { usePagination, useSearch } from '@/hooks/usePagination'

const AUTH_TYPES = [
  { value: 'PASSWORD', label: 'Password' },
  { value: 'PRIVATE_KEY', label: 'Private Key' },
  { value: 'PASSWORD_AND_KEY', label: 'Password + Key' },
]

export function SFTPCredentialsPage() {
  const qc = useQueryClient()
  const { page, pageSize, setPage, reset } = usePagination()
  const { search, debouncedSearch, setSearch } = useSearch()
  const [envFilter, setEnvFilter] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<SFTPCredentials | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<SFTPCredentials | null>(null)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['sftp-credentials', page, pageSize, debouncedSearch, envFilter],
    queryFn: () => sftpCredentialsApi.list({ page, page_size: pageSize, search: debouncedSearch, environment: envFilter }),
  })

  const createMutation = useMutation({
    mutationFn: sftpCredentialsApi.create,
    onSuccess: () => { toast.success('SFTP credentials created'); qc.invalidateQueries({ queryKey: ['sftp-credentials'] }); setDrawerOpen(false) },
  })
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Record<string, unknown> }) => sftpCredentialsApi.update(id, data),
    onSuccess: () => { toast.success('SFTP credentials updated'); qc.invalidateQueries({ queryKey: ['sftp-credentials'] }); setDrawerOpen(false) },
  })
  const deleteMutation = useMutation({
    mutationFn: (id: number) => sftpCredentialsApi.delete(id),
    onSuccess: () => { toast.success('Credentials deactivated'); qc.invalidateQueries({ queryKey: ['sftp-credentials'] }); setDeleteTarget(null) },
  })

  const rows = data?.data.data ?? []
  const total = data?.data.count ?? 0

  function openCreate() { setEditing(null); setDrawerOpen(true) }
  function openEdit(c: SFTPCredentials) { setEditing(c); setDrawerOpen(true) }

  return (
    <div className="space-y-5">
      <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="page-title">SFTP Credentials</h1>
          <p className="text-sm text-slate-500 mt-0.5">Payer SFTP connection configurations — passwords never exposed</p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <Plus className="w-4 h-4" />New Credentials
        </button>
      </motion.div>

      {/* Security notice */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="card p-4 flex items-center gap-3 bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/40"
      >
        <Shield className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
        <p className="text-sm text-amber-700 dark:text-amber-300">
          Passwords and private keys are <strong>write-only</strong>. The UI only shows whether credentials are set — never their values.
        </p>
      </motion.div>

      <div className="card">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex flex-wrap gap-3 flex-1">
            <SearchBar value={search} onChange={v => { setSearch(v); reset() }} placeholder="Search name, host, username…" className="w-64" />
            <FilterBar>
              <SelectFilter
                value={envFilter}
                onChange={v => { setEnvFilter(v); reset() }}
                options={[{ value: 'TEST', label: 'Test' }, { value: 'PRODUCTION', label: 'Production' }]}
                placeholder="All Environments"
                className="w-44"
              />
            </FilterBar>
          </div>
          <button onClick={() => refetch()} className="btn-ghost p-2"><RefreshCw className="w-4 h-4" /></button>
        </div>

        {isLoading ? <TableSkeleton cols={8} /> : isError ? <ErrorState onRetry={() => refetch()} /> : rows.length === 0 ? (
          <EmptyState
            title="No SFTP credentials"
            message="Add SFTP connection details to enable automated file transfers to payers."
            action={<button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4" />Add Credentials</button>}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-800/50">
                  <tr>
                    <th className="table-th">Name</th>
                    <th className="table-th">Host</th>
                    <th className="table-th">Port</th>
                    <th className="table-th">Username</th>
                    <th className="table-th">Auth Type</th>
                    <th className="table-th">Secrets</th>
                    <th className="table-th">Environment</th>
                    <th className="table-th">Status</th>
                    <th className="table-th">Created</th>
                    <th className="table-th w-20">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rows.map((c, i) => {
                    const eb = envBadge(c.environment)
                    return (
                      <motion.tr
                        key={c.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: i * 0.025 }}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="table-td font-medium">{c.name}</td>
                        <td className="table-td font-mono text-xs">{c.host}</td>
                        <td className="table-td font-mono text-xs">{c.port}</td>
                        <td className="table-td font-mono text-xs">{c.username}</td>
                        <td className="table-td">
                          <span className="text-xs font-mono bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded">
                            {c.auth_type}
                          </span>
                        </td>
                        <td className="table-td">
                          <div className="flex items-center gap-2">
                            <span className={`flex items-center gap-1 text-xs font-medium ${c.has_password ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                              <KeyRound className="w-3 h-3" />
                              {c.has_password ? 'PWD' : '—'}
                            </span>
                            <span className={`flex items-center gap-1 text-xs font-medium ${c.has_private_key ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                              <Shield className="w-3 h-3" />
                              {c.has_private_key ? 'KEY' : '—'}
                            </span>
                          </div>
                        </td>
                        <td className="table-td">
                          <StatusBadge variant={eb.variant} label={eb.label} />
                        </td>
                        <td className="table-td">
                          <StatusBadge variant={c.is_active ? 'success' : 'neutral'} label={c.is_active ? 'Active' : 'Inactive'} dot />
                        </td>
                        <td className="table-td text-xs text-slate-500">{formatDate(c.created_at)}</td>
                        <td className="table-td">
                          <div className="flex items-center gap-1">
                            <button onClick={() => openEdit(c)} className="btn-ghost p-1.5"><Pencil className="w-3.5 h-3.5" /></button>
                            <button onClick={() => setDeleteTarget(c)} className="btn-ghost p-1.5 text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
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
        title={editing ? 'Edit SFTP Credentials' : 'New SFTP Credentials'}
        size="md"
        footer={
          <div className="flex justify-end gap-3">
            <button className="btn-secondary" onClick={() => setDrawerOpen(false)}>Cancel</button>
            <button
              className="btn-primary"
              form="sftp-creds-form"
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {createMutation.isPending || updateMutation.isPending ? 'Saving…' : editing ? 'Update' : 'Create'}
            </button>
          </div>
        }
      >
        <SFTPCredentialsForm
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
        title="Deactivate SFTP Credentials"
        message={`Deactivate "${deleteTarget?.name}"? This will prevent new transfers using these credentials.`}
        confirmLabel="Deactivate"
        loading={deleteMutation.isPending}
      />
    </div>
  )
}

function SFTPCredentialsForm({
  initial,
  onSubmit,
}: {
  initial: SFTPCredentials | null
  onSubmit: (d: Record<string, unknown>) => void
}) {
  const [authType, setAuthType] = useState(initial?.auth_type ?? 'PASSWORD')

  return (
    <form
      id="sftp-creds-form"
      onSubmit={e => {
        e.preventDefault()
        const fd = new FormData(e.target as HTMLFormElement)
        const d: Record<string, unknown> = {
          name: fd.get('name'),
          trading_partner: parseInt(fd.get('trading_partner') as string),
          environment: fd.get('environment'),
          host: fd.get('host'),
          port: parseInt(fd.get('port') as string) || 22,
          username: fd.get('username'),
          auth_type: fd.get('auth_type'),
          host_fingerprint: fd.get('host_fingerprint') || undefined,
          timeout_seconds: parseInt(fd.get('timeout_seconds') as string) || 30,
          notes: fd.get('notes') || undefined,
          is_active: fd.get('is_active') === 'on',
        }
        const pwd = fd.get('password') as string
        const key = fd.get('private_key_pem') as string
        const passphrase = fd.get('private_key_passphrase') as string
        if (pwd) d.password = pwd
        if (key) d.private_key_pem = key
        if (passphrase) d.private_key_passphrase = passphrase
        onSubmit(d)
      }}
      className="space-y-5"
    >
      {/* Connection */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">Connection</p>
        <div className="space-y-3">
          <div><label className="label">Name *</label><input required name="name" className="input" defaultValue={initial?.name} placeholder="e.g. HCPF SFTP - Test" /></div>
          <div><label className="label">Trading Partner ID *</label><input required type="number" name="trading_partner" className="input" defaultValue={initial?.trading_partner} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Environment</label>
              <select name="environment" className="input" defaultValue={initial?.environment ?? 'TEST'}>
                <option value="TEST">TEST</option>
                <option value="PRODUCTION">PRODUCTION</option>
              </select>
            </div>
            <div>
              <label className="label">Port</label>
              <input type="number" name="port" className="input" defaultValue={initial?.port ?? 22} />
            </div>
          </div>
          <div><label className="label">Host *</label><input required name="host" className="input font-mono" defaultValue={initial?.host} placeholder="sftp.example.com" /></div>
          <div><label className="label">Username *</label><input required name="username" className="input font-mono" defaultValue={initial?.username} /></div>
        </div>
      </div>

      {/* Authentication */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">Authentication</p>
        <div className="space-y-3">
          <div>
            <label className="label">Auth Type</label>
            <select name="auth_type" className="input" value={authType} onChange={e => setAuthType(e.target.value)}>
              {AUTH_TYPES.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
            </select>
          </div>

          {(authType === 'PASSWORD' || authType === 'PASSWORD_AND_KEY') && (
            <div>
              <label className="label">
                Password {initial ? '(leave blank to keep current)' : ''}
              </label>
              <input type="password" name="password" className="input font-mono" autoComplete="new-password" placeholder={initial ? '••••••••' : 'Enter password'} />
            </div>
          )}

          {(authType === 'PRIVATE_KEY' || authType === 'PASSWORD_AND_KEY') && (
            <>
              <div>
                <label className="label">Private Key PEM {initial ? '(leave blank to keep current)' : ''}</label>
                <textarea
                  name="private_key_pem"
                  rows={5}
                  className="input font-mono text-xs resize-none"
                  placeholder={initial ? '(existing key kept)' : '-----BEGIN RSA PRIVATE KEY-----\n…'}
                />
              </div>
              <div>
                <label className="label">Key Passphrase (optional)</label>
                <input type="password" name="private_key_passphrase" className="input font-mono" autoComplete="new-password" placeholder={initial ? '••••••••' : 'Optional'} />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Advanced */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">Advanced</p>
        <div className="space-y-3">
          <div><label className="label">Host Fingerprint</label><input name="host_fingerprint" className="input font-mono text-xs" defaultValue={initial?.host_fingerprint ?? ''} placeholder="Optional: SHA256:…" /></div>
          <div><label className="label">Timeout (seconds)</label><input type="number" name="timeout_seconds" className="input" defaultValue={initial?.timeout_seconds ?? 30} /></div>
          <div><label className="label">Notes</label><textarea name="notes" rows={2} className="input resize-none" defaultValue={initial?.notes ?? ''} /></div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" name="is_active" className="rounded" defaultChecked={initial?.is_active ?? true} />
            <span className="text-sm text-slate-700 dark:text-slate-300">Active</span>
          </label>
        </div>
      </div>
    </form>
  )
}
