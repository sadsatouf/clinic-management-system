'use client'

import { useState, useEffect, useTransition, useCallback } from 'react'
import { X, Loader2, CalendarClock, Clock } from 'lucide-react'
import { rescheduleAppointment, getDoctorAvailability } from '@/app/actions/appointments'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

interface RescheduleDialogProps {
  appointmentId: string
  currentScheduledAt: Date
  doctorId: string
  duration: number
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function RescheduleDialog({
  appointmentId, currentScheduledAt, doctorId, duration,
  open, onOpenChange, onSuccess
}: RescheduleDialogProps) {
  const [isPending, startTransition] = useTransition()
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedTime, setSelectedTime] = useState('')
  const [availableSlots, setAvailableSlots] = useState<string[]>([])
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [error, setError] = useState('')

  const currentDate = new Date(currentScheduledAt)
  const minDate = new Date()
  minDate.setDate(minDate.getDate() + 1)

  const loadSlots = useCallback(async (dateStr: string) => {
    setSlotsLoading(true)
    setSelectedTime('')
    const result = await getDoctorAvailability(doctorId, dateStr)
    if (result.success) {
      setAvailableSlots(result.data.availableSlots)
    } else {
      setAvailableSlots([])
    }
    setSlotsLoading(false)
  }, [doctorId])

  useEffect(() => {
    if (selectedDate) {
      loadSlots(selectedDate)
    }
  }, [selectedDate, loadSlots])

  const handleReschedule = () => {
    if (!selectedDate || !selectedTime) {
      setError('يرجى اختيار التاريخ والوقت')
      return
    }
    setError('')

    const newDateTime = `${selectedDate}T${selectedTime}:00`

    startTransition(async () => {
      const result = await rescheduleAppointment({ id: appointmentId, newDateTime })
      if (result.success) {
        toast.success('تم إعادة الجدولة بنجاح')
        onOpenChange(false)
        setSelectedDate('')
        setSelectedTime('')
        onSuccess()
      } else {
        setError(result.error)
      }
    })
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" dir="rtl">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => !isPending && onOpenChange(false)} />
      <div className="relative bg-white rounded-xl shadow-xl max-w-lg w-full animate-fade-in">
        {/* Header */}
        <div className="flex items-center gap-3 px-6 py-4 border-b border-[var(--border)]">
          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
            <CalendarClock size={18} className="text-blue-600" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">إعادة جدولة الموعد</h3>
            <p className="text-xs text-[var(--text-muted)]">Reschedule Appointment</p>
          </div>
          <button onClick={() => !isPending && onOpenChange(false)} className="ms-auto p-1.5 rounded-lg hover:bg-[var(--bg-secondary)]">
            <X size={16} className="text-[var(--text-muted)]" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-4 space-y-4">
          {/* Current time */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
            <p className="text-xs text-[var(--text-muted)]">الموعد الحالي</p>
            <p className="text-sm font-medium text-[var(--text-primary)]">
              {currentDate.toLocaleDateString('ar-SA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              {' '}الساعة {currentDate.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
              {' '}· {duration} دقيقة
            </p>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          {/* Date picker */}
          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">التاريخ الجديد *</label>
            <input
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              min={minDate.toISOString().split('T')[0]}
              className="w-full px-3 py-2.5 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              dir="ltr"
            />
          </div>

          {/* Time slots */}
          {selectedDate && (
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-2 flex items-center gap-2">
                <Clock size={14} className="text-blue-600" />
                الأوقات المتاحة
              </label>

              {slotsLoading ? (
                <div className="grid grid-cols-4 gap-2">
                  {Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-9 rounded-lg" />)}
                </div>
              ) : availableSlots.length === 0 ? (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-center">
                  <p className="text-sm text-amber-700">لا توجد أوقات متاحة في هذا اليوم</p>
                  <p className="text-xs text-amber-600 mt-1">No available slots on this day</p>
                </div>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-[200px] overflow-y-auto">
                  {availableSlots.map(slot => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedTime(slot)}
                      className={cn(
                        'px-2 py-2 rounded-lg text-xs font-medium border transition-all',
                        selectedTime === slot
                          ? 'border-blue-500 bg-blue-50 text-blue-700 ring-2 ring-blue-200'
                          : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'
                      )}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[var(--bg-secondary)] border-t border-[var(--border)] flex justify-end gap-3 rounded-b-xl">
          <button onClick={() => !isPending && onOpenChange(false)} disabled={isPending}
            className="px-4 py-2 text-sm font-medium text-[var(--text-secondary)] border border-[var(--border)] rounded-lg hover:bg-white transition-all disabled:opacity-50"
          >إلغاء</button>
          <button onClick={handleReschedule} disabled={isPending || !selectedDate || !selectedTime}
            className="flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-all"
          >
            {isPending ? <><Loader2 size={14} className="animate-spin" /> جارٍ إعادة الجدولة...</> : <>إعادة الجدولة</>}
          </button>
        </div>
      </div>
    </div>
  )
}
