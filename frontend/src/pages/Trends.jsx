import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { reportsAPI } from '../api/api'
import LoadingSpinner from '../components/LoadingSpinner'
import ErrorMessage from '../components/ErrorMessage'
import Disclaimer from '../components/Disclaimer'
import { TrendBadge } from '../components/StatusBadge'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine
} from 'recharts'
import { TrendingUp, FileText } from 'lucide-react'
import { Link } from 'react-router-dom'

function TrendChart({ points, testName }) {
  if (!points || points.length < 2) {
    return (
      <div className="flex items-center justify-center h-32 text-sm text-slate-400">
        Need at least 2 reports to show trend
      </div>
    )
  }

  const data = points.map(p => ({
    date: p.report_date,
    value: p.value,
  }))

  return (
    <ResponsiveContainer width="100%" height={160}>
      <LineChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
        <XAxis dataKey="date" tick={{ fontSize: 10 }} />
        <YAxis tick={{ fontSize: 10 }} />
        <Tooltip
          contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}
          formatter={(v) => [v, testName]}
        />
        <Line
          type="monotone"
          dataKey="value"
          stroke="#1a6bcc"
          strokeWidth={2}
          dot={{ r: 4, fill: '#1a6bcc' }}
          activeDot={{ r: 6 }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

export default function Trends() {
  const [selectedReport, setSelectedReport] = useState(null)

  const { data: reports, isLoading: reportsLoading } = useQuery({
    queryKey: ['reports'],
    queryFn: () => reportsAPI.list().then(r => r.data),
  })

  const doneReports = reports?.filter(r => r.status === 'done') || []
  const reportId = selectedReport || doneReports[0]?.id

  const { data: trends, isLoading: trendsLoading, isError } = useQuery({
    queryKey: ['trends', reportId],
    queryFn: () => reportsAPI.trends(reportId).then(r => r.data),
    enabled: !!reportId,
  })

  if (reportsLoading) return <LoadingSpinner text="Loading reports…" />

  if (doneReports.length === 0) {
    return (
      <div className="max-w-3xl mx-auto">
        <div className="card text-center py-16">
          <TrendingUp className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <p className="font-medium text-slate-700">No trend data yet</p>
          <p className="text-sm text-slate-500 mt-1 mb-5">
            Upload and process at least one report to see trends
          </p>
          <Link to="/upload" className="btn-primary">Upload Report</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Health Trends</h1>
        <p className="text-sm text-slate-500 mt-0.5">Track how your values change across reports</p>
      </div>

      {/* Report selector */}
      <div className="card">
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Select Report
        </label>
        <select
          value={reportId || ''}
          onChange={e => setSelectedReport(Number(e.target.value))}
          className="w-full sm:w-auto px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
        >
          {doneReports.map(r => (
            <option key={r.id} value={r.id}>
              {r.original_name || r.filename} — {new Date(r.uploaded_at).toLocaleDateString()}
            </option>
          ))}
        </select>
      </div>

      {trendsLoading && <LoadingSpinner text="Loading trends…" />}
      {isError && <ErrorMessage message="Failed to load trend data." />}

      {trends && trends.length === 0 && (
        <div className="card text-center py-10">
          <FileText className="w-8 h-8 text-slate-300 mx-auto mb-3" />
          <p className="text-sm text-slate-500">No test results found for this report.</p>
        </div>
      )}

      {trends && trends.length > 0 && (
        <>
          {/* Summary row */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Improving', key: 'improving', color: 'text-green-700 bg-green-50' },
              { label: 'Stable',    key: 'stable',    color: 'text-slate-700 bg-slate-50' },
              { label: 'Worsening', key: 'worsening', color: 'text-red-700 bg-red-50' },
            ].map(({ label, key, color }) => (
              <div key={key} className={`rounded-xl p-4 text-center ${color}`}>
                <p className="text-2xl font-bold">
                  {trends.filter(t => t.trend === key).length}
                </p>
                <p className="text-sm font-medium">{label}</p>
              </div>
            ))}
          </div>

          {/* Charts grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {trends.map(t => (
              <div key={t.test_name} className="card">
                <div className="flex items-center justify-between mb-3">
                  <p className="font-medium text-slate-900 text-sm">{t.test_name}</p>
                  <div className="flex items-center gap-2">
                    {t.pct_change != null && (
                      <span className={`text-xs font-medium ${
                        t.pct_change > 0 ? 'text-red-600' : t.pct_change < 0 ? 'text-green-600' : 'text-slate-500'
                      }`}>
                        {t.pct_change > 0 ? '+' : ''}{t.pct_change}%
                      </span>
                    )}
                    <TrendBadge trend={t.trend} />
                  </div>
                </div>
                <TrendChart points={t.points} testName={t.test_name} />
              </div>
            ))}
          </div>
        </>
      )}

      <Disclaimer />
    </div>
  )
}
