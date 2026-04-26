'use client'

import { useState, useTransition } from 'react'
import { X, Loader2, AlertCircle } from 'lucide-react'
import { updateAppointmentStatus } from '@/app/actions/appointments'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

interface CancelAppointmentDialogProps {
  appointmentId: string
  patientName: string
  scheduledAt: Date
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

const cancelReasons = [
  { value: 'PATIENT_REQUESTED', label: 'طلب المريض' },
  { value: 'DOCTOR_UNAVAILABLE', label: 'الطبيب غير متاح' },
  { value: 'EMERGENCY', label: 'طوارئ' },
  { value: 'RESCHEDULED', label: 'أُعيد الجدولة' },
  { value: 'OTHER', label: 'أخرى' },
]

export function CancelAppointmentDialog({ appointmentId, patientName, scheduledAt, open, onOpenChange, onSuccess }: CancelAppointmentDialogProps) {
  const [isPending, startTransition] = useTransition()
  const [reason, setReason] = useState('')
  const [additionalNotes, setAdditionalNotes] = useState('')
  const [error, setError] = useState('')

  const handleCancel = () => {
    if (!reason) {
      setError('يجب تحديد سبب الإلغاء')
      return
    }
    setError('')

    const selectedLabel = cancelReasons.find(r => r.value === reason)?.label || reason
    const fullReason = additionalNotes ? `${selectedLabel}: ${additionalNotes}` : selectedLabel

    startTransition(async () => {
      const result = await updateAppointmentStatus({
        id: appointmentId,
        newStatus: 'CANCELLED',
        reason: fullReason,
      })

      if (result.success) {
        toast.success('تم إلغاء الموعد')
        onOpenChange(false)
        setReason('')
        setAdditionalNotes('')
        onSuccess()
      } else {
        setError(result.error)
      }
    })
  }

  if (!open) return null

  const date = new Date(scheduledAt)

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" dir="rtl">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => !isPending && onOpenChange(false)} />
      <div className="relative bg-white rounded-xl shadow-xl max-w-md w-full animate-fade-in">
        {/* Header */}
        <div className="flex items-center gap-3 px-6 py-4 border-b border-[var(--border)]">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
            <AlertCircle size={18} className="text-red-600" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">إلغاء الموعد</h3>
            <p className="text-xs text-[var(--text-muted)]">Cancel Appointment</p>
          </div>
          <button onClick={() => !isPending && onOpenChange(false)} className="ms-auto p-1.5 rounded-lg hover:bg-[var(--bg-secondary)]">
            <X size={16} className="text-[var(--text-muted)]" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-4 space-y-4">
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-700">
              سيتم إلغاء موعد <strong>{patientName}</strong> المقرر في{' '}
              <strong>{date.toLocaleDateString('ar-SA', { weekday: 'long', month: 'long', day: 'numeric' })}</strong>{' '}
              الساعة <strong>{date.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}</strong>
            </p>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-2">سبب الإلغاء *</label>
            <div className="space-y-2">
              {cancelReasons.map(r => (
                <label key={r.value} className={cn(
                  'flex items-center gap-3 px-3 py-2.5 border rounded-lg cursor-pointer transition-all',
                  reason === r.value ? 'border-red-400 bg-red-50' : 'border-[var(--border)] hover:bg-[var(--bg-secondary)]'
                )}>
                  <input type="radio" name="cancelReason" value={r.value} checked={reason === r.value} onChange={() => setReason(r.value)}
                    className="w-4 h-4 text-red-600 focus:ring-red-500"
                  />
                  <span className="text-sm">{r.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">ملاحظات إضافية</label>
            <textarea value={additionalNotes} onChange={e => setAdditionalNotes(e.target.value)} rows={2}
              className="w-full px-3 py-2.5 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
              placeholder="تفاصيل إضافية (اختياري)..."
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[var(--bg-secondary)] border-t border-[var(--border)] flex justify-end gap-3 rounded-b-xl">
          <button onClick={() => !isPending && onOpenChange(false)} disabled={isPending}
            className="px-4 py-2 text-sm font-medium text-[var(--text-secondary)] border border-[var(--border)] rounded-lg hover:bg-white transition-all disabled:opacity-50"
          >الإبقاء على الموعد</button>
          <button onClick={handleCancel} disabled={isPending}
            className="flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[var(--danger)] rounded-lg hover:bg-red-700 disabled:opacity-50 transition-all"
          >
            {isPending ? <><Loader2 size={14} className="animate-spin" /> جارٍ الإلغاء...</> : <>إلغاء الموعد</>}
          </button>
        </div>
      </div>
    </div>
  )
}
