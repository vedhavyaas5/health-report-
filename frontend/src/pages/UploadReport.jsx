import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { reportsAPI } from '../api/api'
import { Upload, FileText, X, CheckCircle, Loader2, AlertCircle } from 'lucide-react'
import Disclaimer from '../components/Disclaimer'

const ALLOWED = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg']
const MAX_MB = 20

export default function UploadReport() {
  const navigate = useNavigate()
  const inputRef = useRef(null)
  const [file, setFile] = useState(null)
  const [dragOver, setDragOver] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const validate = (f) => {
    if (!ALLOWED.includes(f.type)) {
      setError('Only PDF, JPG, and PNG files are allowed.')
      return false
    }
    if (f.size > MAX_MB * 1024 * 1024) {
      setError(`File is too large. Maximum size is ${MAX_MB} MB.`)
      return false
    }
    return true
  }

  const handleFile = (f) => {
    setError('')
    if (validate(f)) setFile(f)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }

  const handleUpload = async () => {
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const fd = new FormData()
      fd.append('file', file)
      const { data } = await reportsAPI.upload(fd)
      setSuccess(true)
      setTimeout(() => navigate(`/reports/${data.id}`), 1500)
    } catch (err) {
      setError(err.response?.data?.detail || 'Upload failed. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  const formatSize = (bytes) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Upload Lab Report</h1>
        <p className="text-sm text-slate-500 mt-1">
          Upload a PDF or image of your lab report. Our AI agents will analyze it automatically.
        </p>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => !file && inputRef.current?.click()}
        className={`
          border-2 border-dashed rounded-xl p-10 text-center transition-all cursor-pointer
          ${dragOver ? 'border-brand-400 bg-brand-50' : 'border-slate-300 hover:border-brand-300 hover:bg-slate-50'}
          ${file ? 'cursor-default' : ''}
        `}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          className="hidden"
          onChange={e => e.target.files[0] && handleFile(e.target.files[0])}
        />

        {success ? (
          <div className="flex flex-col items-center gap-3">
            <CheckCircle className="w-12 h-12 text-green-500" />
            <p className="font-medium text-green-700">Upload successful!</p>
            <p className="text-sm text-slate-500">Redirecting to report…</p>
          </div>
        ) : file ? (
          <div className="flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-xl bg-brand-50 flex items-center justify-center">
              <FileText className="w-7 h-7 text-brand-500" />
            </div>
            <div>
              <p className="font-medium text-slate-900">{file.name}</p>
              <p className="text-sm text-slate-500">{formatSize(file.size)}</p>
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); setFile(null); setError('') }}
              className="flex items-center gap-1 text-sm text-red-500 hover:text-red-700"
            >
              <X className="w-4 h-4" /> Remove
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-xl bg-slate-100 flex items-center justify-center">
              <Upload className="w-7 h-7 text-slate-400" />
            </div>
            <div>
              <p className="font-medium text-slate-700">Drop your report here</p>
              <p className="text-sm text-slate-500 mt-1">or click to browse</p>
            </div>
            <p className="text-xs text-slate-400">PDF, JPG, PNG · Max {MAX_MB} MB</p>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {error}
        </div>
      )}

      {file && !success && (
        <button
          onClick={handleUpload}
          disabled={uploading}
          className="w-full btn-primary justify-center py-3 text-base"
        >
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          {uploading ? 'Uploading & analyzing…' : 'Upload & Analyze'}
        </button>
      )}

      {/* What happens next */}
      <div className="card">
        <h3 className="font-medium text-slate-900 mb-3">What happens after upload?</h3>
        <div className="space-y-3">
          {[
            { step: '1', label: 'Report Parser Agent', desc: 'Extracts test names, values, units, and reference ranges' },
            { step: '2', label: 'Abnormality Detector', desc: 'Classifies each result as Normal, Low, High, or Critical' },
            { step: '3', label: 'Medical Explainer', desc: 'Generates simple, patient-friendly explanations' },
            { step: '4', label: 'Trend Analyzer', desc: 'Compares with your previous reports to identify trends' },
          ].map(({ step, label, desc }) => (
            <div key={step} className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-brand-100 text-brand-600 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                {step}
              </div>
              <div>
                <p className="text-sm font-medium text-slate-800">{label}</p>
                <p className="text-xs text-slate-500">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Disclaimer />
    </div>
  )
}
