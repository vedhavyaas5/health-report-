import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { dashboardAPI, reportsAPI } from '../api/api'
import { useAuth } from '../context/AuthContext'
import LoadingSpinner from '../components/LoadingSpinner'
import ReportCard from '../components/ReportCard'
import Disclaimer from '../components/Disclaimer'
import {
  FileText, AlertTriangle, TrendingUp, Upload,
  Activity, ChevronRight, CheckCircle, Zap,
  Heart, Shield, Target, ArrowUpRight, ArrowDownRight
} from 'lucide-react'
import {
  RadialBarChart, RadialBar, ResponsiveContainer, PieChart, Pie, Cell, Tooltip
} from 'recharts'

function HealthScoreRing({ score }) {
  const color = score >= 80 ? '#16a34a' : score >= 60 ? '#d97706' : '#dc2626'
  const label = score >= 80 ? 'Excellent' : score >= 60 ? 'Fair' : 'Needs Attention'
  const data = [{ value: score, fill: color }, { value: 100 - score, fill: '#f1f5f9' }]

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative w-28 h-28">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} cx="50%" cy="50%" innerRadius={38} outerRadius={52}
              startAngle={90} endAngle={-270} dataKey="value" strokeWidth={0}>
              {data.map((_, i) => <Cell key={i} fill={data[i].fill} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-slate-900" style={{ color }}>{score}</span>
          <span className="text-[10px] text-slate-500 font-medium">/100</span>
        </div>
      </div>
      <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
        style={{ background: color + '20', color }}>{label}</span>
    </div>
  )
}

function StatCard({ icon: Icon, label, value, color, delta, sub }) {
  const styles = {
    blue:  { bg: 'bg-brand-50', text: 'text-brand-600', border: 'border-brand-100' },
    green: { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-100' },
    amber: { bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-amber-100' },
    red:   { bg: 'bg-red-50', text: 'text-red-600', border: 'border-red-100' },
  }
  const s = styles[color] || styles.blue

  return (
    <div className={`card border ${s.border} hover:shadow-md transition-all`}>
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.bg}`}>
          <Icon className={`w-5 h-5 ${s.text}`} />
        </div>
        {delta !== undefined && (
          <span className={`flex items-center text-xs font-medium ${delta >= 0 ? 'text-red-500' : 'text-emerald-500'}`}>
            {delta >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
            {Math.abs(delta)}%
          </span>
        )}
      </div>
      <div className="mt-3">
        <p className="text-2xl font-bold text-slate-900">{value ?? '—'}</p>
        <p className="text-sm text-slate-500 mt-0.5">{label}</p>
        {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

function RiskBar({ label, level }) {
  const levels = { Low: { w: '25%', color: 'bg-emerald-400' }, Medium: { w: '55%', color: 'bg-amber-400' }, High: { w: '80%', color: 'bg-red-400' }, Critical: { w: '100%', color: 'bg-red-600' } }
  const s = levels[level] || levels.Low
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-slate-600 w-24 flex-shrink-0">{label}</span>
      <div className="flex-1 progress">
        <div className={`progress-fill ${s.color}`} style={{ width: s.w }} />
      </div>
      <span className="text-xs font-medium text-slate-700 w-16 text-right">{level}</span>
    </div>
  )
}

function computeHealthScore(dash) {
  if (!dash || dash.total_reports === 0) return null
  const abnormal = dash.abnormal_count || 0
  const critical = dash.critical_count || 0
  const total = Math.max(dash.latest_report?.test_results?.length || 10, 1)
  const penaltyAbnormal = (abnormal / total) * 40
  const penaltyCritical = critical * 10
  return Math.max(0, Math.min(100, Math.round(100 - penaltyAbnormal - penaltyCritical)))
}

export default function Dashboard() {
  const { user } = useAuth()

  const { data: dash, isLoading: dashLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => dashboardAPI.get().then(r => r.data),
  })

  const { data: reports, isLoading: reportsLoading } = useQuery({
    queryKey: ['reports'],
    queryFn: () => reportsAPI.list().then(r => r.data),
    refetchInterval: ({ data }) => {
      const hasProcessing = Array.isArray(data) && data.some(r => r.status === 'processing')
      return hasProcessing ? 5000 : false
    },
  })

  const recentReports = reports?.slice(0, 3) || []
  const healthScore = computeHealthScore(dash)

  const latestTests = dash?.latest_report?.test_results || []
  const abnormal = latestTests.filter(t => t.status !== 'NORMAL')
  const critical = latestTests.filter(t => t.severity === 'CRITICAL' || t.severity === 'SEVERE')

  return (
    <div className="max-w-6xl mx-auto space-y-6 fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">Here's your health overview</p>
        </div>
        <div className="flex gap-2">
          <Link to="/trends" className="btn-ghost">
            <TrendingUp className="w-4 h-4" />
            View Trends
          </Link>
          <Link to="/upload" className="btn-primary">
            <Upload className="w-4 h-4" />
            Upload Report
          </Link>
        </div>
      </div>

      {dashLoading ? <LoadingSpinner text="Loading dashboard…" /> : (
        <>
          {/* Top row: score + stats */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            {/* Health Score */}
            {healthScore !== null && (
              <div className="card col-span-1 flex flex-col items-center justify-center gap-3 py-6">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
                  <Heart className="w-4 h-4 text-red-400" />
                  Health Score
                </div>
                <HealthScoreRing score={healthScore} />
                <p className="text-xs text-slate-400 text-center leading-relaxed">
                  Based on your latest<br />lab report results
                </p>
              </div>
            )}

            {/* Stat grid */}
            <div className={`grid grid-cols-2 gap-3 ${healthScore !== null ? 'col-span-4' : 'col-span-5'}`}>
              <StatCard icon={FileText}    label="Total Reports"    value={dash?.total_reports ?? 0}   color="blue" />
              <StatCard icon={AlertTriangle} label="Abnormal Values" value={dash?.abnormal_count ?? 0} color="amber" sub="Latest report" />
              <StatCard icon={Zap}         label="Critical Flags"   value={dash?.critical_count ?? 0}  color="red" sub="Needs attention" />
              <StatCard icon={CheckCircle} label="Normal Values"
                value={(latestTests.length - abnormal.length) || 0} color="green" sub="Latest report" />
            </div>
          </div>

          {/* Risk overview */}
          {latestTests.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="card">
                <div className="flex items-center gap-2 mb-4">
                  <Shield className="w-4 h-4 text-brand-500" />
                  <h2 className="font-semibold text-slate-900 text-sm">Risk Overview</h2>
                </div>
                <div className="space-y-3">
                  <RiskBar label="Metabolic" level={critical.length > 0 ? 'Critical' : abnormal.length > 3 ? 'High' : abnormal.length > 1 ? 'Medium' : 'Low'} />
                  <RiskBar label="Cardiovascular" level={
                    latestTests.some(t => ['Cholesterol','LDL','Triglycerides'].includes(t.test_name) && t.status !== 'NORMAL') ? 'Medium' : 'Low'
                  } />
                  <RiskBar label="Nutritional" level={
                    latestTests.some(t => ['Vitamin D','Vitamin B12','Iron','Hemoglobin'].includes(t.test_name) && t.status !== 'NORMAL') ? 'Medium' : 'Low'
                  } />
                  <RiskBar label="Hormonal" level={
                    latestTests.some(t => ['TSH'].includes(t.test_name) && t.status !== 'NORMAL') ? 'Medium' : 'Low'
                  } />
                </div>
              </div>

              {/* Abnormal values quick list */}
              <div className="card">
                <div className="flex items-center gap-2 mb-4">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  <h2 className="font-semibold text-slate-900 text-sm">Flagged Values</h2>
                  {abnormal.length > 0 && <span className="ml-auto text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">{abnormal.length}</span>}
                </div>
                {abnormal.length === 0 ? (
                  <div className="text-center py-6">
                    <CheckCircle className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                    <p className="text-sm text-slate-500">All values normal 🎉</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {abnormal.slice(0, 6).map(t => (
                      <div key={t.id} className="flex items-center justify-between py-1.5 border-b border-slate-50 last:border-0">
                        <div>
                          <p className="text-sm font-medium text-slate-800">{t.test_name}</p>
                          <p className="text-xs text-slate-500">{t.value} {t.unit}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className={`badge-${t.status.toLowerCase()}`}>{t.status}</span>
                        </div>
                      </div>
                    ))}
                    {abnormal.length > 6 && (
                      <p className="text-xs text-brand-600 text-center pt-1">+{abnormal.length - 6} more</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { to: '/upload',  icon: Upload,    label: 'Upload New Report', desc: 'PDF, JPG, or PNG', color: 'text-brand-500', bg: 'bg-brand-50' },
          { to: '/reports', icon: FileText,  label: 'View All Reports',  desc: 'History & details', color: 'text-emerald-500', bg: 'bg-emerald-50' },
          { to: '/trends',  icon: TrendingUp,label: 'Health Trends',     desc: 'Track over time', color: 'text-amber-500', bg: 'bg-amber-50' },
        ].map(({ to, icon: Icon, label, desc, color, bg }) => (
          <Link key={to} to={to}
            className="card hover:shadow-md hover:border-brand-200 transition-all group flex items-center gap-4">
            <div className={`w-11 h-11 rounded-xl ${bg} flex items-center justify-center flex-shrink-0`}>
              <Icon className={`w-5 h-5 ${color}`} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-slate-900 text-sm">{label}</p>
              <p className="text-xs text-slate-500 mt-0.5">{desc}</p>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-brand-500 group-hover:translate-x-0.5 transition-all" />
          </Link>
        ))}
      </div>

      {/* Recent reports */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-slate-900">Recent Reports</h2>
          <Link to="/reports" className="text-sm text-brand-600 hover:underline font-medium">
            View all →
          </Link>
        </div>

        {reportsLoading ? <LoadingSpinner text="Loading reports…" /> :
         recentReports.length === 0 ? (
          <div className="card text-center py-12 border-dashed border-slate-300 bg-slate-50/50">
            <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <FileText className="w-8 h-8 text-slate-300" />
            </div>
            <p className="font-semibold text-slate-700">No reports yet</p>
            <p className="text-sm text-slate-500 mt-1 mb-5">Upload your first lab report to get AI-powered insights</p>
            <Link to="/upload" className="btn-primary mx-auto">
              <Upload className="w-4 h-4" />
              Upload Report
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {recentReports.map(r => <ReportCard key={r.id} report={r} />)}
          </div>
        )}
      </div>

      <Disclaimer />
    </div>
  )
}
