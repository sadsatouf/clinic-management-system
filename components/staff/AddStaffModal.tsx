'use client'

import { useState, useTransition } from 'react'
import { X, Loader2, Eye, EyeOff, Shuffle, UserPlus } from 'lucide-react'
import { createStaffMember } from '@/app/actions/staff'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

// ═══════════════════════════════════════
// Types
// ═══════════════════════════════════════

interface AddStaffModalProps {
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
// Generate Random Password
// ═══════════════════════════════════════

function generatePassword(): string {
  const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  const lower = 'abcdefghijklmnopqrstuvwxyz'
  const digits = '0123456789'
  const special = '!@#$%'
  const all = upper + lower + digits + special

  let pw = ''
  pw += upper[Math.floor(Math.random() * upper.length)]
  pw += lower[Math.floor(Math.random() * lower.length)]
  pw += digits[Math.floor(Math.random() * digits.length)]
  pw += special[Math.floor(Math.random() * special.length)]

  for (let i = 0; i < 8; i++) {
    pw += all[Math.floor(Math.random() * all.length)]
  }

  // Shuffle the password
  return pw.split('').sort(() => Math.random() - 0.5).join('')
}

// ═══════════════════════════════════════
// Component
// ═══════════════════════════════════════

export function AddStaffModal({ open, onOpenChange, onSuccess }: AddStaffModalProps) {
  const [isPending, startTransition] = useTransition()
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // Form state
  const [name, setName] = useState('')
  const [nameAr, setNameAr] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState('DOCTOR')
  const [specialization, setSpecialization] = useState('')
  const [specializationAr, setSpecializationAr] = useState('')
  const [yearsOfExperience, setYearsOfExperience] = useState('')
  const [consultationFee, setConsultationFee] = useState('')
  const [bio, setBio] = useState('')
  const [bioAr, setBioAr] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const resetForm = () => {
    setName('')
    setNameAr('')
    setEmail('')
    setPhone('')
    setRole('DOCTOR')
    setSpecialization('')
    setSpecializationAr('')
    setYearsOfExperience('')
    setConsultationFee('')
    setBio('')
    setBioAr('')
    setPassword('')
    setConfirmPassword('')
    setFieldErrors({})
    setError('')
  }

  const handleClose = () => {
    if (!isPending) {
      resetForm()
      onOpenChange(false)
    }
  }

  const handleGeneratePassword = () => {
    const pw = generatePassword()
    setPassword(pw)
    setConfirmPassword(pw)
    setShowPassword(true)
  }

  const handleSubmit = () => {
    setError('')
    setFieldErrors({})

    // Basic client-side validation
    if (!name || !nameAr || !phone || !password || !confirmPassword) {
      setError('يرجى ملء جميع الحقول المطلوبة')
      return
    }

    if (password !== confirmPassword) {
      setFieldErrors({ confirmPassword: 'كلمتا المرور غير متطابقتين' })
      return
    }

    startTransition(async () => {
      const result = await createStaffMember({
        name,
        nameAr,
        email,
        phone: phone || undefined,
        role,
        specialization: specialization || undefined,
        specializationAr: specializationAr || undefined,
        yearsOfExperience: yearsOfExperience ? Number(yearsOfExperience) : undefined,
        consultationFee: consultationFee ? Number(consultationFee) : undefined,
        bio: bio || undefined,
        bioAr: bioAr || undefined,
        password,
        confirmPassword,
      })

      if (result.success) {
        toast.success('تمت إضافة الموظف بنجاح')
        resetForm()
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
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade-in"
        onClick={handleClose}
      />

      {/* Dialog */}
      <div className="relative w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl shadow-2xl overflow-hidden animate-scale-in mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center text-white">
              <UserPlus size={18} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">إضافة موظف جديد</h2>
              <p className="text-xs text-[var(--text-muted)]">Add New Staff Member</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2 rounded-lg hover:bg-[var(--bg-secondary)] transition-colors text-[var(--text-muted)]"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body — Scrollable */}
        <div className="overflow-y-auto max-h-[calc(90vh-160px)] p-6 space-y-6">
          {/* Error */}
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
              <FormField label="Full Name (EN) *" value={name} onChange={setName} dir="ltr" error={fieldErrors.name} placeholder="John Doe" />
              <FormField label="الاسم الكامل (عربي) *" value={nameAr} onChange={setNameAr} error={fieldErrors.nameAr} placeholder="جون دو" />
              <FormField label="البريد الإلكتروني (اختياري)" value={email} onChange={setEmail} dir="ltr" type="email" error={fieldErrors.email} placeholder="staff@clinic.com" />
              <FormField label="رقم الهاتف *" value={phone} onChange={setPhone} dir="ltr" error={fieldErrors.phone} placeholder="0512345678" />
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
                {fieldErrors.role && <p className="text-[10px] text-red-500 mt-1">{fieldErrors.role}</p>}
              </div>
            </div>
          </section>

          {/* Professional Info — shown when role = DOCTOR */}
          {role === 'DOCTOR' && (
            <section>
              <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs font-bold">2</span>
                المعلومات المهنية
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField label="Specialization (EN) (اختياري)" value={specialization} onChange={setSpecialization} dir="ltr" placeholder="Cardiology" />
                <FormField label="التخصص (عربي) (اختياري)" value={specializationAr} onChange={setSpecializationAr} placeholder="أمراض القلب" />
                <FormField
                  label="سنوات الخبرة (اختياري)"
                  value={yearsOfExperience}
                  onChange={setYearsOfExperience}
                  type="number"
                  dir="ltr"
                  placeholder="5"
                />
                <FormField
                  label="رسوم الاستشارة (ر.س) (اختياري)"
                  value={consultationFee}
                  onChange={setConsultationFee}
                  type="number"
                  dir="ltr"
                  placeholder="200"
                />
                <div className="md:col-span-2">
                  <FormField label="Bio (EN) (اختياري)" value={bio} onChange={setBio} dir="ltr" multiline placeholder="Brief professional bio..." />
                </div>
                <div className="md:col-span-2">
                  <FormField label="نبذة تعريفية (عربي) (اختياري)" value={bioAr} onChange={setBioAr} multiline placeholder="نبذة مختصرة عن الطبيب..." />
                </div>
              </div>
            </section>
          )}

          {/* Account */}
          <section>
            <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center text-xs font-bold">
                {role === 'DOCTOR' ? '3' : '2'}
              </span>
              حساب الدخول
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">كلمة المرور *</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    dir="ltr"
                    className={cn(
                      'w-full px-3 py-2.5 pe-20 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent',
                      fieldErrors.password ? 'border-red-400' : 'border-[var(--border)]'
                    )}
                  />
                  <div className="absolute end-1 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="p-1.5 rounded hover:bg-[var(--bg-secondary)] text-[var(--text-muted)]"
                      title={showPassword ? 'Hide' : 'Show'}
                    >
                      {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                    <button
                      type="button"
                      onClick={handleGeneratePassword}
                      className="p-1.5 rounded hover:bg-[var(--bg-secondary)] text-[var(--text-muted)]"
                      title="Generate password"
                    >
                      <Shuffle size={14} />
                    </button>
                  </div>
                </div>
                <p className="text-[10px] text-[var(--text-muted)] mt-1">8+ أحرف، حرف كبير، رقم</p>
                {fieldErrors.password && <p className="text-[10px] text-red-500 mt-1">{fieldErrors.password}</p>}
              </div>
              <FormField
                label="تأكيد كلمة المرور *"
                value={confirmPassword}
                onChange={setConfirmPassword}
                type={showPassword ? 'text' : 'password'}
                dir="ltr"
                error={fieldErrors.confirmPassword}
                placeholder="••••••••"
              />
            </div>
          </section>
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
              <><Loader2 size={16} className="animate-spin" /> جارٍ الإضافة...</>
            ) : (
              <><UserPlus size={16} /> إضافة موظف</>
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

function FormField({ label, value, onChange, dir, type = 'text', error, placeholder, multiline }: {
  label: string
  value: string
  onChange: (v: string) => void
  dir?: 'ltr' | 'rtl'
  type?: string
  error?: string
  placeholder?: string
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
          placeholder={placeholder}
          dir={dir}
          rows={3}
          className={cn(className, 'resize-none')}
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          dir={dir}
          className={className}
        />
      )}
      {error && <p className="text-[10px] text-red-500 mt-1">{error}</p>}
    </div>
  )
}
