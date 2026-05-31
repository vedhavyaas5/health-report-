/**
 * StatusBadge – shows test status (NORMAL/HIGH/LOW/CRITICAL)
 * and severity (MILD/MODERATE/SEVERE/CRITICAL)
 */
const STATUS_STYLES = {
  NORMAL:   'bg-green-100 text-green-800',
  HIGH:     'bg-amber-100 text-amber-800',
  LOW:      'bg-blue-100 text-blue-800',
  CRITICAL: 'bg-red-100 text-red-800',
}

const SEVERITY_STYLES = {
  NORMAL:   'bg-green-50 text-green-700 border border-green-200',
  MILD:     'bg-yellow-50 text-yellow-700 border border-yellow-200',
  MODERATE: 'bg-orange-50 text-orange-700 border border-orange-200',
  SEVERE:   'bg-red-50 text-red-700 border border-red-200',
  CRITICAL: 'bg-red-100 text-red-800 border border-red-300 font-bold',
}

const TREND_STYLES = {
  improving: 'bg-green-100 text-green-700',
  stable:    'bg-slate-100 text-slate-600',
  worsening: 'bg-red-100 text-red-700',
}

const TREND_ICONS = {
  improving: '↑',
  stable:    '→',
  worsening: '↓',
}

export function StatusBadge({ status }) {
  const style = STATUS_STYLES[status?.toUpperCase()] || STATUS_STYLES.NORMAL
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${style}`}>
      {status}
    </span>
  )
}

export function SeverityBadge({ severity }) {
  const style = SEVERITY_STYLES[severity?.toUpperCase()] || SEVERITY_STYLES.NORMAL
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${style}`}>
      {severity}
    </span>
  )
}

export function TrendBadge({ trend }) {
  const key = trend?.toLowerCase() || 'stable'
  const style = TREND_STYLES[key] || TREND_STYLES.stable
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${style}`}>
      <span>{TREND_ICONS[key]}</span>
      {trend}
    </span>
  )
}
