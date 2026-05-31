import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { reportsAPI } from '../api/api'
import LoadingSpinner from '../components/LoadingSpinner'
import ErrorMessage from '../components/ErrorMessage'
import Disclaimer from '../components/Disclaimer'
import { StatusBadge, SeverityBadge } from '../components/StatusBadge'
import {
  ArrowLeft, FileText, Calendar, Building2,
  AlertTriangle, CheckCircle, MessageSquare, Loader2,
  Printer, Download, ChevronDown, ChevronUp,
  Send, Bot, User as UserIcon, Sparkles
} from 'lucide-react'
import { useState, useRef, useEffect } from 'react'

// ── Value Bar ─────────────────────────────────────────────────────────────────
function ValueBar({ value, min, max, status }) {
  const range = max - min || 1
  const clampedVal = Math.min(Math.max(value, min - range * 0.5), max + range * 0.5)
  const pct = ((clampedVal - (min - range * 0.5)) / (range * 2)) * 100
  const barColor = status === 'NORMAL'   ? '#16a34a'
                 : status === 'HIGH'     ? '#d97706'
                 : status === 'CRITICAL' ? '#dc2626' : '#2563eb'
  return (
    <div className="mt-2">
      <div className="relative h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
        <div className="absolute inset-0 flex">
          <div className="bg-slate-200/50 dark:bg-slate-600/30" style={{ width: '25%' }} />
          <div className="bg-emerald-100 dark:bg-emerald-900/40" style={{ width: '50%' }} />
          <div className="bg-slate-200/50 dark:bg-slate-600/30" style={{ width: '25%' }} />
        </div>
        <div
          className="absolute top-0 w-3 h-3 rounded-full -translate-y-px -translate-x-1/2 border-2 border-white dark:border-slate-900 shadow"
          style={{ left: `${Math.min(96, Math.max(4, pct))}%`, backgroundColor: barColor }}
        />
      </div>
      <div className="flex justify-between text-[10px] text-slate-400 mt-1 px-0.5">
        <span>Low &lt; {min}</span>
        <span className="text-emerald-600 dark:text-emerald-400 font-medium">Normal {min}–{max}</span>
        <span>&gt; {max} High</span>
      </div>
    </div>
  )
}

// ── Summary Panel ─────────────────────────────────────────────────────────────
function SummaryPanel({ reportId }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['summary', reportId],
    queryFn: () => reportsAPI.summary(reportId).then(r => r.data),
    retry: false,
  })
  if (isLoading) return <LoadingSpinner text="Generating AI summary…" />
  if (isError) return (
    <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg text-sm text-slate-500 text-center">
      Summary not available yet. Try refreshing in a moment.
    </div>
  )
  return (
    <div className="space-y-4">
      <div className="p-4 bg-gradient-to-br from-brand-50 to-blue-50 dark:from-brand-900/20 dark:to-blue-900/20 border border-brand-100 dark:border-brand-800 rounded-xl">
        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{data.overall}</p>
      </div>
      <div className="grid grid-cols-3 gap-3 text-center">
        {[
          { n: data.normal_count,   label: 'Normal',   cls: 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800' },
          { n: data.abnormal_count, label: 'Abnormal', cls: 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800' },
          { n: data.critical_count, label: 'Critical', cls: 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800' },
        ].map(({ n, label, cls }) => (
          <div key={label} className={`rounded-xl p-3 ${cls}`}>
            <p className="text-2xl font-bold">{n}</p>
            <p className="text-xs font-medium">{label}</p>
          </div>
        ))}
      </div>
      {data.key_findings?.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-2">Key Findings</p>
          <ul className="space-y-1.5">
            {data.key_findings.map((f, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300 bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800 rounded-lg px-3 py-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />
                {f}
              </li>
            ))}
          </ul>
        </div>
      )}
      {(data.worsening?.length > 0 || data.improving?.length > 0) && (
        <div className="grid grid-cols-2 gap-3">
          {data.improving?.length > 0 && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800 rounded-lg">
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1.5">↑ Improving</p>
              {data.improving.map(n => <p key={n} className="text-xs text-emerald-600 dark:text-emerald-300 py-0.5">{n}</p>)}
            </div>
          )}
          {data.worsening?.length > 0 && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800 rounded-lg">
              <p className="text-xs font-semibold text-red-700 dark:text-red-400 mb-1.5">↓ Worsening</p>
              {data.worsening.map(n => <p key={n} className="text-xs text-red-600 dark:text-red-300 py-0.5">{n}</p>)}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ── Doctor Q&A Panel ──────────────────────────────────────────────────────────
function DoctorQuestionsPanel({ reportId }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['doctor-questions', reportId],
    queryFn: () => reportsAPI.doctorQuestions(reportId).then(r => r.data),
    retry: false,
  })
  if (isLoading) return <LoadingSpinner text="Generating questions…" />
  if (isError) return null
  return (
    <ul className="space-y-2.5">
      {data.questions?.map((q, i) => (
        <li key={i} className="flex items-start gap-3 p-3.5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl hover:border-brand-200 dark:hover:border-brand-700 hover:bg-brand-50/30 dark:hover:bg-brand-900/20 transition-colors">
          <span className="w-6 h-6 rounded-full bg-brand-100 dark:bg-brand-900/50 text-brand-600 dark:text-brand-400 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
            {i + 1}
          </span>
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{q}</p>
        </li>
      ))}
    </ul>
  )
}

// ── AI Chat Panel ─────────────────────────────────────────────────────────────
function ChatPanel({ reportId }) {
  const [messages, setMessages] = useState([
    { role: 'ai', text: 'Hi! I can answer questions about this specific lab report. What would you like to know?' }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async () => {
    const msg = input.trim()
    if (!msg || loading) return
    setInput('')
    setMessages(m => [...m, { role: 'user', text: msg }])
    setLoading(true)
    try {
      const { data } = await reportsAPI.chat(reportId, msg)
      setMessages(m => [...m, { role: 'ai', text: data.reply }])
    } catch {
      setMessages(m => [...m, { role: 'ai', text: "Sorry, I couldn't connect to the AI right now. Please try again." }])
    } finally {
      setLoading(false)
    }
  }

  const suggestions = [
    'What does my hemoglobin level mean?',
    'Which values should I be worried about?',
    'Is my cholesterol in a healthy range?',
  ]

  return (
    <div className="flex flex-col h-[420px]">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-3 pb-2 pr-1">
        {messages.map((m, i) => (
          <div key={i} className={`flex items-end gap-2 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${
              m.role === 'ai'
                ? 'bg-brand-100 dark:bg-brand-900/50 text-brand-600 dark:text-brand-400'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
            }`}>
              {m.role === 'ai' ? <Bot className="w-4 h-4" /> : <UserIcon className="w-4 h-4" />}
            </div>
            <div className={m.role === 'user' ? 'chat-user' : 'chat-ai'}>
              {m.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex items-end gap-2">
            <div className="w-7 h-7 rounded-full bg-brand-100 dark:bg-brand-900/50 flex items-center justify-center">
              <Bot className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            </div>
            <div className="chat-ai flex items-center gap-1.5">
              <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick suggestions */}
      {messages.length <= 1 && (
        <div className="flex flex-wrap gap-2 py-2">
          {suggestions.map(s => (
            <button key={s}
              onClick={() => { setInput(s) }}
              className="text-xs px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full hover:bg-brand-50 dark:hover:bg-brand-900/30 hover:text-brand-600 dark:hover:text-brand-400 transition-colors border border-slate-200 dark:border-slate-700">
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="flex gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && send()}
          placeholder="Ask about your results…"
          className="flex-1 input text-sm py-2"
          disabled={loading}
        />
        <button
          onClick={send}
          disabled={!input.trim() || loading}
          className="btn-primary px-3 py-2 disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
      <p className="text-[10px] text-slate-400 dark:text-slate-500 text-center mt-2">
        AI answers are informational only. Always consult your doctor.
      </p>
    </div>
  )
}

// ── Export CSV ────────────────────────────────────────────────────────────────
function exportCSV(report) {
  const rows = [
    ['Test Name', 'Value', 'Unit', 'Ref Min', 'Ref Max', 'Status', 'Severity'],
    ...(report.test_results || []).map(t => [
      t.test_name, t.value, t.unit || '', t.reference_min ?? '', t.reference_max ?? '', t.status, t.severity
    ])
  ]
  const csv = rows.map(r => r.join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${report.original_name || report.filename}_results.csv`
  a.click()
  URL.revokeObjectURL(url)
}

// ── Test Result Row ───────────────────────────────────────────────────────────
function TestResultRow({ t }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border border-slate-100 dark:border-slate-700 rounded-xl overflow-hidden">
      <div
        className="flex items-center p-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors gap-3"
        onClick={() => setOpen(o => !o)}
      >
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm text-slate-900 dark:text-slate-100">{t.test_name}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t.value} {t.unit}
            {t.reference_min != null && ` · ref: ${t.reference_min}–${t.reference_max}`}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <StatusBadge status={t.status} />
          <SeverityBadge severity={t.severity} />
          {open ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </div>
      </div>
      {open && (
        <div className="px-4 pb-4 border-t border-slate-50 dark:border-slate-700/50 bg-slate-50/50 dark:bg-slate-800/30">
          {t.reference_min != null && t.reference_max != null && (
            <ValueBar value={t.value} min={t.reference_min} max={t.reference_max} status={t.status} />
          )}
          {t.explanation && (
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-3 leading-relaxed bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-lg p-3">
              💬 {t.explanation}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function ReportDetail() {
  const { id } = useParams()
  const [activeTab, setActiveTab] = useState('results')

  const { data: report, isLoading, isError, refetch } = useQuery({
    queryKey: ['report', id],
    queryFn: () => reportsAPI.get(id).then(r => r.data),
    refetchInterval: ({ data }) => data?.status === 'processing' ? 4000 : false,
  })

  if (isLoading) return <LoadingSpinner text="Loading report…" />
  if (isError)   return <ErrorMessage message="Report not found." onRetry={refetch} />

  const abnormal = report.test_results?.filter(t => t.status !== 'NORMAL') || []

  const tabs = [
    { id: 'results',   label: `Results (${report.test_results?.length || 0})` },
    { id: 'abnormal',  label: `Abnormal (${abnormal.length})` },
    { id: 'summary',   label: 'AI Summary' },
    { id: 'questions', label: 'Doctor Q&A' },
    { id: 'chat',      label: '💬 Ask AI' },
  ]

  return (
    <div className="max-w-4xl mx-auto space-y-5 fade-in">
      {/* Back */}
      <Link to="/reports" className="inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 font-medium no-print">
        <ArrowLeft className="w-4 h-4" />
        Back to Reports
      </Link>

      {/* Header card */}
      <div className="card">
        <div className="flex items-start gap-4 flex-wrap">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-100 to-blue-100 dark:from-brand-900/50 dark:to-blue-900/50 flex items-center justify-center flex-shrink-0">
            <FileText className="w-6 h-6 text-brand-500" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-slate-900 dark:text-slate-100 truncate">
              {report.original_name || report.filename}
            </h1>
            <div className="flex flex-wrap items-center gap-3 mt-2">
              {report.lab_name && (
                <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1">
                  <Building2 className="w-3 h-3" />
                  {report.lab_name}
                </span>
              )}
              {report.report_date && (
                <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1">
                  <Calendar className="w-3 h-3" />
                  {report.report_date}
                </span>
              )}
              <span className={`text-xs px-2 py-1 rounded-md font-medium ${
                report.status === 'done'       ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800' :
                report.status === 'processing' ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 animate-pulse' :
                'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800'
              }`}>
                {report.status === 'processing' ? '⏳ Analyzing…' :
                 report.status === 'done'       ? '✓ Analyzed' : '✗ Error'}
              </span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2 no-print flex-wrap">
            {report.status === 'done' && (
              <button
                onClick={() => exportCSV(report)}
                className="btn-ghost text-xs py-1.5 px-3"
                title="Export results as CSV"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            )}
            <button
              onClick={() => window.print()}
              className="btn-ghost text-xs py-1.5 px-3"
              title="Print report"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
          </div>
        </div>
      </div>

      {/* Processing banner */}
      {report.status === 'processing' && (
        <div className="card border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 flex items-center gap-3">
          <Loader2 className="w-5 h-5 text-blue-500 animate-spin flex-shrink-0" />
          <div>
            <p className="font-semibold text-sm text-blue-800 dark:text-blue-300">AI agents are analyzing your report</p>
            <p className="text-xs text-blue-600 dark:text-blue-400 mt-0.5">Usually takes 30–60 seconds. Page refreshes automatically.</p>
          </div>
        </div>
      )}

      {report.status === 'done' && (
        <>
          {/* Tabs */}
          <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl no-print overflow-x-auto">
            {tabs.map(t => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`flex-shrink-0 py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === t.id
                    ? 'bg-white dark:bg-slate-700 text-brand-600 dark:text-brand-400 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="fade-in">
            {activeTab === 'results' && (
              <div className="space-y-2">
                {report.test_results?.length === 0 ? (
                  <div className="card text-center py-10 text-slate-400 text-sm">No test results found.</div>
                ) : (
                  report.test_results.map(t => <TestResultRow key={t.id} t={t} />)
                )}
              </div>
            )}

            {activeTab === 'abnormal' && (
              <div className="space-y-2">
                {abnormal.length === 0 ? (
                  <div className="card text-center py-10">
                    <CheckCircle className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
                    <p className="font-semibold text-slate-700 dark:text-slate-200">All values are normal!</p>
                  </div>
                ) : (
                  abnormal.map(t => <TestResultRow key={t.id} t={t} />)
                )}
              </div>
            )}

            {activeTab === 'summary' && (
              <div className="card">
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="w-4 h-4 text-brand-500" />
                  <h2 className="font-bold text-slate-900 dark:text-slate-100">AI Patient Summary</h2>
                  <span className="text-xs bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-800 px-2 py-0.5 rounded-full ml-auto">
                    Powered by Gemini
                  </span>
                </div>
                <SummaryPanel reportId={id} />
              </div>
            )}

            {activeTab === 'questions' && (
              <div className="card">
                <div className="flex items-center gap-2 mb-4">
                  <MessageSquare className="w-4 h-4 text-brand-500" />
                  <h2 className="font-bold text-slate-900 dark:text-slate-100">Questions to Ask Your Doctor</h2>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 p-3 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-100 dark:border-slate-700">
                  💡 These AI-generated questions are based on your results. Bring them to your next appointment.
                </p>
                <DoctorQuestionsPanel reportId={id} />
              </div>
            )}

            {activeTab === 'chat' && (
              <div className="card">
                <div className="flex items-center gap-2 mb-4">
                  <Bot className="w-4 h-4 text-brand-500" />
                  <h2 className="font-bold text-slate-900 dark:text-slate-100">Ask AI About This Report</h2>
                  <span className="text-xs bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-800 px-2 py-0.5 rounded-full ml-auto">
                    Gemini
                  </span>
                </div>
                <ChatPanel reportId={id} />
              </div>
            )}
          </div>
        </>
      )}

      <Disclaimer />
    </div>
  )
}
