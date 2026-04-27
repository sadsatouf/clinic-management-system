'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { X, Plus, Loader2, ChevronDown, ChevronUp } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { patientSchema, type PatientInput } from '@/lib/validations/patient'
import { createPatient } from '@/app/actions/patients'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

export default function NewPatientPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [saveAction, setSaveAction] = useState<'view' | 'new'>('view')
  const [showInsurance, setShowInsurance] = useState(false)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { register, handleSubmit, formState: { errors }, setValue, watch, reset } = useForm<PatientInput>({
    resolver: zodResolver(patientSchema) as any,
    defaultValues: {
      allergies: [],
      chronicConditions: [],
    },
  })

  const allergies = watch('allergies') || []
  const chronicConditions = watch('chronicConditions') || []

  const [allergyInput, setAllergyInput] = useState('')
  const [conditionInput, setConditionInput] = useState('')

  const addTag = (field: 'allergies' | 'chronicConditions', value: string) => {
    if (!value.trim()) return
    const current = watch(field) || []
    if (!current.includes(value.trim())) {
      setValue(field, [...current, value.trim()])
    }
  }

  const removeTag = (field: 'allergies' | 'chronicConditions', index: number) => {
    const current = watch(field) || []
    setValue(field, current.filter((_, i) => i !== index))
  }

  const onSubmit = async (data: PatientInput) => {
    setSaving(true)
    const result = await createPatient(data)

    if (result.success) {
      toast.success(result.message || 'تم إضافة المريض بنجاح')
      if (saveAction === 'view') {
        router.push(`/dashboard/patients/${result.data.id}`)
      } else {
        reset()
        setAllergyInput('')
        setConditionInput('')
        setShowInsurance(false)
      }
    } else {
      toast.error(result.error)
    }
    setSaving(false)
  }

  const inputClass = (hasError: boolean) => cn(
    'w-full px-3 py-2 bg-white border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-all',
    hasError ? 'border-red-300 bg-red-50/50' : 'border-[var(--border)]'
  )

  return (
    <div className="max-w-4xl mx-auto animate-fade-in">
      <PageHeader title="إضافة مريض جديد" subtitle="أدخل بيانات المريض الجديد" />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Section A: Personal Information */}
        <div className="card p-6">
          <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-4 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[var(--primary)] text-white flex items-center justify-center text-[11px] font-bold">أ</span>
            المعلومات الشخصية
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">الاسم الكامل (عربي) <span className="text-red-500">*</span></label>
              <input {...register('nameAr')} className={inputClass(!!errors.nameAr)} placeholder="أدخل الاسم بالعربي" />
              {errors.nameAr && <p className="text-xs text-red-500 mt-1">{errors.nameAr.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Full Name (English) <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
              <input {...register('name')} className={inputClass(!!errors.name)} placeholder="Enter full name" dir="ltr" />
              {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">تاريخ الميلاد <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
              <input type="date" {...register('dob')} className={inputClass(!!errors.dob)} dir="ltr" />
              {errors.dob && <p className="text-xs text-red-500 mt-1">{errors.dob.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">الجنس <span className="text-red-500">*</span></label>
              <div className="flex gap-3 mt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" value="MALE" {...register('gender')} className="text-[var(--primary)]" />
                  <span className="text-sm">ذكر</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" value="FEMALE" {...register('gender')} className="text-[var(--primary)]" />
                  <span className="text-sm">أنثى</span>
                </label>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">رقم الهوية / الإقامة <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
              <input {...register('nationalId')} className={inputClass(!!errors.nationalId)} placeholder="1234567890" dir="ltr" maxLength={10} />
              {errors.nationalId && <p className="text-xs text-red-500 mt-1">{errors.nationalId.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">فصيلة الدم <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
              <select {...register('bloodType')} className={inputClass(false)}>
                <option value="">اختر فصيلة الدم</option>
                {Object.entries({ A_POS: 'A+', A_NEG: 'A-', B_POS: 'B+', B_NEG: 'B-', AB_POS: 'AB+', AB_NEG: 'AB-', O_POS: 'O+', O_NEG: 'O-' }).map(([val, label]) => (
                  <option key={val} value={val}>{label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Section B: Contact */}
        <div className="card p-6">
          <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-4 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[var(--accent)] text-white flex items-center justify-center text-[11px] font-bold">ب</span>
            معلومات الاتصال
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">الهاتف <span className="text-red-500">*</span></label>
              <input {...register('phone')} className={inputClass(!!errors.phone)} placeholder="+966501234567" dir="ltr" />
              {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">البريد الإلكتروني <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
              <input type="email" {...register('email')} className={inputClass(!!errors.email)} placeholder="email@example.com" dir="ltr" />
              {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>}
            </div>
          </div>
        </div>

        {/* Section C: Medical Background */}
        <div className="card p-6">
          <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-4 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[var(--warning)] text-white flex items-center justify-center text-[11px] font-bold">ج</span>
            الخلفية الطبية
          </h2>

          <div className="space-y-4">
            {/* Allergies */}
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">الحساسية <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
              <div className="flex flex-wrap gap-2 mb-2">
                {allergies.map((a, i) => (
                  <span key={i} className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-50 text-red-700 rounded-full text-xs font-medium">
                    {a}
                    <button type="button" onClick={() => removeTag('allergies', i)} className="hover:text-red-900"><X size={12} /></button>
                  </span>
                ))}
              </div>
              <input
                value={allergyInput}
                onChange={e => setAllergyInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') { e.preventDefault(); addTag('allergies', allergyInput); setAllergyInput('') }
                }}
                className={inputClass(false)}
                placeholder="أدخل حساسية واضغط Enter"
              />
            </div>

            {/* Chronic Conditions */}
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">الأمراض المزمنة <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
              <div className="flex flex-wrap gap-2 mb-2">
                {chronicConditions.map((c, i) => (
                  <span key={i} className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 text-amber-700 rounded-full text-xs font-medium">
                    {c}
                    <button type="button" onClick={() => removeTag('chronicConditions', i)} className="hover:text-amber-900"><X size={12} /></button>
                  </span>
                ))}
              </div>
              <input
                value={conditionInput}
                onChange={e => setConditionInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') { e.preventDefault(); addTag('chronicConditions', conditionInput); setConditionInput('') }
                }}
                className={inputClass(false)}
                placeholder="أدخل مرض مزمن واضغط Enter"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">ملاحظات <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
              <textarea {...register('notes')} className={inputClass(false)} rows={2} placeholder="ملاحظات إضافية..." />
            </div>
          </div>
        </div>

        {/* Section D: Emergency Contact */}
        <div className="card p-6">
          <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-4 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[var(--danger)] text-white flex items-center justify-center text-[11px] font-bold">د</span>
            جهة اتصال الطوارئ
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">الاسم <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
              <input {...register('emergencyContactName')} className={inputClass(false)} placeholder="اسم جهة الطوارئ" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">الهاتف <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
              <input {...register('emergencyContactPhone')} className={inputClass(false)} placeholder="+966..." dir="ltr" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">صلة القرابة <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
              <select {...register('emergencyContactRelation')} className={inputClass(false)}>
                <option value="">اختر</option>
                <option value="parent">والد/والدة</option>
                <option value="spouse">زوج/زوجة</option>
                <option value="sibling">أخ/أخت</option>
                <option value="child">ابن/ابنة</option>
                <option value="other">أخرى</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section E: Insurance (Collapsible) */}
        <div className="card overflow-hidden">
          <button
            type="button"
            onClick={() => setShowInsurance(!showInsurance)}
            className="w-full p-4 flex items-center justify-between hover:bg-[var(--surface-hover)] transition-colors"
          >
            <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-purple-500 text-white flex items-center justify-center text-[11px] font-bold">ه</span>
              التأمين الصحي
              <span className="text-xs text-[var(--text-muted)] font-normal">(اختياري)</span>
            </h2>
            {showInsurance ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          {showInsurance && (
            <div className="p-6 pt-0 border-t border-[var(--border)]">
              <p className="text-xs text-[var(--text-muted)] mb-4 mt-4">يمكن إضافة التأمين لاحقاً من ملف المريض</p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-4 py-2 text-sm font-medium text-[var(--text-secondary)] border border-[var(--border)] rounded-lg hover:bg-[var(--bg-secondary)] transition-colors"
          >
            إلغاء
          </button>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              onClick={() => setSaveAction('new')}
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-[var(--primary)] border border-[var(--primary)] rounded-lg hover:bg-[var(--primary-light)] transition-colors disabled:opacity-50"
            >
              حفظ وإضافة آخر
            </button>
            <button
              type="submit"
              onClick={() => setSaveAction('view')}
              disabled={saving}
              className="flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white gradient-primary rounded-lg hover:opacity-90 transition-all disabled:opacity-50 shadow-md shadow-[var(--primary)]/20"
            >
              {saving && <Loader2 size={14} className="animate-spin" />}
              حفظ وعرض الملف
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
