import { useQuery } from '@tanstack/react-query'
import { dashboardAPI } from '../api/api'
import { useAuth } from '../context/AuthContext'
import LoadingSpinner from '../components/LoadingSpinner'
import { Navigate } from 'react-router-dom'
import { Users, FileText, CheckCircle, AlertTriangle, ShieldCheck } from 'lucide-react'

function StatCard({ icon: Icon, label, value, color = 'blue' }) {
  const colors = {
    blue:  'bg-brand-50 text-brand-600',
    green: 'bg-green-50 text-green-600',
    amber: 'bg-amber-50 text-amber-600',
    red:   'bg-red-50 text-red-600',
  }
  return (
    <div className="card flex items-start gap-4">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${colors[color]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-2xl font-bold text-slate-900">{value ?? '—'}</p>
        <p className="text-sm text-slate-500">{label}</p>
      </div>
    </div>
  )
}

export default function AdminDashboard() {
  const { user } = useAuth()

  if (user?.role !== 'admin') return <Navigate to="/" replace />

  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => dashboardAPI.admin().then(r => r.data),
  })

  if (isLoading) return <LoadingSpinner text="Loading admin data…" />

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-brand-500 flex items-center justify-center">
          <ShieldCheck className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Admin Dashboard</h1>
          <p className="text-sm text-slate-500">System-wide statistics</p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Users}       label="Total Users"       value={data?.total_users}       color="blue" />
        <StatCard icon={FileText}    label="Total Reports"     value={data?.total_reports}     color="green" />
        <StatCard icon={CheckCircle} label="Processed Reports" value={data?.processed_reports} color="green" />
        <StatCard
          icon={AlertTriangle}
          label="Pending"
          value={(data?.total_reports ?? 0) - (data?.processed_reports ?? 0)}
          color="amber"
        />
      </div>

      {data?.most_common_abnormalities?.length > 0 && (
        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-4">Most Common Abnormalities</h2>
          <div className="space-y-2">
            {data.most_common_abnormalities.map((item, i) => (
              <div key={item.test_name} className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-600 text-xs font-bold flex items-center justify-center flex-shrink-0">
                  {i + 1}
                </span>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-slate-800">{item.test_name}</span>
                    <span className="text-sm text-slate-500">{item.count} cases</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-brand-400 rounded-full"
                      style={{
                        width: `${Math.min(100, (item.count / (data.most_common_abnormalities[0]?.count || 1)) * 100)}%`
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
