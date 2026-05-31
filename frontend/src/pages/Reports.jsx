import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { reportsAPI } from '../api/api'
import ReportCard from '../components/ReportCard'
import LoadingSpinner from '../components/LoadingSpinner'
import ErrorMessage from '../components/ErrorMessage'
import { Upload, FileText, Trash2, X } from 'lucide-react'

function DeleteConfirmModal({ report, onConfirm, onCancel, isDeleting }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-sm p-6 border border-slate-200 dark:border-slate-700">
        <div className="flex items-start justify-between mb-4">
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">Delete Report</h3>
          <button onClick={onCancel} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-1">Are you sure you want to delete:</p>
        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-4 truncate">
          {report.original_name || report.filename}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
          This will permanently remove the report and all associated AI analysis. This cannot be undone.
        </p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="btn-ghost flex-1 justify-center" disabled={isDeleting}>
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isDeleting}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors disabled:opacity-50"
          >
            {isDeleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Reports() {
  const queryClient = useQueryClient()
  const [deleteTarget, setDeleteTarget] = useState(null)

  const { data: reports, isLoading, isError, refetch } = useQuery({
    queryKey: ['reports'],
    queryFn: () => reportsAPI.list().then(r => r.data),
    // React Query v5: refetchInterval receives { data, state } object
    refetchInterval: ({ data }) => {
      const hasProcessing = Array.isArray(data) && data.some(r => r.status === 'processing')
      return hasProcessing ? 5000 : false
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => reportsAPI.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      setDeleteTarget(null)
    },
  })

  return (
    <div className="max-w-3xl mx-auto space-y-6 fade-in">
      {deleteTarget && (
        <DeleteConfirmModal
          report={deleteTarget}
          onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
          onCancel={() => setDeleteTarget(null)}
          isDeleting={deleteMutation.isPending}
        />
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">My Reports</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {reports?.length ?? 0} report{reports?.length !== 1 ? 's' : ''} uploaded
          </p>
        </div>
        <Link to="/upload" className="btn-primary">
          <Upload className="w-4 h-4" />
          Upload
        </Link>
      </div>

      {isLoading && <LoadingSpinner text="Loading reports…" />}
      {isError && <ErrorMessage message="Failed to load reports. Make sure the backend is running." onRetry={refetch} />}

      {!isLoading && !isError && reports?.length === 0 && (
        <div className="card text-center py-16">
          <FileText className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
          <p className="font-medium text-slate-700 dark:text-slate-200">No reports yet</p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-5">
            Upload your first lab report to get AI-powered insights
          </p>
          <Link to="/upload" className="btn-primary">
            <Upload className="w-4 h-4" />
            Upload Report
          </Link>
        </div>
      )}

      {reports && reports.length > 0 && (
        <div className="space-y-3">
          {reports.map(r => (
            <div key={r.id} className="relative group">
              <ReportCard report={r} />
              <button
                onClick={(e) => { e.preventDefault(); setDeleteTarget(r) }}
                className="absolute top-3 right-10 p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 opacity-0 group-hover:opacity-100 transition-all"
                title="Delete report"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
