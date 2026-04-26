'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  User, Calendar, Clock, Phone, Mail, Droplets, Shield, AlertTriangle,
  FileHeart, Receipt, Pencil, Plus, ArrowRight, MoreVertical, UserX, UserCheck,
  Trash2, Activity, ExternalLink, Stethoscope, Info, Heart, ChevronDown
} from 'lucide-react'
import { KPICard } from '@/components/shared/KPICard'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EditPatientModal } from '@/components/patients/EditPatientModal'
import { MedicalHistoryTimeline } from '@/components/patients/MedicalHistoryTimeline'
import { PatientBillingTab } from '@/components/patients/PatientBillingTab'
import {
  getPatientProfile, togglePatientStatus, deletePatient,
} from '@/app/actions/patients'
import type { PatientProfile } from '@/app/actions/patients'
import { cn, formatPhone, calculateAge, bloodTypeMap, formatDate, formatRelativeTime, formatCurrency } from '@/lib/utils'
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

const genderLabels: Record<string, string> = { MALE: '♂ ذكر', FEMALE: '♀ أنثى' }

type TabKey = 'overview' | 'history' | 'appointments' | 'records' | 'billing'

// ═══════════════════════════════════════
// Main Component
// ═══════════════════════════════════════

export default function PatientProfilePage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [patient, setPatient] = useState<PatientProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<TabKey>('overview')

  // Modals
  const [editOpen, setEditOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmDeactivate, setConfirmDeactivate] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  // Appointments pagination
  const [showPastCount, setShowPastCount] = useState(10)

  const loadPatient = useCallback(async () => {
    setLoading(true)
    const result = await getPatientProfile(id)
    if (result.success) {
      setPatient(result.data as unknown as PatientProfile)
    }
    setLoading(false)
  }, [id])

  useEffect(() => { loadPatient() }, [loadPatient])

  // Actions
  const handleToggleStatus = async () => {
    if (!patient) return
    const result = await togglePatientStatus(patient.id, !patient.isActive)
    if (result.success) {
      toast.success(result.message || 'تم التحديث')
      loadPatient()
    } else toast.error(result.error)
  }

  const handleDelete = async () => {
    if (!patient) return
    const result = await deletePatient(patient.id)
    if (result.success) {
      toast.success('تم حذف المريض')
      router.push('/dashboard/patients')
    } else toast.error(result.error)
  }

  // Loading
  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="skeleton h-8 w-48" />
        <div className="skeleton h-48 rounded-xl" />
        <div className="grid grid-cols-4 gap-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-20 rounded-xl" />)}</div>
        <div className="skeleton h-64 rounded-xl" />
      </div>
    )
  }

  if (!patient) {
    return (
      <div className="flex flex-col items-center py-20">
        <AlertTriangle size={40} className="text-[var(--warning)] mb-4" />
        <h2 className="text-lg font-bold">المريض غير موجود</h2>
        <Link href="/dashboard/patients" className="text-sm text-[var(--primary)] mt-2 hover:underline">العودة للقائمة</Link>
      </div>
    )
  }

  const age = patient.dob ? calculateAge(patient.dob as unknown as string) : null
  const insurance = patient.insuranceInfos[0] || null
  const currency = patient.invoices.length > 0 ? patient.invoices[0].currency : 'SAR'
  const now = new Date()

  // Split appointments
  const upcomingAppointments = patient.appointments
    .filter(a => ['PENDING', 'CONFIRMED'].includes(a.status) && new Date(a.scheduledAt) > now)
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
  const pastAppointments = patient.appointments
    .filter(a => !(['PENDING', 'CONFIRMED'].includes(a.status) && new Date(a.scheduledAt) > now))
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())

  const nextAppointment = upcomingAppointments[0] || null
  const latestRecord = patient.medicalRecords[0] || null

  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: 'overview', label: 'نظرة عامة', icon: <User size={14} /> },
    { key: 'history', label: 'التاريخ الطبي', icon: <Activity size={14} /> },
    { key: 'appointments', label: 'المواعيد', icon: <Calendar size={14} /> },
    { key: 'records', label: 'السجلات', icon: <FileHeart size={14} /> },
    { key: 'billing', label: 'الفواتير', icon: <Receipt size={14} /> },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Back */}
      <button onClick={() => router.push('/dashboard/patients')}
        className="flex items-center gap-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--primary)] transition-colors"
      >
        <ArrowRight size={16} className="rtl:rotate-180" /> العودة لقائمة المرضى
      </button>

      {/* ═══════════ Header Card ═══════════ */}
      <div className="card p-6">
        <div className="flex flex-col sm:flex-row items-start gap-5">
          {/* Avatar */}
          <div className="w-20 h-20 rounded-2xl gradient-primary flex items-center justify-center text-white text-2xl font-bold flex-shrink-0 relative">
            {patient.avatar ? <img src={patient.avatar} alt="" className="w-full h-full rounded-2xl object-cover" /> : patient.nameAr.charAt(0)}
            <span className={cn('absolute -bottom-1 -end-1 w-5 h-5 border-3 border-white rounded-full', patient.isActive ? 'bg-emerald-500' : 'bg-red-500')} />
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl font-bold text-[var(--text-primary)]">{patient.nameAr}</h1>
              <StatusBadge status={patient.isActive ? 'ACTIVE' : 'INACTIVE'} size="sm" locale="ar" />
            </div>
            <p className="text-sm text-[var(--text-secondary)]">{patient.name}</p>
            <p className="text-[10px] font-mono text-[var(--text-muted)] mt-0.5">#{patient.id.slice(0, 12)}...</p>

            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-[var(--text-muted)]">
              {patient.gender && <span>{genderLabels[patient.gender] || patient.gender}</span>}
              {age && <span>• {age.display}</span>}
              {patient.bloodType && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-50 text-red-700 rounded-full text-[10px] font-semibold">
                  <Droplets size={10} /> {bloodTypeMap[patient.bloodType] || patient.bloodType}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-[var(--text-muted)]">
              <span className="flex items-center gap-1"><Phone size={11} /> {formatPhone(patient.phone)}</span>
              {patient.email && <span className="flex items-center gap-1"><Mail size={11} /> {patient.email}</span>}
              {insurance && (
                <span className="flex items-center gap-1 px-2 py-0.5 bg-purple-50 text-purple-700 rounded-full text-[10px] font-semibold">
                  <Shield size={10} /> {insurance.provider} ({insurance.coveragePercentage}%)
                </span>
              )}
              {patient.stats.lastVisit && (
                <span className="flex items-center gap-1">
                  <Clock size={11} /> آخر زيارة: {formatRelativeTime(patient.stats.lastVisit)}
                </span>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <button onClick={() => setEditOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[var(--border)] rounded-lg hover:bg-[var(--bg-secondary)] transition-colors"
            ><Pencil size={12} /> تعديل</button>
            <Link href={`/dashboard/appointments/new?patientId=${patient.id}`}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white gradient-primary rounded-lg hover:opacity-90 transition-all"
            ><Plus size={12} /> موعد جديد</Link>
            <div className="relative">
              <button onClick={() => setMenuOpen(!menuOpen)} className="p-2 rounded-lg border border-[var(--border)] hover:bg-[var(--bg-secondary)] transition-colors text-[var(--text-secondary)]">
                <MoreVertical size={16} />
              </button>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                  <div className="absolute start-0 top-full mt-1 w-52 bg-white rounded-xl shadow-xl border border-[var(--border)] z-50 py-1 animate-fade-in">
                    <button onClick={() => { setMenuOpen(false); setConfirmDeactivate(true) }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-[var(--bg-secondary)] transition-colors text-start"
                    >
                      {patient.isActive ? <UserX size={15} className="text-amber-600" /> : <UserCheck size={15} className="text-emerald-600" />}
                      {patient.isActive ? 'تعطيل كنشط' : 'تفعيل كنشط'}
                    </button>
                    <div className="border-t border-[var(--border-light)] my-1" />
                    <button onClick={() => { setMenuOpen(false); setConfirmDelete(true) }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-red-50 text-red-600 transition-colors text-start"
                    ><Trash2 size={15} /> حذف المريض</button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ═══════════ Allergy / Chronic Banners ═══════════ */}
      {patient.allergies.length > 0 && (
        <div className="flex items-center gap-3 p-3 bg-red-50 border border-red-200 rounded-xl">
          <AlertTriangle size={16} className="text-red-600 flex-shrink-0" />
          <div className="flex-1">
            <span className="text-xs font-semibold text-red-700">⚠️ حساسية: </span>
            {patient.allergies.map((a, i) => (
              <span key={i} className="inline-flex items-center px-2 py-0.5 bg-red-100 text-red-700 rounded-full text-[10px] font-semibold mx-0.5">{a}</span>
            ))}
          </div>
        </div>
      )}
      {patient.chronicConditions.length > 0 && (
        <div className="flex items-center gap-3 p-3 bg-amber-50 border border-amber-200 rounded-xl">
          <Info size={16} className="text-amber-600 flex-shrink-0" />
          <div className="flex-1">
            <span className="text-xs font-semibold text-amber-700">ℹ️ أمراض مزمنة: </span>
            {patient.chronicConditions.map((c, i) => (
              <span key={i} className="inline-flex items-center px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full text-[10px] font-semibold mx-0.5">{c}</span>
            ))}
          </div>
        </div>
      )}

      {/* ═══════════ Stats Row ═══════════ */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard label="إجمالي الزيارات" value={patient.stats.totalVisits} icon={<Calendar size={20} />} iconBg="bg-blue-50 text-blue-600" />
        <KPICard label="القادمة" value={patient.stats.upcomingCount} icon={<Clock size={20} />} iconBg="bg-purple-50 text-purple-600" />
        <KPICard label="إجمالي المدفوع" value={formatCurrency(patient.stats.totalPaid, currency)} icon={<Receipt size={20} />} iconBg="bg-emerald-50 text-emerald-600" />
        <KPICard
          label="الرصيد المستحق"
          value={patient.stats.totalDue > 0 ? formatCurrency(patient.stats.totalDue, currency) : 'مسوّى ✓'}
          icon={<Receipt size={20} />}
          iconBg={patient.stats.totalDue > 0 ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'}
        />
      </div>

      {/* ═══════════ Tabs ═══════════ */}
      <div className="flex gap-1 border-b border-[var(--border)] overflow-x-auto">
        {tabs.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={cn('flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-all whitespace-nowrap',
              activeTab === tab.key ? 'border-[var(--primary)] text-[var(--primary)]' : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
            )}
          >{tab.icon} {tab.label}</button>
        ))}
      </div>

      {/* ═══════════════════════════════════ */}
      {/* Tab Content                         */}
      {/* ═══════════════════════════════════ */}

      {/* ── Tab 1: Overview ── */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left column */}
          <div className="space-y-6">
            {/* Personal Info */}
            <div className="card">
              <div className="card-header"><h3 className="text-sm font-semibold">المعلومات الشخصية</h3></div>
              <div className="card-body space-y-3">
                <InfoRow label="الاسم (EN)" value={patient.name} dir="ltr" />
                <InfoRow label="الاسم (عربي)" value={patient.nameAr} />
                <InfoRow label="تاريخ الميلاد" value={patient.dob ? `${formatDate(patient.dob, 'ar')} (${age?.display || ''})` : '—'} />
                <InfoRow label="الجنس" value={patient.gender ? genderLabels[patient.gender] : '—'} />
                <InfoRow label="رقم الهوية" value={patient.nationalId || '—'} dir="ltr" />
                <InfoRow label="الهاتف" value={formatPhone(patient.phone)} dir="ltr" />
                <InfoRow label="البريد" value={patient.email || '—'} dir="ltr" />
              </div>
            </div>

            {/* Medical Info */}
            <div className="card">
              <div className="card-header"><h3 className="text-sm font-semibold">المعلومات الطبية</h3></div>
              <div className="card-body space-y-3">
                <InfoRow label="فصيلة الدم">
                  {patient.bloodType ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-50 text-red-700 rounded-full text-xs font-semibold">
                      <Droplets size={10} /> {bloodTypeMap[patient.bloodType] || patient.bloodType}
                    </span>
                  ) : <span className="text-sm text-[var(--text-muted)]">—</span>}
                </InfoRow>
                <InfoRow label="الحساسية">
                  {patient.allergies.length > 0 ? (
                    <div className="flex flex-wrap gap-1">{patient.allergies.map((a, i) => <span key={i} className="px-2 py-0.5 bg-red-50 text-red-700 rounded-full text-[10px] font-medium">{a}</span>)}</div>
                  ) : <span className="text-xs text-[var(--text-muted)]">لا توجد</span>}
                </InfoRow>
                <InfoRow label="أمراض مزمنة">
                  {patient.chronicConditions.length > 0 ? (
                    <div className="flex flex-wrap gap-1">{patient.chronicConditions.map((c, i) => <span key={i} className="px-2 py-0.5 bg-amber-50 text-amber-700 rounded-full text-[10px] font-medium">{c}</span>)}</div>
                  ) : <span className="text-xs text-[var(--text-muted)]">لا توجد</span>}
                </InfoRow>
                {patient.notes && <InfoRow label="ملاحظات" value={patient.notes} />}
              </div>
            </div>

            {/* Emergency Contact */}
            <div className="card">
              <div className="card-header"><h3 className="text-sm font-semibold">جهة اتصال الطوارئ</h3></div>
              <div className="card-body space-y-3">
                {patient.emergencyContactName ? (
                  <>
                    <InfoRow label="الاسم" value={patient.emergencyContactName} />
                    <InfoRow label="الهاتف" value={patient.emergencyContactPhone || '—'} dir="ltr" />
                    <InfoRow label="صلة القرابة" value={patient.emergencyContactRelation || '—'} />
                  </>
                ) : (
                  <p className="text-xs text-[var(--text-muted)] py-2">لم يتم تسجيل جهة اتصال طوارئ</p>
                )}
              </div>
            </div>
          </div>

          {/* Right column */}
          <div className="space-y-6">
            {/* Insurance */}
            <div className="card">
              <div className="card-header"><h3 className="text-sm font-semibold flex items-center gap-2"><Shield size={14} className="text-purple-600" /> التأمين</h3></div>
              <div className="card-body">
                {insurance ? (
                  <div className="space-y-2">
                    <InfoRow label="المزود" value={insurance.provider} />
                    <InfoRow label="رقم الوثيقة" value={insurance.policyNumber} dir="ltr" />
                    <InfoRow label="التغطية" value={`${insurance.coveragePercentage}%`} />
                    <InfoRow label="صالح حتى" value={insurance.validUntil ? formatDate(insurance.validUntil, 'ar') : '—'} />
                    <InfoRow label="الحالة">
                      {insurance.isActive ? (
                        <span className="text-xs text-emerald-600 font-semibold">● نشط</span>
                      ) : (
                        <span className="text-xs text-red-600 font-semibold">✕ منتهي</span>
                      )}
                    </InfoRow>
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-xs text-[var(--text-muted)]">لا يوجد تأمين مسجل</p>
                  </div>
                )}
              </div>
            </div>

            {/* Next Appointment */}
            <div className="card">
              <div className="card-header"><h3 className="text-sm font-semibold flex items-center gap-2"><Calendar size={14} className="text-blue-600" /> الموعد القادم</h3></div>
              <div className="card-body">
                {nextAppointment ? (
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600"><Calendar size={16} /></div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{formatDate(nextAppointment.scheduledAt, 'ar')}</p>
                      <p className="text-xs text-[var(--text-muted)]">{nextAppointment.doctor.user.nameAr} · {typeLabels[nextAppointment.type]?.ar}</p>
                      <StatusBadge status={nextAppointment.status} size="sm" locale="ar" />
                    </div>
                    <Link href={`/dashboard/appointments/${nextAppointment.id}`} className="text-[var(--primary)] hover:underline text-xs">عرض</Link>
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-xs text-[var(--text-muted)] mb-2">لا توجد مواعيد قادمة</p>
                    <Link href={`/dashboard/appointments/new?patientId=${patient.id}`}
                      className="text-xs text-[var(--primary)] font-semibold hover:underline"
                    >+ حجز موعد</Link>
                  </div>
                )}
              </div>
            </div>

            {/* Recent Medical Record */}
            <div className="card">
              <div className="card-header"><h3 className="text-sm font-semibold flex items-center gap-2"><FileHeart size={14} className="text-purple-600" /> آخر سجل طبي</h3></div>
              <div className="card-body">
                {latestRecord ? (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">{formatDate(latestRecord.createdAt, 'ar')}</p>
                    <p className="text-xs text-[var(--text-muted)]">{latestRecord.doctor.user.nameAr}</p>
                    {latestRecord.chiefComplaintAr && <p className="text-xs">الشكوى: {latestRecord.chiefComplaintAr}</p>}
                    {Array.isArray(latestRecord.diagnoses) && (latestRecord.diagnoses as Diagnosis[]).length > 0 && (
                      <p className="text-xs text-[var(--text-secondary)]">
                        التشخيص: {(latestRecord.diagnoses as Diagnosis[]).map(d => d.descriptionAr || d.description).join(' · ')}
                      </p>
                    )}
                    <Link href={`/dashboard/medical-records/${latestRecord.id}`} className="text-xs text-[var(--primary)] font-semibold hover:underline inline-flex items-center gap-1">
                      عرض السجل <ExternalLink size={10} />
                    </Link>
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-muted)] py-2">لا توجد سجلات طبية بعد</p>
                )}
              </div>
            </div>

            {/* Registration Info */}
            <div className="card">
              <div className="card-header"><h3 className="text-sm font-semibold">معلومات التسجيل</h3></div>
              <div className="card-body space-y-2">
                <InfoRow label="تاريخ التسجيل" value={formatDate(patient.registeredAt, 'ar')} />
                <InfoRow label="الرقم" value={patient.id} dir="ltr" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Tab 2: Medical History ── */}
      {activeTab === 'history' && (
        <div className="card">
          <div className="card-header"><h3 className="text-sm font-semibold">التاريخ الطبي</h3></div>
          <div className="card-body">
            <MedicalHistoryTimeline patientId={patient.id} />
          </div>
        </div>
      )}

      {/* ── Tab 3: Appointments ── */}
      {activeTab === 'appointments' && (
        <div className="space-y-6">
          {/* Upcoming */}
          <div className="card">
            <div className="card-header bg-blue-50/50 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-blue-700 flex items-center gap-2"><Calendar size={14} /> المواعيد القادمة ({upcomingAppointments.length})</h3>
              <Link href={`/dashboard/appointments/new?patientId=${patient.id}`}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-all"
              ><Plus size={12} /> حجز موعد</Link>
            </div>
            <div className="card-body p-0">
              {upcomingAppointments.length === 0 ? (
                <div className="text-center py-8"><p className="text-sm text-[var(--text-muted)]">لا توجد مواعيد قادمة</p></div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="data-table w-full">
                    <thead><tr><th>التاريخ</th><th>الوقت</th><th>الطبيب</th><th>النوع</th><th>المدة</th><th>الحالة</th><th></th></tr></thead>
                    <tbody>
                      {upcomingAppointments.map(apt => (
                        <tr key={apt.id} className="cursor-pointer" onClick={() => router.push(`/dashboard/appointments/${apt.id}`)}>
                          <td className="text-xs">{formatDate(apt.scheduledAt, 'ar')}</td>
                          <td className="text-xs font-mono">{new Date(apt.scheduledAt).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}</td>
                          <td className="text-xs">{apt.doctor.user.nameAr}</td>
                          <td><span className={cn('px-2 py-0.5 rounded-full text-[10px] font-medium', typeLabels[apt.type]?.color)}>{typeLabels[apt.type]?.ar}</span></td>
                          <td className="text-xs">{apt.duration} دقيقة</td>
                          <td><StatusBadge status={apt.status} size="sm" locale="ar" /></td>
                          <td><ExternalLink size={12} className="text-[var(--text-muted)]" /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Past */}
          <div className="card">
            <div className="card-header"><h3 className="text-sm font-semibold">المواعيد السابقة ({pastAppointments.length})</h3></div>
            <div className="card-body p-0">
              {pastAppointments.length === 0 ? (
                <div className="text-center py-8"><p className="text-sm text-[var(--text-muted)]">لا توجد مواعيد سابقة</p></div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="data-table w-full">
                      <thead><tr><th>التاريخ</th><th>الطبيب</th><th>النوع</th><th>الحالة</th><th>سجل</th><th>فاتورة</th></tr></thead>
                      <tbody>
                        {pastAppointments.slice(0, showPastCount).map(apt => (
                          <tr key={apt.id} className="cursor-pointer" onClick={() => router.push(`/dashboard/appointments/${apt.id}`)}>
                            <td className="text-xs">{formatDate(apt.scheduledAt, 'ar')}</td>
                            <td className="text-xs">{apt.doctor.user.nameAr}</td>
                            <td><span className={cn('px-2 py-0.5 rounded-full text-[10px] font-medium', typeLabels[apt.type]?.color)}>{typeLabels[apt.type]?.ar}</span></td>
                            <td><StatusBadge status={apt.status} size="sm" locale="ar" /></td>
                            <td>
                              {apt.medicalRecord ? (
                                <Link href={`/dashboard/medical-records/${apt.medicalRecord.id}`}
                                  onClick={e => e.stopPropagation()} className="text-[10px] text-[var(--primary)] hover:underline"
                                >عرض</Link>
                              ) : apt.status === 'COMPLETED' ? (
                                <Link href={`/dashboard/medical-records/new?appointmentId=${apt.id}&patientId=${patient.id}`}
                                  onClick={e => e.stopPropagation()} className="text-[10px] text-emerald-600 hover:underline"
                                >+ إنشاء</Link>
                              ) : <span className="text-[10px] text-[var(--text-muted)]">—</span>}
                            </td>
                            <td>
                              {apt.invoices.length > 0 ? (
                                <Link href={`/dashboard/billing/invoices/${apt.invoices[0].id}`}
                                  onClick={e => e.stopPropagation()} className="text-[10px] text-[var(--primary)] hover:underline"
                                >عرض</Link>
                              ) : apt.status === 'COMPLETED' ? (
                                <Link href={`/dashboard/billing/invoices/new?appointmentId=${apt.id}&patientId=${patient.id}`}
                                  onClick={e => e.stopPropagation()} className="text-[10px] text-teal-600 hover:underline"
                                >+ إنشاء</Link>
                              ) : <span className="text-[10px] text-[var(--text-muted)]">—</span>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {pastAppointments.length > showPastCount && (
                    <div className="text-center py-3 border-t border-[var(--border-light)]">
                      <button onClick={() => setShowPastCount(prev => prev + 10)} className="text-xs text-[var(--primary)] font-medium hover:underline flex items-center gap-1 mx-auto">
                        <ChevronDown size={14} /> عرض المزيد
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Tab 4: Medical Records ── */}
      {activeTab === 'records' && (
        <div className="space-y-6">
          {/* Records */}
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">السجلات الطبية ({patient.medicalRecords.length})</h3>
            <Link href={`/dashboard/medical-records/new?patientId=${patient.id}`}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white gradient-primary rounded-lg hover:opacity-90 transition-all"
            ><Plus size={12} /> سجل جديد</Link>
          </div>

          {patient.medicalRecords.length === 0 ? (
            <div className="card p-8 text-center">
              <FileHeart size={40} className="mx-auto text-[var(--text-muted)] mb-3" />
              <p className="text-sm text-[var(--text-muted)]">لا توجد سجلات طبية بعد</p>
            </div>
          ) : (
            <div className="space-y-3">
              {patient.medicalRecords.map(rec => {
                const vitals = rec.vitals as Vitals | null
                const diagnoses = Array.isArray(rec.diagnoses) ? rec.diagnoses as Diagnosis[] : []
                const meds = rec.prescription?.medications ? (Array.isArray(rec.prescription.medications) ? rec.prescription.medications as Medication[] : []) : []
                return (
                  <div key={rec.id} className="card p-4 hover:shadow-md transition-all cursor-pointer" onClick={() => router.push(`/dashboard/medical-records/${rec.id}`)}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center text-purple-600 flex-shrink-0"><FileHeart size={16} /></div>
                        <div>
                          <p className="text-sm font-medium text-[var(--text-primary)]">{formatDate(rec.createdAt, 'ar')}</p>
                          <p className="text-xs text-[var(--text-muted)]">{rec.doctor.user.nameAr}</p>
                        </div>
                      </div>
                      <ExternalLink size={14} className="text-[var(--text-muted)] flex-shrink-0 mt-1" />
                    </div>
                    {(rec.chiefComplaintAr || rec.chiefComplaint) && (
                      <p className="text-xs text-[var(--text-secondary)] mt-2">الشكوى: {rec.chiefComplaintAr || rec.chiefComplaint}</p>
                    )}
                    {diagnoses.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {diagnoses.map((d, i) => (
                          <span key={i} className={cn('px-2 py-0.5 rounded-full text-[10px] font-medium',
                            d.isPrimary ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-600'
                          )}>{d.icd10Code} · {d.descriptionAr || d.description}</span>
                        ))}
                      </div>
                    )}
                    {vitals && (
                      <p className="text-[10px] text-[var(--text-muted)] mt-2">
                        {vitals.bp_systolic && vitals.bp_diastolic && `BP ${vitals.bp_systolic}/${vitals.bp_diastolic}`}
                        {vitals.heartRate && ` · HR ${vitals.heartRate}`}
                        {vitals.temp && ` · Temp ${vitals.temp}°C`}
                        {vitals.bmi && ` · BMI ${vitals.bmi}`}
                      </p>
                    )}
                    {meds.length > 0 && <p className="text-[10px] text-[var(--text-muted)] mt-1">💊 {meds.length} أدوية موصوفة</p>}
                  </div>
                )
              })}
            </div>
          )}

          {/* Prescriptions */}
          {patient.prescriptions.length > 0 && (
            <div className="card mt-6">
              <div className="card-header"><h3 className="text-sm font-semibold">الوصفات الطبية ({patient.prescriptions.length})</h3></div>
              <div className="card-body p-0">
                <div className="overflow-x-auto">
                  <table className="data-table w-full">
                    <thead><tr><th>الرقم المرجعي</th><th>التاريخ</th><th>عدد الأدوية</th><th></th></tr></thead>
                    <tbody>
                      {patient.prescriptions.map(rx => {
                        const meds = Array.isArray(rx.medications) ? rx.medications as Medication[] : []
                        return (
                          <tr key={rx.id} className="cursor-pointer" onClick={() => router.push(`/dashboard/medical-records/${rx.medicalRecordId}`)}>
                            <td className="font-mono text-xs">{rx.referenceNumber}</td>
                            <td className="text-xs">{formatDate(rx.issuedAt, 'ar')}</td>
                            <td className="text-xs">{meds.length} أدوية</td>
                            <td><ExternalLink size={12} className="text-[var(--text-muted)]" /></td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Tab 5: Billing ── */}
      {activeTab === 'billing' && <PatientBillingTab patient={patient} />}

      {/* ═══════════ Modals ═══════════ */}
      {patient && <EditPatientModal patient={patient} open={editOpen} onOpenChange={setEditOpen} onSuccess={loadPatient} />}

      <ConfirmDialog
        open={confirmDeactivate}
        onClose={() => setConfirmDeactivate(false)}
        onConfirm={handleToggleStatus}
        title={patient.isActive ? 'تعطيل المريض' : 'تفعيل المريض'}
        message={patient.isActive ? 'هل تريد تعطيل هذا المريض؟' : 'هل تريد تفعيل هذا المريض؟'}
        confirmLabel={patient.isActive ? 'تعطيل' : 'تفعيل'}
        destructive={patient.isActive}
      />

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        title="حذف المريض"
        message="هل أنت متأكد من حذف هذا المريض؟ سيتم حذف جميع بياناته."
        confirmLabel="حذف"
        destructive
      />
    </div>
  )
}

// ═══════════════════════════════════════
// Sub-Components
// ═══════════════════════════════════════

function InfoRow({ label, value, dir, children }: { label: string; value?: string; dir?: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-4 py-1.5 border-b border-[var(--border-light)] last:border-0">
      <span className="text-xs text-[var(--text-muted)] w-28 flex-shrink-0 pt-0.5">{label}</span>
      {children || <span className="text-sm text-[var(--text-primary)] font-medium" dir={dir}>{value}</span>}
    </div>
  )
}
