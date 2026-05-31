import { ShieldAlert } from 'lucide-react'

export default function Disclaimer({ className = '' }) {
  return (
    <div className={`flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg ${className}`}>
      <ShieldAlert className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
      <p className="text-xs text-amber-800 leading-relaxed">
        <strong>Medical Disclaimer:</strong> This summary is informational only and is not medical advice.
        This system does not diagnose diseases or recommend treatments.
        Please consult a qualified healthcare professional for diagnosis and treatment.
      </p>
    </div>
  )
}
