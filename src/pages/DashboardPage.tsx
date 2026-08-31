import { useQueries } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line, AreaChart, Area,
} from 'recharts'
import {
  ClipboardList, Layers, FileCode2, ArrowUpDown, CheckSquare,
  AlertCircle, TrendingUp, Activity, Server, Upload,
} from 'lucide-react'
import { claimsApi, batchesApi, ediFilesApi, transferLogsApi, acknowledgementsApi, sftpCredentialsApi } from '@/api/services'
import { StatCard } from '@/components/ui/StatCard'
import { EDILifecycleTimeline } from '@/components/edi/LifecycleTimeline'
import { StatusBadge, claimStatusBadge, ediFileStatusBadge, transferLogStatusBadge } from '@/components/ui/StatusBadge'
import { formatDate, formatCurrency } from '@/utils/format'
import { useNavigate } from 'react-router-dom'

const CHART_COLORS = ['#0d9488', '#2dd4bf', '#5eead4', '#99f6e4', '#f59e0b', '#ef4444', '#8b5cf6']

const CLAIM_STATUS_COLORS: Record<string, string> = {
  DRAFT:               '#94a3b8',
  DOCUMENTS_REQUIRED:  '#f59e0b',
  DOCUMENTS_COMPLETE:  '#3b82f6',
  READY_FOR_837P:      '#8b5cf6',
  EDI_SENT:            '#0ea5e9',
  EDI_ACCEPTED:        '#10b981',
  UNDER_REVIEW:        '#f97316',
  PAID:                '#0d9488',
  DENIED:              '#ef4444',
}

export function DashboardPage() {
  const navigate = useNavigate()

  const results = useQueries({
    queries: [
      { queryKey: ['claims-all'],       queryFn: () => claimsApi.list({ page_size: 200 }),          staleTime: 30_000 },
      { queryKey: ['claims-draft'],     queryFn: () => claimsApi.list({ status: 'DRAFT', page_size: 1 }),           staleTime: 30_000 },
      { queryKey: ['claims-ready'],     queryFn: () => claimsApi.list({ status: 'READY_FOR_837P', page_size: 1 }), staleTime: 30_000 },
      { queryKey: ['claims-paid'],      queryFn: () => claimsApi.list({ status: 'PAID', page_size: 1 }),           staleTime: 30_000 },
      { queryKey: ['claims-denied'],    queryFn: () => claimsApi.list({ status: 'DENIED', page_size: 1 }),         staleTime: 30_000 },
      { queryKey: ['batches'],          queryFn: () => batchesApi.list({ page_size: 50 }),           staleTime: 30_000 },
      { queryKey: ['edi-files'],        queryFn: () => ediFilesApi.list({ page_size: 100 }),         staleTime: 30_000 },
      { queryKey: ['transfer-logs'],    queryFn: () => transferLogsApi.list({ page_size: 100 }),     staleTime: 30_000 },
      { queryKey: ['acks'],             queryFn: () => acknowledgementsApi.list({ page_size: 50 }), staleTime: 30_000 },
      { queryKey: ['sftp-creds'],       queryFn: () => sftpCredentialsApi.list({ page_size: 50 }), staleTime: 30_000 },
    ],
  })

  const loading = results.some((r) => r.isLoading)

  const claimsAll     = results[0].data?.data.data ?? []
  const totalClaims   = results[0].data?.data.count ?? 0
  const draftCount    = results[1].data?.data.count ?? 0
  const readyCount    = results[2].data?.data.count ?? 0
  const paidCount     = results[3].data?.data.count ?? 0
  const deniedCount   = results[4].data?.data.count ?? 0
  const batches       = results[5].data?.data.data ?? []
  const totalBatches  = results[5].data?.data.count ?? 0
  const ediFiles      = results[6].data?.data.data ?? []
  const totalEdiFiles = results[6].data?.data.count ?? 0
  const transferLogs  = results[7].data?.data.data ?? []
  const acks          = results[8].data?.data.data ?? []
  const totalAcks     = results[8].data?.data.count ?? 0
  const sftpCreds     = results[9].data?.data.data ?? []

  // Claim status breakdown for pie chart
  const claimStatusData = Object.entries(
    claimsAll.reduce<Record<string, number>>((acc, c) => {
      acc[c.status] = (acc[c.status] ?? 0) + 1
      return acc
    }, {})
  ).map(([status, count]) => ({ status, count, fill: CLAIM_STATUS_COLORS[status] ?? '#94a3b8' }))

  // Batch status breakdown bar chart
  const batchStatusData = [
    { name: 'Draft',        value: batches.filter(b => b.status === 'DRAFT').length,        fill: '#94a3b8' },
    { name: 'Ready',        value: batches.filter(b => b.status === 'READY').length,        fill: '#3b82f6' },
    { name: 'Generated',   value: batches.filter(b => b.status === 'GENERATED').length,   fill: '#8b5cf6' },
    { name: 'Submitted',   value: batches.filter(b => b.status === 'SUBMITTED').length,   fill: '#0ea5e9' },
    { name: 'Acknowledged',value: batches.filter(b => b.status === 'ACKNOWLEDGED').length,fill: '#10b981' },
    { name: 'Failed',      value: batches.filter(b => b.status === 'FAILED').length,      fill: '#ef4444' },
  ].filter(d => d.value > 0)

  // EDI file status
  const ediStatusData = [
    { name: 'Generated',    value: ediFiles.filter(f => f.status === 'GENERATED').length,    fill: '#94a3b8' },
    { name: 'Queued',       value: ediFiles.filter(f => f.status === 'UPLOAD_QUEUED').length, fill: '#f59e0b' },
    { name: 'Uploaded',     value: ediFiles.filter(f => f.status === 'UPLOADED').length,     fill: '#3b82f6' },
    { name: 'Acknowledged', value: ediFiles.filter(f => f.status === 'ACKNOWLEDGED').length, fill: '#10b981' },
    { name: 'Failed',       value: ediFiles.filter(f => f.status === 'FAILED').length,       fill: '#ef4444' },
  ].filter(d => d.value > 0)

  // Transfer log success/fail
  const transferSuccess = transferLogs.filter(t => t.status === 'SUCCESS').length
  const transferFailed  = transferLogs.filter(t => t.status === 'FAILED').length
  const transferPending = transferLogs.filter(t => t.status === 'PENDING' || t.status === 'IN_PROGRESS').length

  // SFTP environments
  const sftpTest = sftpCreds.filter(c => c.environment === 'TEST').length
  const sftpProd = sftpCreds.filter(c => c.environment === 'PRODUCTION').length

  // ACK breakdown
  const ackAccepted = acks.filter(a => a.status === 'ACCEPTED').length
  const ackRejected = acks.filter(a => a.status === 'REJECTED').length

  // Recent claims
  const recentClaims = claimsAll.slice(0, 6)

  // Monthly claim activity (simulated from created_at dates)
  const monthlyMap: Record<string, number> = {}
  claimsAll.forEach((c) => {
    const key = c.created_at ? c.created_at.slice(0, 7) : 'Unknown'
    monthlyMap[key] = (monthlyMap[key] ?? 0) + 1
  })
  const monthlyData = Object.entries(monthlyMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-8)
    .map(([month, count]) => ({ month: month.slice(5), count }))

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Colorado Medicaid NEMT · 837P EDI Platform</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 rounded-lg">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse-slow" />
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">API Connected</span>
          </div>
        </div>
      </motion.div>

      {/* EDI Lifecycle */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="card p-5">
        <h2 className="section-title mb-4">EDI Lifecycle</h2>
        <EDILifecycleTimeline activeStage="sftp" />
      </motion.div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
        <StatCard
          title="Total Claims" value={totalClaims} loading={loading} delay={0.06}
          icon={<ClipboardList className="w-4 h-4" />} iconBg="bg-brand-600"
          subtitle="all time" onClick={() => navigate('/claims')}
        />
        <StatCard
          title="Ready for 837P" value={readyCount} loading={loading} delay={0.1}
          icon={<FileCode2 className="w-4 h-4" />} iconBg="bg-purple-500"
          subtitle="awaiting generation" onClick={() => navigate('/claims')}
        />
        <StatCard
          title="Paid Claims" value={paidCount} loading={loading} delay={0.14}
          icon={<TrendingUp className="w-4 h-4" />} iconBg="bg-emerald-500"
          subtitle="accepted + paid" onClick={() => navigate('/claims')}
        />
        <StatCard
          title="Denied" value={deniedCount} loading={loading} delay={0.18}
          icon={<AlertCircle className="w-4 h-4" />} iconBg="bg-red-500"
          subtitle="claims denied" onClick={() => navigate('/claims')}
        />
        <StatCard
          title="Batches" value={totalBatches} loading={loading} delay={0.22}
          icon={<Layers className="w-4 h-4" />} iconBg="bg-blue-500"
          subtitle="submission batches" onClick={() => navigate('/batches')}
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
        <StatCard
          title="EDI Files" value={totalEdiFiles} loading={loading} delay={0.26}
          icon={<Activity className="w-4 h-4" />} iconBg="bg-indigo-500"
          subtitle="837P files" onClick={() => navigate('/edi-files')}
        />
        <StatCard
          title="SFTP Success" value={transferSuccess} loading={loading} delay={0.30}
          icon={<Upload className="w-4 h-4" />} iconBg="bg-emerald-600"
          subtitle="successful transfers" onClick={() => navigate('/transfer-logs')}
        />
        <StatCard
          title="SFTP Failed" value={transferFailed} loading={loading} delay={0.34}
          icon={<Server className="w-4 h-4" />} iconBg="bg-red-500"
          subtitle="failed transfers" onClick={() => navigate('/transfer-logs')}
        />
        <StatCard
          title="Acknowledgements" value={totalAcks} loading={loading} delay={0.38}
          icon={<CheckSquare className="w-4 h-4" />} iconBg="bg-teal-500"
          subtitle="999 ACKs" onClick={() => navigate('/acknowledgements')}
        />
        <StatCard
          title="Pending Transfers" value={transferPending} loading={loading} delay={0.42}
          icon={<ArrowUpDown className="w-4 h-4" />} iconBg="bg-amber-500"
          subtitle="in-flight" onClick={() => navigate('/transfer-logs')}
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Claim Status Pie */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="card p-5 lg:col-span-1">
          <h2 className="section-title mb-4">Claims by Status</h2>
          {claimStatusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={claimStatusData} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={80} innerRadius={40} paddingAngle={2}>
                  {claimStatusData.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip formatter={(v, name) => [v, name]} />
                <Legend iconType="circle" iconSize={8} formatter={(value) => (
                  <span className="text-xs text-slate-600 dark:text-slate-400">{value}</span>
                )} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-60 flex items-center justify-center text-slate-400 text-sm">No claim data</div>
          )}
        </motion.div>

        {/* Monthly Claims Line */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="card p-5 lg:col-span-2">
          <h2 className="section-title mb-4">Claims Activity (Monthly)</h2>
          {monthlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="claimGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0d9488" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:stroke-slate-700" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Area type="monotone" dataKey="count" stroke="#0d9488" fill="url(#claimGrad)" strokeWidth={2} dot={{ r: 3, fill: '#0d9488' }} name="Claims" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-60 flex items-center justify-center text-slate-400 text-sm">Insufficient data</div>
          )}
        </motion.div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Batch Status Bar */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="card p-5">
          <h2 className="section-title mb-4">Submission Batches by Status</h2>
          {batchStatusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={batchStatusData} barCategoryGap="35%">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:stroke-slate-700" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" radius={[4,4,0,0]} name="Batches">
                  {batchStatusData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-slate-400 text-sm">No batch data</div>
          )}
        </motion.div>

        {/* Transfer Log Donut */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="card p-5">
          <h2 className="section-title mb-4">SFTP Transfer Outcomes</h2>
          <div className="flex items-center gap-6">
            <ResponsiveContainer width="50%" height={200}>
              <PieChart>
                <Pie
                  data={[
                    { name: 'Success', value: transferSuccess || 0, fill: '#10b981' },
                    { name: 'Failed',  value: transferFailed  || 0, fill: '#ef4444' },
                    { name: 'Pending', value: transferPending || 0, fill: '#f59e0b' },
                  ].filter(d => d.value > 0)}
                  dataKey="value" cx="50%" cy="50%" outerRadius={75} innerRadius={45} paddingAngle={3}
                >
                  <Cell fill="#10b981" />
                  <Cell fill="#ef4444" />
                  <Cell fill="#f59e0b" />
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-3">
              <div>
                <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{transferSuccess}</p>
                <p className="text-xs text-slate-500">Successful</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-red-500 tabular-nums">{transferFailed}</p>
                <p className="text-xs text-slate-500">Failed</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-amber-500 tabular-nums">{transferPending}</p>
                <p className="text-xs text-slate-500">Pending</p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Charts Row 3 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* EDI File Status */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="card p-5">
          <h2 className="section-title mb-4">EDI File Status</h2>
          {ediStatusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={ediStatusData} layout="vertical" barCategoryGap="30%">
                <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={80} />
                <Tooltip />
                <Bar dataKey="value" radius={[0,4,4,0]} name="Files">
                  {ediStatusData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-slate-400 text-sm">No EDI file data</div>
          )}
        </motion.div>

        {/* ACK Summary */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }} className="card p-5">
          <h2 className="section-title mb-4">999 Acknowledgements</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={[
              { name: 'Accepted', value: ackAccepted, fill: '#10b981' },
              { name: 'Rejected', value: ackRejected, fill: '#ef4444' },
              { name: 'Partial',  value: acks.filter(a => a.status === 'PARTIAL').length, fill: '#f59e0b' },
            ].filter(d => d.value > 0)} barCategoryGap="40%">
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" radius={[4,4,0,0]}>
                {[{ fill: '#10b981' }, { fill: '#ef4444' }, { fill: '#f59e0b' }].map((e, i) => <Cell key={i} fill={e.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* SFTP Overview */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="card p-5">
          <h2 className="section-title mb-4">SFTP Environments</h2>
          <div className="space-y-3 mt-2">
            <div className="flex items-center justify-between p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50">
              <div>
                <p className="text-sm font-semibold text-blue-700 dark:text-blue-400">TEST</p>
                <p className="text-xs text-blue-500">Non-production</p>
              </div>
              <p className="text-3xl font-bold text-blue-600 dark:text-blue-400 tabular-nums">{sftpTest}</p>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-100 dark:border-red-900/50">
              <div>
                <p className="text-sm font-semibold text-red-700 dark:text-red-400">PRODUCTION</p>
                <p className="text-xs text-red-500">Live billing</p>
              </div>
              <p className="text-3xl font-bold text-red-600 dark:text-red-400 tabular-nums">{sftpProd}</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Recent Claims Table */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }} className="card">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-700">
          <h2 className="section-title">Recent Claims</h2>
          <button onClick={() => navigate('/claims')} className="btn-ghost text-xs">View all →</button>
        </div>
        {recentClaims.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-800/50">
                <tr>
                  <th className="table-th">Claim #</th>
                  <th className="table-th">Trip</th>
                  <th className="table-th">Total Charge</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentClaims.map((c, i) => {
                  const s = claimStatusBadge(c.status)
                  return (
                    <motion.tr
                      key={c.id}
                      initial={{ opacity: 0, x: -4 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.04 }}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                      onClick={() => navigate('/claims')}
                    >
                      <td className="table-td font-mono text-xs">{c.claim_number ?? `#${c.id}`}</td>
                      <td className="table-td text-slate-500">{c.trip_label ?? `Trip ${c.trip}`}</td>
                      <td className="table-td font-medium">{formatCurrency(c.total_charge)}</td>
                      <td className="table-td"><StatusBadge variant={s.variant} label={s.label} dot /></td>
                      <td className="table-td text-slate-500 text-xs">{formatDate(c.created_at)}</td>
                    </motion.tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-10 text-center text-slate-400 text-sm">No claims yet</div>
        )}
      </motion.div>
    </div>
  )
}
