'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowRight,
  Stethoscope,
  Heart,
  Thermometer,
  Activity,
  Weight,
  Ruler,
  Wind,
  FileHeart,
  Pill,
  Calendar,
  ClipboardList,
  Home,
  AlertTriangle,
  Pencil,
  Printer,
  User,
  Clock,
  Hash,
  CalendarCheck,
  BriefcaseMedical,
} from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton'
import { getMedicalRecord } from '@/app/actions/medical-records'
import { cn, formatDate, formatDateTime } from '@/lib/utils'
import type { Vitals, Diagnosis, Medication } from '@/types'

// ═══════════════════════════════════════
// Types (matching MedicalRecordDetail from actions)
// ═══════════════════════════════════════

interface RecordDetail {
  id: string
  clinicId: string
  patientId: string
  appointmentId: string | null
  doctorId: string
  vitals: Vitals | null
  chiefComplaint: string | null
  chiefComplaintAr: string | null
  historyOfPresentIllness: string | null
  reviewOfSystems: Record<string, unknown> | null
  diagnoses: Diagnosis[] | null
  clinicalNotes: string | null
  procedures: string[]
  referrals: string[]
  followUpDate: string | null
  followUpNotes: string | null
  homeCareInstructions: string | null
  homeCareInstructionsAr: string | null
  sickLeaveDays: number | null
  sickLeaveFrom: string | null
  sickLeaveTo: string | null
  createdAt: string
  updatedAt?: string
  patient: { id: string; name: string; nameAr: string; phone: string }
  doctor: { id: string; user: { name: string; nameAr: string } }
  appointment: { id: string; scheduledAt: string } | null
  prescription: {
    id: string
    referenceNumber: string
    medications: Medication[]
  } | null
}

// ═══════════════════════════════════════
// Vitals Card Component
// ═══════════════════════════════════════

function VitalsGrid({ vitals }: { vitals: Vitals }) {
  const items = [
    {
      label: 'ضغط الدم',
      value: vitals.bp_systolic && vitals.bp_diastolic
        ? `${vitals.bp_systolic}/${vitals.bp_diastolic}`
        : null,
      unit: 'mmHg',
      icon: <Heart size={16} />,
      color: 'text-red-600 bg-red-50',
    },
    {
      label: 'معدل النبض',
      value: vitals.heartRate ?? null,
      unit: 'نبضة/د',
      icon: <Activity size={16} />,
      color: 'text-pink-600 bg-pink-50',
    },
    {
      label: 'الحرارة',
      value: vitals.temp ?? null,
      unit: '°م',
      icon: <Thermometer size={16} />,
      color: 'text-orange-600 bg-orange-50',
    },
    {
      label: 'تشبع الأكسجين',
      value: vitals.o2sat ?? null,
      unit: '%',
      icon: <Wind size={16} />,
      color: 'text-sky-600 bg-sky-50',
    },
    {
      label: 'الوزن',
      value: vitals.weight ?? null,
      unit: 'كغ',
      icon: <Weight size={16} />,
      color: 'text-indigo-600 bg-indigo-50',
    },
    {
      label: 'الطول',
      value: vitals.height ?? null,
      unit: 'سم',
      icon: <Ruler size={16} />,
      color: 'text-violet-600 bg-violet-50',
    },
    {
      label: 'كتلة الجسم (BMI)',
      value: vitals.bmi ?? null,
      unit: '',
      icon: <Activity size={16} />,
      color: 'text-teal-600 bg-teal-50',
    },
  ]

  const displayItems = items.filter(item => item.value !== null)

  if (displayItems.length === 0) return null

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
      {displayItems.map((item) => (
        <div
          key={item.label}
          className="relative p-3 rounded-xl border border-[var(--border-light)] bg-[var(--bg-primary)] hover:shadow-sm transition-all group"
        >
          <div className="flex items-center gap-2 mb-2">
            <span className={cn('w-7 h-7 rounded-lg flex items-center justify-center', item.color)}>
              {item.icon}
            </span>
            <span className="text-[11px] text-[var(--text-muted)] font-medium">{item.label}</span>
          </div>
          <p className="text-lg font-bold text-[var(--text-primary)]">
            {item.value}
            {item.unit && (
              <span className="text-xs font-normal text-[var(--text-muted)] mr-1">{item.unit}</span>
            )}
          </p>
        </div>
      ))}
    </div>
  )
}

// ═══════════════════════════════════════
// Diagnosis Severity Badge
// ═══════════════════════════════════════

function SeverityBadge({ severity }: { severity: string }) {
  const config: Record<string, { bg: string; text: string; label: string }> = {
    MILD: { bg: 'bg-green-50', text: 'text-green-700', label: 'خفيف' },
    MODERATE: { bg: 'bg-amber-50', text: 'text-amber-700', label: 'متوسط' },
    SEVERE: { bg: 'bg-red-50', text: 'text-red-700', label: 'شديد' },
  }
  const s = config[severity] || config.MILD
  return (
    <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-semibold', s.bg, s.text)}>
      {s.label}
    </span>
  )
}

// ═══════════════════════════════════════
// Section Wrapper
// ═══════════════════════════════════════

function Section({
  icon,
  title,
  children,
  accent = 'emerald',
}: {
  icon: React.ReactNode
  title: string
  children: React.ReactNode
  accent?: string
}) {
  const bgMap: Record<string, string> = {
    emerald: 'bg-emerald-50 text-emerald-600',
    blue: 'bg-blue-50 text-blue-600',
    purple: 'bg-purple-50 text-purple-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
    sky: 'bg-sky-50 text-sky-600',
    indigo: 'bg-indigo-50 text-indigo-600',
  }

  return (
    <div className="card overflow-hidden">
      <div className="card-header flex items-center gap-2.5">
        <span className={cn('w-7 h-7 rounded-lg flex items-center justify-center', bgMap[accent])}>
          {icon}
        </span>
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
      </div>
      <div className="card-body">{children}</div>
    </div>
  )
}

// ═══════════════════════════════════════
// Main Page Component
// ═══════════════════════════════════════

export default function MedicalRecordDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [record, setRecord] = useState<RecordDetail | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      const result = await getMedicalRecord(id)
      if (result.success) {
        setRecord(result.data as unknown as RecordDetail)
      } else {
        setError(result.error)
      }
      setLoading(false)
    }
    load()
  }, [id])

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
        <PageHeader title="السجل الطبي" subtitle="جارٍ التحميل..." />
        <LoadingSkeleton type="form" rows={6} />
      </div>
    )
  }

  if (error || !record) {
    return (
      <div className="flex flex-col items-center py-20 animate-fade-in">
        <AlertTriangle size={40} className="text-[var(--warning)] mb-4" />
        <h2 className="text-lg font-bold text-[var(--text-primary)]">
          {error || 'السجل الطبي غير موجود'}
        </h2>
        <Link
          href="/dashboard/medical-records"
          className="text-sm text-[var(--primary)] mt-2 hover:underline"
        >
          العودة للقائمة
        </Link>
      </div>
    )
  }

  const vitals = record.vitals as Vitals | null
  const diagnoses = record.diagnoses as Diagnosis[] | null
  const prescription = record.prescription
  const medications = prescription?.medications as Medication[] | null

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      {/* Header */}
      <PageHeader title="السجل الطبي" subtitle={`تفاصيل السجل — ${record.patient.nameAr}`}>
        <button
          onClick={() => router.push(`/dashboard/medical-records`)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[var(--border)] rounded-lg hover:bg-[var(--bg-secondary)] transition-colors"
        >
          <ArrowRight size={12} />
          العودة
        </button>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[var(--border)] rounded-lg hover:bg-[var(--bg-secondary)] transition-colors"
        >
          <Printer size={12} />
          طباعة
        </button>
      </PageHeader>

      {/* Patient & Doctor Info Card */}
      <div className="card p-5">
        <div className="flex flex-col sm:flex-row gap-6">
          {/* Patient */}
          <div className="flex items-start gap-3 flex-1">
            <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center text-white text-lg font-bold flex-shrink-0">
              {record.patient.nameAr?.charAt(0)}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--text-primary)]">{record.patient.nameAr}</p>
              <p className="text-xs text-[var(--text-muted)]">{record.patient.name}</p>
              <Link
                href={`/dashboard/patients/${record.patient.id}`}
                className="text-[11px] text-[var(--primary)] hover:underline mt-1 inline-flex items-center gap-1"
              >
                <User size={10} /> عرض ملف المريض
              </Link>
            </div>
          </div>

          {/* Divider */}
          <div className="hidden sm:block w-px bg-[var(--border-light)]" />

          {/* Doctor */}
          <div className="flex items-start gap-3 flex-1">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 flex-shrink-0">
              <Stethoscope size={20} />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[var(--text-muted)] mb-0.5">الطبيب المعالج</p>
              <p className="text-sm font-semibold text-[var(--text-primary)]">{record.doctor.user.nameAr}</p>
              <p className="text-xs text-[var(--text-muted)]">{record.doctor.user.name}</p>
            </div>
          </div>

          {/* Divider */}
          <div className="hidden sm:block w-px bg-[var(--border-light)]" />

          {/* Date & Appointment */}
          <div className="flex items-start gap-3 flex-1">
            <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 flex-shrink-0">
              <Calendar size={20} />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[var(--text-muted)] mb-0.5">تاريخ الإنشاء</p>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {formatDate(record.createdAt, 'ar')}
              </p>
              {record.appointment && (
                <Link
                  href={`/dashboard/appointments`}
                  className="text-[11px] text-[var(--primary)] hover:underline mt-1 inline-flex items-center gap-1"
                >
                  <CalendarCheck size={10} /> عرض الموعد المرتبط
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Chief Complaint */}
      {(record.chiefComplaint || record.chiefComplaintAr) && (
        <Section icon={<ClipboardList size={16} />} title="الشكوى الرئيسية" accent="red">
          <div className="space-y-2">
            {record.chiefComplaintAr && (
              <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                {record.chiefComplaintAr}
              </p>
            )}
            {record.chiefComplaint && record.chiefComplaint !== record.chiefComplaintAr && (
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed" dir="ltr">
                {record.chiefComplaint}
              </p>
            )}
          </div>
        </Section>
      )}

      {/* Vitals */}
      {vitals && <Section icon={<Activity size={16} />} title="العلامات الحيوية" accent="emerald">
        <VitalsGrid vitals={vitals} />
      </Section>}

      {/* History of Present Illness */}
      {record.historyOfPresentIllness && (
        <Section icon={<FileHeart size={16} />} title="تاريخ المرض الحالي" accent="blue">
          <p className="text-sm text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap">
            {record.historyOfPresentIllness}
          </p>
        </Section>
      )}

      {/* Diagnoses */}
      {diagnoses && diagnoses.length > 0 && (
        <Section icon={<BriefcaseMedical size={16} />} title="التشخيصات" accent="purple">
          <div className="space-y-3">
            {diagnoses.map((dx, i) => (
              <div
                key={i}
                className={cn(
                  'p-3 rounded-xl border transition-all',
                  dx.isPrimary
                    ? 'border-purple-200 bg-purple-50/50'
                    : 'border-[var(--border-light)] bg-[var(--bg-primary)]'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-xs px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded font-semibold">
                        {dx.icd10Code}
                      </span>
                      {dx.isPrimary && (
                        <span className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded-full text-[10px] font-semibold">
                          رئيسي
                        </span>
                      )}
                      <SeverityBadge severity={dx.severity} />
                    </div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">{dx.descriptionAr}</p>
                    {dx.description && (
                      <p className="text-xs text-[var(--text-muted)] mt-0.5" dir="ltr">
                        {dx.description}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* Clinical Notes */}
      {record.clinicalNotes && (
        <Section icon={<ClipboardList size={16} />} title="الملاحظات السريرية" accent="indigo">
          <div
            className="text-sm text-[var(--text-primary)] leading-relaxed prose prose-sm max-w-none"
            dangerouslySetInnerHTML={{ __html: record.clinicalNotes }}
          />
        </Section>
      )}

      {/* Procedures & Referrals */}
      {(record.procedures.length > 0 || record.referrals.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {record.procedures.length > 0 && (
            <Section icon={<Stethoscope size={16} />} title="الإجراءات" accent="sky">
              <div className="flex flex-wrap gap-2">
                {record.procedures.map((proc, i) => (
                  <span
                    key={i}
                    className="px-3 py-1.5 bg-sky-50 text-sky-700 rounded-lg text-xs font-medium border border-sky-100"
                  >
                    {proc}
                  </span>
                ))}
              </div>
            </Section>
          )}
          {record.referrals.length > 0 && (
            <Section icon={<ArrowRight size={16} />} title="الإحالات" accent="amber">
              <div className="flex flex-wrap gap-2">
                {record.referrals.map((ref, i) => (
                  <span
                    key={i}
                    className="px-3 py-1.5 bg-amber-50 text-amber-700 rounded-lg text-xs font-medium border border-amber-100"
                  >
                    {ref}
                  </span>
                ))}
              </div>
            </Section>
          )}
        </div>
      )}

      {/* Prescription */}
      {prescription && medications && medications.length > 0 && (
        <Section icon={<Pill size={16} />} title="الوصفة الطبية" accent="purple">
          <div className="flex items-center gap-2 mb-4">
            <Hash size={12} className="text-[var(--text-muted)]" />
            <span className="font-mono text-xs text-[var(--text-muted)]">
              {prescription.referenceNumber}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border-light)]">
                  <th className="text-right py-2 px-3 text-xs font-semibold text-[var(--text-muted)]">#</th>
                  <th className="text-right py-2 px-3 text-xs font-semibold text-[var(--text-muted)]">الدواء</th>
                  <th className="text-right py-2 px-3 text-xs font-semibold text-[var(--text-muted)]">الجرعة</th>
                  <th className="text-right py-2 px-3 text-xs font-semibold text-[var(--text-muted)]">التكرار</th>
                  <th className="text-right py-2 px-3 text-xs font-semibold text-[var(--text-muted)]">المدة</th>
                  <th className="text-right py-2 px-3 text-xs font-semibold text-[var(--text-muted)]">التعليمات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-light)]">
                {medications.map((med, i) => (
                  <tr key={i} className="hover:bg-[var(--surface-hover)] transition-colors">
                    <td className="py-2.5 px-3 text-xs text-[var(--text-muted)]">{i + 1}</td>
                    <td className="py-2.5 px-3">
                      <p className="font-medium text-[var(--text-primary)]">{med.nameAr || med.name}</p>
                      {med.name && med.nameAr && (
                        <p className="text-[11px] text-[var(--text-muted)]" dir="ltr">{med.name}</p>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-[var(--text-secondary)]">{med.dosage || '—'}</td>
                    <td className="py-2.5 px-3 text-[var(--text-secondary)]">{med.frequency || '—'}</td>
                    <td className="py-2.5 px-3 text-[var(--text-secondary)]">{med.duration || '—'}</td>
                    <td className="py-2.5 px-3 text-[var(--text-secondary)] max-w-[200px]">
                      {med.instructionsAr || med.instructions || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      {/* Follow-up & Sick Leave */}
      {(record.followUpDate || record.sickLeaveDays) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {record.followUpDate && (
            <Section icon={<CalendarCheck size={16} />} title="موعد المتابعة" accent="blue">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Calendar size={14} className="text-blue-500" />
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {formatDate(record.followUpDate, 'ar')}
                  </p>
                </div>
                {record.followUpNotes && (
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {record.followUpNotes}
                  </p>
                )}
              </div>
            </Section>
          )}

          {record.sickLeaveDays && (
            <Section icon={<BriefcaseMedical size={16} />} title="إجازة مرضية" accent="amber">
              <div className="space-y-2">
                <div className="flex items-center gap-4">
                  <div>
                    <p className="text-2xl font-bold text-[var(--text-primary)]">{record.sickLeaveDays}</p>
                    <p className="text-xs text-[var(--text-muted)]">يوم</p>
                  </div>
                  {record.sickLeaveFrom && record.sickLeaveTo && (
                    <div className="text-xs text-[var(--text-secondary)] space-y-1">
                      <p>من: {formatDate(record.sickLeaveFrom, 'ar')}</p>
                      <p>إلى: {formatDate(record.sickLeaveTo, 'ar')}</p>
                    </div>
                  )}
                </div>
              </div>
            </Section>
          )}
        </div>
      )}

      {/* Home Care Instructions */}
      {(record.homeCareInstructions || record.homeCareInstructionsAr) && (
        <Section icon={<Home size={16} />} title="تعليمات الرعاية المنزلية" accent="sky">
          <div className="space-y-2">
            {record.homeCareInstructionsAr && (
              <div
                className="text-sm text-[var(--text-primary)] leading-relaxed prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{ __html: record.homeCareInstructionsAr }}
              />
            )}
            {record.homeCareInstructions && record.homeCareInstructions !== record.homeCareInstructionsAr && (
              <div
                className="text-sm text-[var(--text-secondary)] leading-relaxed prose prose-sm max-w-none mt-2 pt-2 border-t border-[var(--border-light)]"
                dir="ltr"
                dangerouslySetInnerHTML={{ __html: record.homeCareInstructions }}
              />
            )}
          </div>
        </Section>
      )}

      {/* Footer Timestamps */}
      <div className="flex items-center justify-center gap-4 py-4 text-[11px] text-[var(--text-muted)]">
        <span className="flex items-center gap-1">
          <Clock size={11} />
          أُنشئ: {formatDateTime(record.createdAt, 'ar')}
        </span>
        {record.updatedAt && record.updatedAt !== record.createdAt && (
          <>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Pencil size={11} />
              آخر تعديل: {formatDateTime(record.updatedAt, 'ar')}
            </span>
          </>
        )}
      </div>
    </div>
  )
}
