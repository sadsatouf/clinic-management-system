'use client'

import { useState, useTransition } from 'react'
import { X, Loader2, Save, Plus, Trash2 } from 'lucide-react'
import { updatePatient } from '@/app/actions/patients'
import type { PatientProfile } from '@/app/actions/patients'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

// ═══════════════════════════════════════
// Types
// ═══════════════════════════════════════

interface EditPatientModalProps {
  patient: PatientProfile
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

const genderOptions = [
  { value: 'MALE', labelAr: 'ذكر', labelEn: 'Male' },
  { value: 'FEMALE', labelAr: 'أنثى', labelEn: 'Female' },
]

const bloodTypeOptions = [
  { value: 'A_POS', label: 'A+' },
  { value: 'A_NEG', label: 'A-' },
  { value: 'B_POS', label: 'B+' },
  { value: 'B_NEG', label: 'B-' },
  { value: 'AB_POS', label: 'AB+' },
  { value: 'AB_NEG', label: 'AB-' },
  { value: 'O_POS', label: 'O+' },
  { value: 'O_NEG', label: 'O-' },
]

// ═══════════════════════════════════════
// Component
// ═══════════════════════════════════════

export function EditPatientModal({ patient, open, onOpenChange, onSuccess }: EditPatientModalProps) {
  const [isPending, startTransition] = useTransition()
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState('')

  // Form fields
  const [name, setName] = useState(patient.name)
  const [nameAr, setNameAr] = useState(patient.nameAr)
  const [phone, setPhone] = useState(patient.phone)
  const [email, setEmail] = useState(patient.email || '')
  const [dob, setDob] = useState(patient.dob ? new Date(patient.dob).toISOString().split('T')[0] : '')
  const [gender, setGender] = useState(patient.gender || '')
  const [nationalId, setNationalId] = useState(patient.nationalId || '')
  const [bloodType, setBloodType] = useState(patient.bloodType || '')
  const [allergies, setAllergies] = useState<string[]>(patient.allergies)
  const [chronicConditions, setChronicConditions] = useState<string[]>(patient.chronicConditions)
  const [emergencyContactName, setEmergencyContactName] = useState(patient.emergencyContactName || '')
  const [emergencyContactPhone, setEmergencyContactPhone] = useState(patient.emergencyContactPhone || '')
  const [emergencyContactRelation, setEmergencyContactRelation] = useState(patient.emergencyContactRelation || '')
  const [notes, setNotes] = useState(patient.notes || '')
  const [newAllergy, setNewAllergy] = useState('')
  const [newCondition, setNewCondition] = useState('')

  const handleClose = () => {
    if (!isPending) onOpenChange(false)
  }

  const addAllergy = () => {
    const val = newAllergy.trim()
    if (val && !allergies.includes(val)) {
      setAllergies([...allergies, val])
      setNewAllergy('')
    }
  }

  const addCondition = () => {
    const val = newCondition.trim()
    if (val && !chronicConditions.includes(val)) {
      setChronicConditions([...chronicConditions, val])
      setNewCondition('')
    }
  }

  const handleSubmit = () => {
    setError('')
    setFieldErrors({})

    if (!nameAr || !phone) {
      setError('يرجى ملء جميع الحقول المطلوبة')
      return
    }

    startTransition(async () => {
      const data = {
        name,
        nameAr,
        phone,
        email: email || undefined,
        dob: dob || undefined,
        gender: gender || undefined,
        nationalId: nationalId || undefined,
        bloodType: bloodType || undefined,
        allergies,
        chronicConditions,
        emergencyContactName: emergencyContactName || undefined,
        emergencyContactPhone: emergencyContactPhone || undefined,
        emergencyContactRelation: emergencyContactRelation || undefined,
        notes: notes || undefined,
      }

      const result = await updatePatient(patient.id, data)

      if (result.success) {
        toast.success('تم تحديث بيانات المريض بنجاح')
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
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">تعديل بيانات المريض</h2>
              <p className="text-xs text-[var(--text-muted)]">Edit Patient Profile</p>
            </div>
          </div>
          <button onClick={handleClose} className="p-2 rounded-lg hover:bg-[var(--bg-secondary)] transition-colors text-[var(--text-muted)]">
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto max-h-[calc(90vh-160px)] p-6 space-y-6">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">{error}</div>
          )}

          {/* Section 1: Personal Info */}
          <section>
            <SectionTitle num={1} label="المعلومات الشخصية" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Full Name (EN) (اختياري)" value={name} onChange={setName} dir="ltr" error={fieldErrors.name} />
              <Field label="الاسم الكامل (عربي) *" value={nameAr} onChange={setNameAr} error={fieldErrors.nameAr} required />
              <Field label="رقم الهاتف *" value={phone} onChange={setPhone} dir="ltr" error={fieldErrors.phone} />
              <Field label="البريد الإلكتروني (اختياري)" value={email} onChange={setEmail} dir="ltr" type="email" error={fieldErrors.email} />
              <Field label="تاريخ الميلاد (اختياري)" value={dob} onChange={setDob} type="date" dir="ltr" />
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">الجنس <span className="text-red-500">*</span></label>
                <div className="flex gap-2">
                  {genderOptions.map(g => (
                    <button key={g.value} type="button" onClick={() => setGender(g.value)}
                      className={cn('px-4 py-2 rounded-lg border text-sm font-medium transition-all flex-1',
                        gender === g.value ? 'border-[var(--primary)] bg-[var(--primary)] text-white' : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'
                      )}
                    >{g.labelAr}</button>
                  ))}
                </div>
              </div>
              <Field label="رقم الهوية (اختياري)" value={nationalId} onChange={setNationalId} dir="ltr" error={fieldErrors.nationalId} />
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">فصيلة الدم <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
                <div className="flex flex-wrap gap-1.5">
                  {bloodTypeOptions.map(b => (
                    <button key={b.value} type="button" onClick={() => setBloodType(bloodType === b.value ? '' : b.value)}
                      className={cn('px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all',
                        bloodType === b.value ? 'border-red-400 bg-red-50 text-red-700' : 'border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--bg-secondary)]'
                      )}
                    >{b.label}</button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Section 2: Medical Info */}
          <section>
            <SectionTitle num={2} label="المعلومات الطبية" color="text-red-600 bg-red-50" />
            <div className="space-y-4">
              {/* Allergies */}
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">الحساسية <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {allergies.map((a, i) => (
                    <span key={i} className="inline-flex items-center gap-1 px-2 py-1 bg-red-50 text-red-700 rounded-full text-xs font-medium">
                      {a}
                      <button type="button" onClick={() => setAllergies(allergies.filter((_, idx) => idx !== i))} className="hover:text-red-900">
                        <Trash2 size={10} />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input value={newAllergy} onChange={e => setNewAllergy(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addAllergy())}
                    placeholder="أضف حساسية..." className="flex-1 px-3 py-2 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                  />
                  <button type="button" onClick={addAllergy} className="px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"><Plus size={14} /></button>
                </div>
              </div>

              {/* Chronic Conditions */}
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">الأمراض المزمنة <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {chronicConditions.map((c, i) => (
                    <span key={i} className="inline-flex items-center gap-1 px-2 py-1 bg-amber-50 text-amber-700 rounded-full text-xs font-medium">
                      {c}
                      <button type="button" onClick={() => setChronicConditions(chronicConditions.filter((_, idx) => idx !== i))} className="hover:text-amber-900">
                        <Trash2 size={10} />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input value={newCondition} onChange={e => setNewCondition(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addCondition())}
                    placeholder="أضف مرض مزمن..." className="flex-1 px-3 py-2 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                  />
                  <button type="button" onClick={addCondition} className="px-3 py-2 bg-amber-50 text-amber-600 rounded-lg hover:bg-amber-100 transition-colors"><Plus size={14} /></button>
                </div>
              </div>
            </div>
          </section>

          {/* Section 3: Emergency Contact */}
          <section>
            <SectionTitle num={3} label="جهة الاتصال في حالة الطوارئ" color="text-orange-600 bg-orange-50" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="الاسم (اختياري)" value={emergencyContactName} onChange={setEmergencyContactName} />
              <Field label="رقم الهاتف (اختياري)" value={emergencyContactPhone} onChange={setEmergencyContactPhone} dir="ltr" />
              <Field label="صلة القرابة (اختياري)" value={emergencyContactRelation} onChange={setEmergencyContactRelation} />
            </div>
          </section>

          {/* Section 4: Notes */}
          <section>
            <SectionTitle num={4} label="ملاحظات" color="text-slate-600 bg-slate-50" />
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} placeholder="ملاحظات إضافية..."
              className="w-full px-3 py-2.5 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] resize-none"
            />
          </section>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[var(--bg-secondary)] border-t border-[var(--border)] flex items-center justify-end gap-3">
          <button type="button" onClick={handleClose} disabled={isPending}
            className="px-4 py-2 text-sm font-medium text-[var(--text-secondary)] border border-[var(--border)] rounded-lg hover:bg-white transition-all disabled:opacity-50"
          >إلغاء</button>
          <button type="button" onClick={handleSubmit} disabled={isPending}
            className="flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white gradient-primary rounded-lg hover:opacity-90 disabled:opacity-50 transition-all shadow-md shadow-[var(--primary)]/20"
          >
            {isPending ? <><Loader2 size={16} className="animate-spin" /> جارٍ الحفظ...</> : <><Save size={16} /> حفظ التعديلات</>}
          </button>
        </div>
      </div>
    </div>
  )
}

// ═══════════════════════════════════════
// Sub-Components
// ═══════════════════════════════════════

function SectionTitle({ num, label, color }: { num: number; label: string; color?: string }) {
  return (
    <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3 flex items-center gap-2">
      <span className={cn('w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold', color || 'bg-blue-50 text-blue-600')}>{num}</span>
      {label}
    </h3>
  )
}

function Field({ label, value, onChange, dir, type = 'text', error }: {
  label: string; value: string; onChange: (v: string) => void; dir?: 'ltr' | 'rtl'; type?: string; error?: string
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">{label}</label>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} dir={dir}
        className={cn('w-full px-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent',
          error ? 'border-red-400' : 'border-[var(--border)]'
        )}
      />
      {error && <p className="text-[10px] text-red-500 mt-1">{error}</p>}
    </div>
  )
}
