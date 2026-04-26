'use client'

import { useState, useTransition } from 'react'
import { X, Loader2, Save } from 'lucide-react'
import { updateStaffMember } from '@/app/actions/staff'
import type { StaffProfile } from '@/app/actions/staff'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

// ═══════════════════════════════════════
// Types
// ═══════════════════════════════════════

interface EditStaffModalProps {
  staff: StaffProfile
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

const roleOptions = [
  { value: 'DOCTOR', labelAr: 'طبيب', labelEn: 'Doctor' },
  { value: 'RECEPTIONIST', labelAr: 'استقبال', labelEn: 'Receptionist' },
  { value: 'NURSE', labelAr: 'ممرض/ة', labelEn: 'Nurse' },
  { value: 'ADMIN', labelAr: 'مدير', labelEn: 'Admin' },
]

// ═══════════════════════════════════════
// Component
// ═══════════════════════════════════════

export function EditStaffModal({ staff, open, onOpenChange, onSuccess }: EditStaffModalProps) {
  const [isPending, startTransition] = useTransition()
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState('')

  // Form state
  const [name, setName] = useState(staff.user.name)
  const [nameAr, setNameAr] = useState(staff.user.nameAr)
  const [email, setEmail] = useState(staff.user.email)
  const [phone, setPhone] = useState(staff.user.phone || '')
  const [role, setRole] = useState(staff.user.role)
  const [specialization, setSpecialization] = useState(staff.specialization || '')
  const [specializationAr, setSpecializationAr] = useState(staff.specializationAr || '')
  const [yearsOfExperience, setYearsOfExperience] = useState(staff.yearsOfExperience?.toString() || '')
  const [consultationFee, setConsultationFee] = useState(staff.consultationFee?.toString() || '')
  const [bio, setBio] = useState(staff.bio || '')
  const [bioAr, setBioAr] = useState(staff.bioAr || '')

  const handleClose = () => {
    if (!isPending) {
      onOpenChange(false)
    }
  }

  const handleSubmit = () => {
    setError('')
    setFieldErrors({})

    if (!name || !nameAr || !email) {
      setError('يرجى ملء جميع الحقول المطلوبة')
      return
    }

    startTransition(async () => {
      const data: Record<string, unknown> = {
        name,
        nameAr,
        email,
        phone: phone || undefined,
        role,
      }

      if (role === 'DOCTOR') {
        data.specialization = specialization || undefined
        data.specializationAr = specializationAr || undefined
        data.yearsOfExperience = yearsOfExperience ? Number(yearsOfExperience) : null
        data.consultationFee = consultationFee ? Number(consultationFee) : null
        data.bio = bio || undefined
        data.bioAr = bioAr || undefined
      }

      const result = await updateStaffMember(staff.id, data as Parameters<typeof updateStaffMember>[1])

      if (result.success) {
        toast.success('تم تحديث بيانات الموظف بنجاح')
        onOpenChange(false)
        onSuccess()
      } else {
        setError(result.error)
        if (result.fieldErrors) setFieldErrors(result.fieldErrors)
      }
    })
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" dir="rtl">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade-in" onClick={handleClose} />
      <div className="relative w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl shadow-2xl overflow-hidden animate-fade-in mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center text-white">
              <Save size={18} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">تعديل بيانات الموظف</h2>
              <p className="text-xs text-[var(--text-muted)]">Edit Staff Profile</p>
            </div>
          </div>
          <button onClick={handleClose} className="p-2 rounded-lg hover:bg-[var(--bg-secondary)] transition-colors text-[var(--text-muted)]">
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto max-h-[calc(90vh-160px)] p-6 space-y-6">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Personal Info */}
          <section>
            <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center text-xs font-bold">1</span>
              المعلومات الشخصية
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="Full Name (EN) *" value={name} onChange={setName} dir="ltr" error={fieldErrors.name} />
              <FormField label="الاسم الكامل (عربي) *" value={nameAr} onChange={setNameAr} error={fieldErrors.nameAr} />
              <FormField label="البريد الإلكتروني *" value={email} onChange={setEmail} dir="ltr" type="email" error={fieldErrors.email} />
              <FormField label="رقم الهاتف" value={phone} onChange={setPhone} dir="ltr" error={fieldErrors.phone} />
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">الدور *</label>
                <div className="flex flex-wrap gap-2">
                  {roleOptions.map(r => (
                    <button
                      key={r.value}
                      type="button"
                      onClick={() => setRole(r.value)}
                      className={cn(
                        'px-4 py-2 rounded-lg border text-sm font-medium transition-all',
                        role === r.value
                          ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                          : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'
                      )}
                    >
                      {r.labelAr}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Professional Info */}
          {role === 'DOCTOR' && (
            <section>
              <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs font-bold">2</span>
                المعلومات المهنية
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField label="Specialization (EN)" value={specialization} onChange={setSpecialization} dir="ltr" />
                <FormField label="التخصص (عربي)" value={specializationAr} onChange={setSpecializationAr} />
                <FormField label="سنوات الخبرة" value={yearsOfExperience} onChange={setYearsOfExperience} type="number" dir="ltr" />
                <FormField label="رسوم الاستشارة (ر.س)" value={consultationFee} onChange={setConsultationFee} type="number" dir="ltr" />
                <div className="md:col-span-2">
                  <FormField label="Bio (EN)" value={bio} onChange={setBio} dir="ltr" multiline />
                </div>
                <div className="md:col-span-2">
                  <FormField label="نبذة تعريفية (عربي)" value={bioAr} onChange={setBioAr} multiline />
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[var(--bg-secondary)] border-t border-[var(--border)] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className="px-4 py-2 text-sm font-medium text-[var(--text-secondary)] border border-[var(--border)] rounded-lg hover:bg-white transition-all disabled:opacity-50"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isPending}
            className="flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white gradient-primary rounded-lg hover:opacity-90 disabled:opacity-50 transition-all shadow-md shadow-[var(--primary)]/20"
          >
            {isPending ? (
              <><Loader2 size={16} className="animate-spin" /> جارٍ الحفظ...</>
            ) : (
              <><Save size={16} /> حفظ التعديلات</>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

// ═══════════════════════════════════════
// Form Field Component
// ═══════════════════════════════════════

function FormField({ label, value, onChange, dir, type = 'text', error, multiline }: {
  label: string
  value: string
  onChange: (v: string) => void
  dir?: 'ltr' | 'rtl'
  type?: string
  error?: string
  multiline?: boolean
}) {
  const className = cn(
    'w-full px-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent',
    error ? 'border-red-400' : 'border-[var(--border)]'
  )

  return (
    <div>
      <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">{label}</label>
      {multiline ? (
        <textarea
          value={value}
          onChange={e => onChange(e.target.value)}
          dir={dir}
          rows={3}
          className={cn(className, 'resize-none')}
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={e => onChange(e.target.value)}
          dir={dir}
          className={className}
        />
      )}
      {error && <p className="text-[10px] text-red-500 mt-1">{error}</p>}
    </div>
  )
}
