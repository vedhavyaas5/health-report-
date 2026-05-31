import { Link } from 'react-router-dom'
import { FileText, CheckCircle, AlertCircle, Loader2, ChevronRight } from 'lucide-react'

const STATUS_ICON = {
  processing: <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />,
  done:       <CheckCircle className="w-4 h-4 text-green-500" />,
  error:      <AlertCircle className="w-4 h-4 text-red-500" />,
}

export default function ReportCard({ report }) {
  const abnormal = report.test_results?.filter(t => t.status !== 'NORMAL') || []
  const critical = report.test_results?.filter(t => t.severity === 'CRITICAL' || t.severity === 'SEVERE') || []

  const date = new Date(report.uploaded_at).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  })

  return (
    <Link
      to={`/reports/${report.id}`}
      className="card hover:shadow-md hover:border-brand-200 dark:hover:border-brand-700 transition-all group block"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-brand-50 dark:bg-brand-900/30 flex items-center justify-center flex-shrink-0">
            <FileText className="w-5 h-5 text-brand-500" />
          </div>
          <div className="min-w-0">
            <p className="font-medium text-slate-900 dark:text-slate-100 truncate text-sm">
              {report.original_name || report.filename}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {report.lab_name || 'Lab Report'} · {date}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {STATUS_ICON[report.status] || STATUS_ICON.processing}
          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-brand-500 transition-colors" />
        </div>
      </div>

      {report.status === 'done' && report.test_results?.length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex items-center gap-3 flex-wrap">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {report.test_results.length} tests
          </span>
          {abnormal.length > 0 && (
            <span className="text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/30 px-2 py-0.5 rounded-full">
              {abnormal.length} abnormal
            </span>
          )}
          {critical.length > 0 && (
            <span className="text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-900/30 px-2 py-0.5 rounded-full">
              {critical.length} critical
            </span>
          )}
        </div>
      )}

      {report.status === 'processing' && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/60">
          <p className="text-xs text-blue-600 dark:text-blue-400">AI agents are analyzing your report…</p>
        </div>
      )}

      {report.status === 'error' && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/60">
          <p className="text-xs text-red-600 dark:text-red-400">Processing failed. Please try re-uploading.</p>
        </div>
      )}
    </Link>
  )
}
