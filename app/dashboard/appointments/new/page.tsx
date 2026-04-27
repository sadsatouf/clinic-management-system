'use client'

import { useState, useEffect, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Calendar, Clock, Stethoscope, AlertCircle, ArrowRight } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { PatientSearchCombobox } from '@/components/shared/PatientSearchCombobox'
import { createAppointment, getDoctorAvailability } from '@/app/actions/appointments'
import { getDoctors } from '@/app/actions/staff'
import { cn } from '@/lib/utils'

interface Doctor {
  id: string
  name: string
  nameAr: string
  specialization: string | null
  specializationAr: string | null
  avatar: string | null
}

const appointmentTypes = [
  { value: 'CONSULTATION', labelAr: 'استشارة', labelEn: 'Consultation', icon: '🩺' },
  { value: 'FOLLOW_UP', labelAr: 'متابعة', labelEn: 'Follow-up', icon: '🔄' },
  { value: 'PROCEDURE', labelAr: 'إجراء', labelEn: 'Procedure', icon: '💉' },
  { value: 'EMERGENCY', labelAr: 'طوارئ', labelEn: 'Emergency', icon: '🚨' },
  { value: 'CHECKUP', labelAr: 'فحص عام', labelEn: 'Checkup', icon: '✅' },
]

const durations = [
  { value: 15, label: '15 دقيقة' },
  { value: 30, label: '30 دقيقة' },
  { value: 45, label: '45 دقيقة' },
  { value: 60, label: '60 دقيقة' },
  { value: 90, label: '90 دقيقة' },
  { value: 120, label: '120 دقيقة' },
]

export default function NewAppointmentPage() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [availableSlots, setAvailableSlots] = useState<string[]>([])
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [error, setError] = useState('')

  // Form state
  const [patientId, setPatientId] = useState('')
  const [doctorId, setDoctorId] = useState('')
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedTime, setSelectedTime] = useState('')
  const [duration, setDuration] = useState(30)
  const [type, setType] = useState('CONSULTATION')
  const [chiefComplaint, setChiefComplaint] = useState('')
  const [chiefComplaintAr, setChiefComplaintAr] = useState('')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    getDoctors().then(result => {
      if (result.success) setDoctors(result.data)
    })
  }, [])

  useEffect(() => {
    if (doctorId && selectedDate) {
      setLoadingSlots(true)
      setSelectedTime('')
      getDoctorAvailability(doctorId, selectedDate).then(result => {
        if (result.success) {
          setAvailableSlots(result.data.availableSlots)
        }
        setLoadingSlots(false)
      })
    }
  }, [doctorId, selectedDate])

  const handleSubmit = () => {
    if (!patientId || !doctorId || !selectedDate || !selectedTime) {
      setError('يرجى ملء جميع الحقول المطلوبة')
      return
    }

    const scheduledAt = `${selectedDate}T${selectedTime}:00`

    startTransition(async () => {
      const result = await createAppointment({
        patientId,
        doctorId,
        scheduledAt,
        duration,
        type,
        chiefComplaint: chiefComplaint || undefined,
        chiefComplaintAr: chiefComplaintAr || undefined,
        notes: notes || undefined,
      })

      if (result.success) {
        router.push('/dashboard/appointments')
      } else {
        setError(result.error)
      }
    })
  }

  const selectedDoctor = doctors.find(d => d.id === doctorId)

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
      <PageHeader title="موعد جديد" subtitle="إنشاء موعد جديد للمريض" />

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 flex items-center gap-2">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {/* Section 1: Patient — Real-time search */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center text-xs font-bold">1</span>
            المريض
          </h3>
        </div>
        <div className="card-body">
          <PatientSearchCombobox
            value={patientId}
            onChange={(id) => setPatientId(id)}
          />
        </div>
      </div>

      {/* Section 2: Doctor & Type */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs font-bold">2</span>
            الطبيب ونوع الموعد
          </h3>
        </div>
        <div className="card-body space-y-4">
          {/* Doctor Selection */}
          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">الطبيب</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {doctors.map(doc => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setDoctorId(doc.id)}
                  className={cn(
                    'flex items-center gap-3 p-3 rounded-lg border text-start transition-all',
                    doctorId === doc.id
                      ? 'border-[var(--primary)] bg-[var(--primary-light)] shadow-sm'
                      : 'border-[var(--border)] hover:border-[var(--primary-light)] hover:bg-[var(--bg-secondary)]'
                  )}
                >
                  <div className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                    {doc.nameAr.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">{doc.nameAr}</p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">{doc.specializationAr || doc.specialization}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Appointment Type */}
          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">نوع الموعد <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
            <div className="flex flex-wrap gap-2">
              {appointmentTypes.map(t => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setType(t.value)}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium transition-all',
                    type === t.value
                      ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                      : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'
                  )}
                >
                  <span>{t.icon}</span>
                  {t.labelAr}
                </button>
              ))}
            </div>
          </div>

          {/* Duration */}
          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">المدة <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
            <div className="flex flex-wrap gap-2">
              {durations.map(d => (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => setDuration(d.value)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg border text-xs font-medium transition-all',
                    duration === d.value
                      ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                      : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'
                  )}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Section 3: Date & Time */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center text-xs font-bold">3</span>
            التاريخ والوقت
          </h3>
        </div>
        <div className="card-body space-y-4">
          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">التاريخ</label>
            <input
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
              className="w-full px-4 py-2.5 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              dir="ltr"
            />
          </div>

          {/* Time Slots Grid */}
          {doctorId && selectedDate && (
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                الوقت المتاح
                {selectedDoctor && <span className="text-[var(--text-muted)] font-normal"> — {selectedDoctor.nameAr}</span>}
              </label>
              {loadingSlots ? (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <div key={i} className="skeleton h-10 rounded-lg" />
                  ))}
                </div>
              ) : availableSlots.length > 0 ? (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {availableSlots.map(slot => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedTime(slot)}
                      className={cn(
                        'py-2.5 rounded-lg border text-sm font-medium transition-all font-mono',
                        selectedTime === slot
                          ? 'border-[var(--primary)] bg-[var(--primary)] text-white shadow-sm'
                          : 'border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--primary-light)] hover:bg-[var(--primary-light)]'
                      )}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-6 text-center text-sm text-[var(--text-muted)] bg-[var(--bg-secondary)] rounded-lg">
                  لا توجد أوقات متاحة في هذا اليوم
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Section 4: Notes */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center text-xs font-bold">4</span>
            تفاصيل إضافية
          </h3>
        </div>
        <div className="card-body space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">الشكوى الرئيسية (عربي) <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
              <textarea
                value={chiefComplaintAr}
                onChange={e => setChiefComplaintAr(e.target.value)}
                rows={3}
                className="w-full px-4 py-2.5 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] resize-none"
                placeholder="وصف الشكوى بالعربي..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">Chief Complaint (EN) <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
              <textarea
                value={chiefComplaint}
                onChange={e => setChiefComplaint(e.target.value)}
                rows={3}
                dir="ltr"
                className="w-full px-4 py-2.5 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] resize-none"
                placeholder="Describe the chief complaint..."
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">ملاحظات <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={2}
              className="w-full px-4 py-2.5 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] resize-none"
              placeholder="ملاحظات إضافية..."
            />
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-between pb-6">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-6 py-2.5 text-sm font-medium text-[var(--text-secondary)] border border-[var(--border)] rounded-lg hover:bg-[var(--bg-secondary)] transition-all"
        >
          إلغاء
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={isPending || !patientId || !doctorId || !selectedDate || !selectedTime}
          className="flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white gradient-primary rounded-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md shadow-[var(--primary)]/20"
        >
          {isPending ? (
            <>
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              جارٍ الحفظ...
            </>
          ) : (
            <>
              إنشاء الموعد
              <ArrowRight size={16} className="rtl:rotate-180" />
            </>
          )}
        </button>
      </div>
    </div>
  )
}
