'use client'

import { useState, useEffect, useCallback, useTransition, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Calendar, Clock, User, Stethoscope, CheckCircle, XCircle, Play,
  FileText, Receipt, Send, ArrowRight, AlertCircle, AlertTriangle,
  Droplets, Phone, Mail, Shield, ExternalLink, CalendarClock, Loader2,
  MessageSquare, Info
} from 'lucide-react'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { CancelAppointmentDialog } from '@/components/appointments/CancelAppointmentDialog'
import { RescheduleDialog } from '@/components/appointments/RescheduleDialog'
import {
  getAppointmentDetail, updateAppointmentStatus,
  updateAppointmentNotes, sendAppointmentReminder,
} from '@/app/actions/appointments'
import type { AppointmentDetailFull } from '@/app/actions/appointments'
import { cn, formatCurrency, calculateAge, bloodTypeMap, formatRelativeTime } from '@/lib/utils'
import type { Vitals, Diagnosis, Medication } from '@/types'
import { toast } from 'sonner'

// ═══════════════════════════════════════
// Constants
// ═══════════════════════════════════════

const typeLabels: Record<string, { ar: string; color: string }> = {
  CONSULTATION: { ar: 'استشارة', color: 'bg-blue-100 text-blue-700' },
  FOLLOW_UP: { ar: 'متابعة', color: 'bg-purple-100 text-purple-700' },
  PROCEDURE: { ar: 'إجراء', color: 'bg-amber-100 text-amber-700' },
  EMERGENCY: { ar: 'طوارئ', color: 'bg-red-100 text-red-700' },
  CHECKUP: { ar: 'فحص عام', color: 'bg-teal-100 text-teal-700' },
}

// ═══════════════════════════════════════
// Main Component
// ═══════════════════════════════════════

export default function AppointmentDetailPage() {
  const params = useParams()
  const router = useRouter()
  const aptId = params.id as string
  const [apt, setApt] = useState<AppointmentDetailFull | null>(null)
  const [loading, setLoading] = useState(true)
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState('')

  // Dialogs
  const [showCancelDialog, setShowCancelDialog] = useState(false)
  const [showRescheduleDialog, setShowRescheduleDialog] = useState(false)

  // Auto-save notes
  const [internalNotes, setInternalNotes] = useState('')
  const [notesSaving, setNotesSaving] = useState(false)
  const [notesSavedAt, setNotesSavedAt] = useState<Date | null>(null)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const loadAppointment = useCallback(async () => {
    setLoading(true)
    const result = await getAppointmentDetail(aptId)
    if (result.success) {
      const data = result.data as unknown as AppointmentDetailFull
      setApt(data)
      setInternalNotes(data.internalNotes || '')
    }
    setLoading(false)
  }, [aptId])

  useEffect(() => { loadAppointment() }, [loadAppointment])

  // Auto-save notes on change (debounced)
  const handleNotesChange = (value: string) => {
    setInternalNotes(value)
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(async () => {
      setNotesSaving(true)
      const result = await updateAppointmentNotes(aptId, value)
      if (result.success) {
        setNotesSavedAt(new Date())
      }
      setNotesSaving(false)
    }, 1000)
  }

  const handleStatusChange = (newStatus: string) => {
    setError('')
    startTransition(async () => {
      const result = await updateAppointmentStatus({
        id: aptId,
        newStatus,
      })
      if (result.success) {
        toast.success('تم تحديث الحالة')
        loadAppointment()
      } else {
        setError(result.error)
      }
    })
  }

  const handleSendReminder = () => {
    startTransition(async () => {
      const result = await sendAppointmentReminder(aptId)
      if (result.success) {
        toast.success('تم إرسال التذكير')
        loadAppointment()
      } else {
        toast.error(result.error)
      }
    })
  }

  // Loading
  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="skeleton h-8 w-48" />
        <div className="flex gap-3"><div className="skeleton h-6 w-56" /><div className="skeleton h-6 w-20 rounded-full" /></div>
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 space-y-4">
            <div className="skeleton h-28 rounded-xl" />
            <div className="skeleton h-48 rounded-xl" />
          </div>
          <div className="lg:col-span-2 space-y-4">
            <div className="skeleton h-40 rounded-xl" />
            <div className="skeleton h-32 rounded-xl" />
          </div>
        </div>
      </div>
    )
  }

  if (!apt) {
    return (
      <div className="text-center py-20">
        <AlertCircle size={48} className="mx-auto text-[var(--text-muted)] mb-4" />
        <p className="text-lg font-medium">الموعد غير موجود</p>
        <button onClick={() => router.push('/dashboard/appointments')} className="mt-4 text-sm text-[var(--primary)] hover:underline">العودة للمواعيد</button>
      </div>
    )
  }

  const scheduledDate = new Date(apt.scheduledAt)
  const age = apt.patient.dob ? calculateAge(apt.patient.dob as unknown as string) : null
  const patientInsurance = apt.patient.insuranceInfos[0] || null
  const vitals = apt.medicalRecord?.vitals as Vitals | null
  const diagnoses = Array.isArray(apt.medicalRecord?.diagnoses) ? apt.medicalRecord?.diagnoses as Diagnosis[] : []
  const meds = apt.medicalRecord?.prescription?.medications
    ? (Array.isArray(apt.medicalRecord.prescription.medications) ? apt.medicalRecord.prescription.medications as Medication[] : [])
    : []

  const isTerminal = ['COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(apt.status)
  const canCreateRecord = ['IN_PROGRESS', 'COMPLETED'].includes(apt.status) && !apt.medicalRecord
  const canCreateInvoice = apt.status === 'COMPLETED' && apt.invoices.length === 0

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Back */}
      <button onClick={() => router.push('/dashboard/appointments')}
        className="flex items-center gap-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--primary)] transition-colors"
      >
        <ArrowRight size={16} className="rtl:rotate-180" /> العودة للمواعيد
      </button>

      {/* ═══════════ Header ═══════════ */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-bold text-[var(--text-primary)]">موعد {apt.referenceNumber}</h1>
            <StatusBadge status={apt.status} size="md" locale="ar" />
          </div>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {scheduledDate.toLocaleDateString('ar-SA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            {' '}الساعة {scheduledDate.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
            {' '}· {apt.duration} دقيقة
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-medium', typeLabels[apt.type]?.color)}>{typeLabels[apt.type]?.ar}</span>
            {apt.isPortalBooking && <span className="me-2 text-[10px] text-[var(--text-muted)]">· حجز عبر البوابة</span>}
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 flex items-center gap-2">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {/* ═══════════ Allergy Banner ═══════════ */}
      {apt.patient.allergies.length > 0 && (
        <div className="flex items-center gap-3 p-3 bg-red-50 border border-red-200 rounded-xl">
          <AlertTriangle size={16} className="text-red-600 flex-shrink-0" />
          <span className="text-xs font-semibold text-red-700">⚠️ حساسية المريض: </span>
          {apt.patient.allergies.map((a, i) => (
            <span key={i} className="px-2 py-0.5 bg-red-100 text-red-700 rounded-full text-[10px] font-semibold">{a}</span>
          ))}
        </div>
      )}

      {/* ═══════════ Main Layout ═══════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* ── Left 60% ── */}
        <div className="lg:col-span-3 space-y-4">
          {/* Patient Card */}
          <Link href={`/dashboard/patients/${apt.patient.id}`} className="card p-4 flex items-center gap-4 hover:shadow-md transition-all group">
            <div className="w-14 h-14 rounded-full gradient-primary flex items-center justify-center text-white text-lg font-bold flex-shrink-0">
              {apt.patient.avatar ? <img src={apt.patient.avatar} alt="" className="w-full h-full rounded-full object-cover" /> : apt.patient.nameAr.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-base font-semibold text-[var(--text-primary)] group-hover:text-[var(--primary)] transition-colors">{apt.patient.nameAr}</p>
              <p className="text-sm text-[var(--text-secondary)]">{apt.patient.name}</p>
              <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-[var(--text-muted)]">
                <span className="flex items-center gap-1"><Phone size={10} /> {apt.patient.phone}</span>
                {apt.patient.email && <span className="flex items-center gap-1"><Mail size={10} /> {apt.patient.email}</span>}
                {age && <span>· {age.display}</span>}
                {apt.patient.bloodType && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-red-50 text-red-700 rounded text-[9px] font-semibold">
                    <Droplets size={8} /> {bloodTypeMap[apt.patient.bloodType] || apt.patient.bloodType}
                  </span>
                )}
                {patientInsurance && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-purple-50 text-purple-700 rounded text-[9px] font-semibold">
                    <Shield size={8} /> {patientInsurance.provider} ({patientInsurance.coveragePercentage}%)
                  </span>
                )}
              </div>
            </div>
            <ArrowRight size={18} className="text-[var(--text-muted)] group-hover:text-[var(--primary)] transition-colors rtl:rotate-180" />
          </Link>

          {/* Doctor Card */}
          <Link href={`/dashboard/staff/${apt.doctor.id}`} className="card p-4 flex items-center gap-4 hover:shadow-md transition-all group">
            <div className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
              {apt.doctor.user.avatar ? <img src={apt.doctor.user.avatar} alt="" className="w-full h-full rounded-full object-cover" /> : <Stethoscope size={18} />}
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--primary)] transition-colors">{apt.doctor.user.nameAr}</p>
              <p className="text-xs text-[var(--text-muted)]">{apt.doctor.specializationAr || apt.doctor.specialization || 'طبيب'}</p>
              {apt.doctor.yearsOfExperience && <p className="text-[10px] text-[var(--text-muted)]">{apt.doctor.yearsOfExperience} سنة خبرة</p>}
            </div>
            <ExternalLink size={14} className="text-[var(--text-muted)]" />
          </Link>

          {/* Appointment Details */}
          <div className="card">
            <div className="card-header"><h3 className="text-sm font-semibold">معلومات الموعد</h3></div>
            <div className="card-body">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[11px] text-[var(--text-muted)] mb-1">التاريخ والوقت</p>
                  <p className="text-sm font-medium text-[var(--text-primary)] flex items-center gap-1.5">
                    <Calendar size={14} className="text-[var(--primary)]" />
                    {scheduledDate.toLocaleDateString('ar-SA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                  </p>
                  <p className="text-sm text-[var(--text-secondary)] mt-0.5 flex items-center gap-1.5">
                    <Clock size={14} className="text-[var(--primary)]" />
                    {scheduledDate.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })} — {apt.duration} دقيقة
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[var(--text-muted)] mb-1">المرجع</p>
                  <p className="text-sm font-mono text-[var(--text-primary)]">{apt.referenceNumber}</p>
                </div>
              </div>

              {(apt.chiefComplaintAr || apt.chiefComplaint) && (
                <div className="mt-4 pt-4 border-t border-[var(--border-light)]">
                  <p className="text-[11px] text-[var(--text-muted)] mb-1">الشكوى الرئيسية</p>
                  <p className="text-sm text-[var(--text-primary)]">{apt.chiefComplaintAr || apt.chiefComplaint}</p>
                </div>
              )}

              {apt.notes && (
                <div className="mt-3">
                  <p className="text-[11px] text-[var(--text-muted)] mb-1">ملاحظات</p>
                  <p className="text-sm text-[var(--text-secondary)]">{apt.notes}</p>
                </div>
              )}
            </div>
          </div>

          {/* Status Timeline */}
          <div className="card">
            <div className="card-header"><h3 className="text-sm font-semibold">مسار الحالة</h3></div>
            <div className="card-body">
              <div className="space-y-3">
                {[
                  { label: 'تم الإنشاء', date: apt.createdAt, done: true },
                  { label: 'تم التأكيد', date: apt.confirmedAt, done: !!apt.confirmedAt },
                  { label: 'بدأت الزيارة', date: apt.startedAt, done: !!apt.startedAt },
                  { label: 'اكتملت', date: apt.completedAt, done: !!apt.completedAt },
                ].map((step, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className={cn('w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0',
                      step.done ? 'bg-emerald-100 text-emerald-600' : 'bg-[var(--bg-secondary)] text-[var(--text-muted)]'
                    )}>
                      {step.done ? <CheckCircle size={14} /> : <span className="w-2 h-2 rounded-full bg-current" />}
                    </div>
                    <p className={cn('text-sm flex-1', step.done ? 'text-[var(--text-primary)] font-medium' : 'text-[var(--text-muted)]')}>{step.label}</p>
                    {step.date && (
                      <span className="text-[11px] text-[var(--text-muted)] font-mono">
                        {new Date(step.date).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                  </div>
                ))}

                {apt.cancelledAt && (
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center flex-shrink-0"><XCircle size={14} /></div>
                    <div className="flex-1">
                      <p className="text-sm text-red-600 font-medium">ملغي</p>
                      {apt.cancellationReason && <p className="text-xs text-[var(--text-muted)] mt-0.5">{apt.cancellationReason}</p>}
                    </div>
                    <span className="text-[11px] text-[var(--text-muted)] font-mono">
                      {new Date(apt.cancelledAt).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                )}

                {apt.status === 'NO_SHOW' && (
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center flex-shrink-0"><AlertCircle size={14} /></div>
                    <p className="text-sm text-amber-600 font-medium flex-1">لم يحضر</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ── Right 40% Sidebar ── */}
        <div className="lg:col-span-2 space-y-4">
          {/* Status Management */}
          <div className="card p-4 space-y-3">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">الإجراءات</h3>

            {apt.status === 'PENDING' && (
              <>
                <button onClick={() => handleStatusChange('CONFIRMED')} disabled={isPending}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-all"
                ><CheckCircle size={16} /> تأكيد الموعد</button>
                <button onClick={() => setShowCancelDialog(true)} disabled={isPending}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50 transition-all"
                ><XCircle size={16} /> إلغاء الموعد</button>
              </>
            )}

            {apt.status === 'CONFIRMED' && (
              <>
                <button onClick={() => handleStatusChange('IN_PROGRESS')} disabled={isPending}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-all"
                ><Play size={16} /> بدء الزيارة</button>
                <button onClick={() => handleStatusChange('NO_SHOW')} disabled={isPending}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 disabled:opacity-50 transition-all"
                ><AlertCircle size={16} /> عدم الحضور</button>
                <button onClick={() => setShowRescheduleDialog(true)} disabled={isPending}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 disabled:opacity-50 transition-all"
                ><CalendarClock size={16} /> إعادة الجدولة</button>
                <button onClick={() => setShowCancelDialog(true)} disabled={isPending}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50 transition-all"
                ><XCircle size={16} /> إلغاء الموعد</button>
              </>
            )}

            {apt.status === 'IN_PROGRESS' && (
              <>
                <button onClick={() => handleStatusChange('COMPLETED')} disabled={isPending}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white gradient-primary rounded-lg hover:opacity-90 disabled:opacity-50 transition-all"
                ><CheckCircle size={16} /> إكمال الزيارة</button>
                <button onClick={() => setShowCancelDialog(true)} disabled={isPending}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50 transition-all"
                ><XCircle size={16} /> إلغاء</button>
              </>
            )}

            {isTerminal && (
              <p className="text-center text-sm text-[var(--text-muted)] py-2">لا توجد إجراءات متاحة</p>
            )}
          </div>

          {/* Send Reminder */}
          {['PENDING', 'CONFIRMED'].includes(apt.status) && (
            <div className="card p-4">
              <button onClick={handleSendReminder} disabled={isPending}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] border border-[var(--border)] rounded-lg hover:bg-[var(--bg-secondary)] disabled:opacity-50 transition-all"
              >
                {isPending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                📱 إرسال تذكير SMS
              </button>
              {apt.reminderSentAt && (
                <p className="text-[10px] text-[var(--text-muted)] text-center mt-2">
                  آخر تذكير: {formatRelativeTime(apt.reminderSentAt)}
                </p>
              )}
            </div>
          )}

          {/* Medical Record Card */}
          <div className="card p-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2 mb-3">
              <FileText size={14} className="text-purple-600" /> السجل الطبي
            </h3>

            {apt.medicalRecord ? (
              <div className="space-y-2">
                <p className="text-xs text-[var(--text-muted)]">
                  أُنشئ: {new Date(apt.medicalRecord.createdAt).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
                {(apt.medicalRecord.chiefComplaintAr || apt.medicalRecord.chiefComplaint) && (
                  <p className="text-xs">الشكوى: {apt.medicalRecord.chiefComplaintAr || apt.medicalRecord.chiefComplaint}</p>
                )}
                {diagnoses.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {diagnoses.map((d, i) => (
                      <span key={i} className="px-2 py-0.5 bg-purple-50 text-purple-700 rounded-full text-[9px] font-medium">
                        {d.icd10Code} · {d.descriptionAr || d.description}
                      </span>
                    ))}
                  </div>
                )}
                {vitals && (
                  <p className="text-[10px] text-[var(--text-muted)]">
                    {vitals.bp_systolic && vitals.bp_diastolic && `BP ${vitals.bp_systolic}/${vitals.bp_diastolic}`}
                    {vitals.temp && ` · Temp ${vitals.temp}°C`}
                  </p>
                )}
                {meds.length > 0 && <p className="text-[10px] text-[var(--text-muted)]">💊 {meds.length} أدوية موصوفة</p>}
                <div className="flex gap-2 pt-2">
                  <Link href={`/dashboard/medical-records/${apt.medicalRecord.id}`}
                    className="text-xs text-[var(--primary)] font-semibold hover:underline inline-flex items-center gap-1"
                  >عرض السجل <ExternalLink size={10} /></Link>
                </div>
              </div>
            ) : canCreateRecord ? (
              <div className="text-center py-3">
                <p className="text-xs text-[var(--text-muted)] mb-2">لم يتم إنشاء سجل طبي بعد</p>
                <Link href={`/dashboard/medical-records/new?appointmentId=${apt.id}&patientId=${apt.patient.id}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-purple-600 rounded-lg hover:bg-purple-700 transition-all"
                ><FileText size={12} /> + إنشاء سجل طبي</Link>
              </div>
            ) : (
              <div className="p-3 bg-slate-50 rounded-lg text-center">
                <p className="text-xs text-[var(--text-muted)]">
                  {apt.status === 'CANCELLED' || apt.status === 'NO_SHOW' ? 'تم إلغاء الموعد' : 'أكمل الزيارة أولاً لإنشاء سجل طبي'}
                </p>
              </div>
            )}
          </div>

          {/* Invoice Card */}
          <div className="card p-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2 mb-3">
              <Receipt size={14} className="text-teal-600" /> الفاتورة
            </h3>

            {apt.invoices.length > 0 ? (
              <div className="space-y-3">
                {apt.invoices.map(inv => {
                  const paidAmount = inv.payments.reduce((s, p) => s + p.amount, 0)
                  return (
                    <div key={inv.id} className="p-3 bg-[var(--bg-secondary)] rounded-lg">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-mono font-medium">{inv.referenceNumber}</span>
                        <StatusBadge status={inv.status} size="sm" locale="ar" />
                      </div>
                      <p className="text-sm font-bold text-[var(--text-primary)]">{formatCurrency(inv.total, inv.currency)}</p>
                      {paidAmount > 0 && paidAmount < inv.total && (
                        <p className="text-[10px] text-emerald-600">مدفوع: {formatCurrency(paidAmount, inv.currency)}</p>
                      )}
                      {inv.paidAt && <p className="text-[10px] text-[var(--text-muted)]">تم الدفع: {new Date(inv.paidAt).toLocaleDateString('ar-SA')}</p>}
                      <Link href={`/dashboard/billing/invoices/${inv.id}`}
                        className="text-xs text-[var(--primary)] font-semibold hover:underline inline-flex items-center gap-1 mt-2"
                      >عرض الفاتورة <ExternalLink size={10} /></Link>
                    </div>
                  )
                })}
              </div>
            ) : canCreateInvoice ? (
              <div className="text-center py-3">
                <p className="text-xs text-[var(--text-muted)] mb-2">لم يتم إنشاء فاتورة بعد</p>
                <Link href={`/dashboard/billing/invoices/new?appointmentId=${apt.id}&patientId=${apt.patient.id}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 transition-all"
                ><Receipt size={12} /> + إنشاء فاتورة</Link>
              </div>
            ) : (
              <div className="p-3 bg-slate-50 rounded-lg text-center">
                <p className="text-xs text-[var(--text-muted)]">
                  {apt.status === 'CANCELLED' || apt.status === 'NO_SHOW' ? 'تم إلغاء الموعد' : 'أكمل الزيارة لإنشاء الفاتورة'}
                </p>
              </div>
            )}
          </div>

          {/* Internal Notes (auto-save) */}
          <div className="card p-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2 mb-3">
              <MessageSquare size={14} className="text-slate-600" /> ملاحظات داخلية
            </h3>
            <textarea
              value={internalNotes}
              onChange={e => handleNotesChange(e.target.value)}
              rows={3}
              placeholder="ملاحظات داخلية (تُحفظ تلقائياً)..."
              className="w-full px-3 py-2.5 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] resize-none"
            />
            <div className="flex items-center justify-end mt-1.5">
              {notesSaving ? (
                <span className="text-[10px] text-[var(--text-muted)] flex items-center gap-1"><Loader2 size={10} className="animate-spin" /> جارٍ الحفظ...</span>
              ) : notesSavedAt ? (
                <span className="text-[10px] text-emerald-600">✓ تم الحفظ {notesSavedAt.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}</span>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* ═══════════ Dialogs ═══════════ */}
      <CancelAppointmentDialog
        appointmentId={apt.id}
        patientName={apt.patient.nameAr}
        scheduledAt={apt.scheduledAt}
        open={showCancelDialog}
        onOpenChange={setShowCancelDialog}
        onSuccess={loadAppointment}
      />

      <RescheduleDialog
        appointmentId={apt.id}
        currentScheduledAt={apt.scheduledAt}
        doctorId={apt.doctor.id}
        duration={apt.duration}
        open={showRescheduleDialog}
        onOpenChange={setShowRescheduleDialog}
        onSuccess={loadAppointment}
      />
    </div>
  )
}
