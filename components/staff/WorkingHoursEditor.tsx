'use client'

import { useState, useTransition } from 'react'
import { X, Loader2, Plus, Trash2, Clock } from 'lucide-react'
import { updateWorkingHours } from '@/app/actions/staff'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import type { WorkingHours, DaySchedule } from '@/types'

// ═══════════════════════════════════════
// Types
// ═══════════════════════════════════════

interface WorkingHoursEditorProps {
  staffId: string
  initialHours: WorkingHours | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

const DEFAULT_DAY: DaySchedule = { isOpen: false, start: '09:00', end: '17:00', breaks: [] }

const DAYS: { key: keyof WorkingHours; en: string; ar: string }[] = [
  { key: 'sun', en: 'Sunday', ar: 'الأحد' },
  { key: 'mon', en: 'Monday', ar: 'الاثنين' },
  { key: 'tue', en: 'Tuesday', ar: 'الثلاثاء' },
  { key: 'wed', en: 'Wednesday', ar: 'الأربعاء' },
  { key: 'thu', en: 'Thursday', ar: 'الخميس' },
  { key: 'fri', en: 'Friday', ar: 'الجمعة' },
  { key: 'sat', en: 'Saturday', ar: 'السبت' },
]

// Generate 30-min time slots from 06:00 to 23:00
function generateTimeOptions(): string[] {
  const options: string[] = []
  for (let h = 6; h <= 23; h++) {
    options.push(`${h.toString().padStart(2, '0')}:00`)
    if (h < 23) options.push(`${h.toString().padStart(2, '0')}:30`)
  }
  return options
}

const TIME_OPTIONS = generateTimeOptions()

function getDefaultWorkingHours(): WorkingHours {
  return {
    sun: { ...DEFAULT_DAY, isOpen: true },
    mon: { ...DEFAULT_DAY, isOpen: true },
    tue: { ...DEFAULT_DAY, isOpen: true },
    wed: { ...DEFAULT_DAY },
    thu: { ...DEFAULT_DAY, isOpen: true },
    fri: { ...DEFAULT_DAY },
    sat: { ...DEFAULT_DAY, isOpen: true },
  }
}

// ═══════════════════════════════════════
// Component
// ═══════════════════════════════════════

export function WorkingHoursEditor({ staffId, initialHours, open, onOpenChange, onSuccess }: WorkingHoursEditorProps) {
  const [isPending, startTransition] = useTransition()
  const [hours, setHours] = useState<WorkingHours>(initialHours || getDefaultWorkingHours())
  const [error, setError] = useState('')

  const updateDay = (dayKey: keyof WorkingHours, updates: Partial<DaySchedule>) => {
    setHours(prev => ({
      ...prev,
      [dayKey]: { ...prev[dayKey], ...updates },
    }))
  }

  const toggleDay = (dayKey: keyof WorkingHours) => {
    const current = hours[dayKey]
    if (current.isOpen) {
      updateDay(dayKey, { isOpen: false })
    } else {
      updateDay(dayKey, { isOpen: true, start: current.start || '09:00', end: current.end || '17:00' })
    }
  }

  const addBreak = (dayKey: keyof WorkingHours) => {
    const day = hours[dayKey]
    const newBreak = { start: '12:00', end: '13:00' }
    updateDay(dayKey, { breaks: [...day.breaks, newBreak] })
  }

  const removeBreak = (dayKey: keyof WorkingHours, breakIndex: number) => {
    const day = hours[dayKey]
    const newBreaks = day.breaks.filter((_, i) => i !== breakIndex)
    updateDay(dayKey, { breaks: newBreaks })
  }

  const updateBreak = (dayKey: keyof WorkingHours, breakIndex: number, field: 'start' | 'end', value: string) => {
    const day = hours[dayKey]
    const newBreaks = day.breaks.map((b, i) => i === breakIndex ? { ...b, [field]: value } : b)
    updateDay(dayKey, { breaks: newBreaks })
  }

  const validate = (): string | null => {
    for (const day of DAYS) {
      const schedule = hours[day.key]
      if (!schedule.isOpen) continue

      if (schedule.start >= schedule.end) {
        return `${day.ar}: وقت البداية يجب أن يكون قبل وقت النهاية`
      }

      for (let i = 0; i < schedule.breaks.length; i++) {
        const brk = schedule.breaks[i]
        if (brk.start >= brk.end) {
          return `${day.ar}: وقت بداية الاستراحة يجب أن يكون قبل وقت النهاية`
        }
        if (brk.start < schedule.start || brk.end > schedule.end) {
          return `${day.ar}: الاستراحة يجب أن تكون ضمن ساعات العمل`
        }
        // Check overlapping
        for (let j = i + 1; j < schedule.breaks.length; j++) {
          const other = schedule.breaks[j]
          if (brk.start < other.end && brk.end > other.start) {
            return `${day.ar}: يوجد تداخل في أوقات الاستراحة`
          }
        }
      }
    }
    return null
  }

  const handleSave = () => {
    setError('')
    const validationError = validate()
    if (validationError) {
      setError(validationError)
      return
    }

    startTransition(async () => {
      const result = await updateWorkingHours(staffId, hours)
      if (result.success) {
        toast.success('تم تحديث ساعات العمل بنجاح')
        onOpenChange(false)
        onSuccess()
      } else {
        setError(result.error)
      }
    })
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" dir="rtl">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade-in" onClick={() => !isPending && onOpenChange(false)} />
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-white rounded-2xl shadow-2xl overflow-hidden animate-fade-in mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <Clock size={18} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">تعديل ساعات العمل</h2>
              <p className="text-xs text-[var(--text-muted)]">Edit Working Hours</p>
            </div>
          </div>
          <button onClick={() => !isPending && onOpenChange(false)} className="p-2 rounded-lg hover:bg-[var(--bg-secondary)] transition-colors text-[var(--text-muted)]">
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto max-h-[calc(90vh-160px)] p-6">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 mb-4">
              {error}
            </div>
          )}

          <div className="space-y-4">
            {DAYS.map(day => {
              const schedule = hours[day.key]
              return (
                <div key={day.key} className={cn(
                  'rounded-xl border p-4 transition-all',
                  schedule.isOpen ? 'border-emerald-200 bg-emerald-50/30' : 'border-[var(--border)] bg-[var(--bg-secondary)]/50'
                )}>
                  <div className="flex items-center gap-4 flex-wrap">
                    {/* Day toggle */}
                    <button
                      type="button"
                      onClick={() => toggleDay(day.key)}
                      className={cn(
                        'relative w-11 h-6 rounded-full transition-colors duration-200',
                        schedule.isOpen ? 'bg-emerald-500' : 'bg-gray-300'
                      )}
                    >
                      <span className={cn(
                        'absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200',
                        schedule.isOpen ? 'start-0.5' : 'start-[22px]'
                      )} />
                    </button>

                    <span className="text-sm font-semibold text-[var(--text-primary)] min-w-[70px]">{day.ar}</span>
                    <span className="text-xs text-[var(--text-muted)]">{day.en}</span>

                    {schedule.isOpen && (
                      <div className="flex items-center gap-2 ms-auto flex-wrap">
                        <select
                          value={schedule.start}
                          onChange={e => updateDay(day.key, { start: e.target.value })}
                          className="px-2 py-1.5 text-xs border border-[var(--border)] rounded-lg bg-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                          dir="ltr"
                        >
                          {TIME_OPTIONS.map(t => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                        <span className="text-xs text-[var(--text-muted)]">—</span>
                        <select
                          value={schedule.end}
                          onChange={e => updateDay(day.key, { end: e.target.value })}
                          className="px-2 py-1.5 text-xs border border-[var(--border)] rounded-lg bg-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                          dir="ltr"
                        >
                          {TIME_OPTIONS.map(t => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Breaks */}
                  {schedule.isOpen && (
                    <div className="mt-3 space-y-2">
                      {schedule.breaks.map((brk, i) => (
                        <div key={i} className="flex items-center gap-2 ps-[88px]">
                          <span className="text-[10px] text-[var(--text-muted)] font-medium">استراحة</span>
                          <select
                            value={brk.start}
                            onChange={e => updateBreak(day.key, i, 'start', e.target.value)}
                            className="px-2 py-1 text-xs border border-[var(--border)] rounded bg-white"
                            dir="ltr"
                          >
                            {TIME_OPTIONS.map(t => (
                              <option key={t} value={t}>{t}</option>
                            ))}
                          </select>
                          <span className="text-xs text-[var(--text-muted)]">—</span>
                          <select
                            value={brk.end}
                            onChange={e => updateBreak(day.key, i, 'end', e.target.value)}
                            className="px-2 py-1 text-xs border border-[var(--border)] rounded bg-white"
                            dir="ltr"
                          >
                            {TIME_OPTIONS.map(t => (
                              <option key={t} value={t}>{t}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => removeBreak(day.key, i)}
                            className="p-1 rounded hover:bg-red-100 text-red-500 transition-colors"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => addBreak(day.key)}
                        className="flex items-center gap-1.5 text-[10px] font-medium text-emerald-600 hover:text-emerald-700 ps-[88px] transition-colors"
                      >
                        <Plus size={12} />
                        إضافة استراحة
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[var(--bg-secondary)] border-t border-[var(--border)] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => !isPending && onOpenChange(false)}
            disabled={isPending}
            className="px-4 py-2 text-sm font-medium text-[var(--text-secondary)] border border-[var(--border)] rounded-lg hover:bg-white transition-all disabled:opacity-50"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isPending}
            className="flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-all shadow-md"
          >
            {isPending ? (
              <><Loader2 size={16} className="animate-spin" /> جارٍ الحفظ...</>
            ) : (
              <>حفظ ساعات العمل</>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
