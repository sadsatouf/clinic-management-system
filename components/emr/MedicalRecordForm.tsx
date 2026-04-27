'use client'

import { useState, useEffect, useTransition, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  Plus, Trash2, ArrowRight, AlertCircle, Stethoscope, Heart, Thermometer,
  Activity, ChevronDown, ChevronUp, Search, X, Star, Pill, CalendarCheck
} from 'lucide-react'
import { createMedicalRecord, searchICD10 } from '@/app/actions/medical-records'
import { getDoctors } from '@/app/actions/staff'
import { cn, calculateBMI, getBPCategory } from '@/lib/utils'

// ═══════════════════════════════════════
// Types
// ═══════════════════════════════════════

interface MedicalRecordFormProps {
  patientId: string
  patientName: string
  patientNameAr: string
  appointmentId?: string
  doctorId?: string
  onSuccess?: (recordId: string) => void
  redirectOnSuccess?: string
}

interface Doctor {
  id: string
  name: string
  nameAr: string
  specialization: string | null
  specializationAr: string | null
  avatar: string | null
}

interface Diagnosis {
  icd10Code: string
  description: string
  descriptionAr: string
  isPrimary: boolean
  severity: 'MILD' | 'MODERATE' | 'SEVERE'
}

interface ICD10Entry {
  code: string
  en: string
  ar: string
}

interface Medication {
  name: string
  nameAr: string
  dosage: string
  frequency: string
  duration: string
  instructions: string
  instructionsAr: string
}

// ═══════════════════════════════════════
// Constants
// ═══════════════════════════════════════

const severityOptions = [
  { value: 'MILD', label: 'خفيف', color: 'text-green-600 bg-green-50' },
  { value: 'MODERATE', label: 'متوسط', color: 'text-amber-600 bg-amber-50' },
  { value: 'SEVERE', label: 'شديد', color: 'text-red-600 bg-red-50' },
]

const frequencyOptions = [
  { value: 'Once daily', label: 'مرة يومياً' },
  { value: 'Twice daily', label: 'مرتين يومياً' },
  { value: 'Three times daily', label: '3 مرات يومياً' },
  { value: 'Four times daily', label: '4 مرات يومياً' },
  { value: 'Every 8 hours', label: 'كل 8 ساعات' },
  { value: 'Every 12 hours', label: 'كل 12 ساعة' },
  { value: 'As needed PRN', label: 'عند الحاجة' },
  { value: 'Before meals', label: 'قبل الطعام' },
  { value: 'After meals', label: 'بعد الطعام' },
  { value: 'At bedtime', label: 'عند النوم' },
]

const reviewOfSystemsConfig: Record<string, { label: string; items: { en: string; ar: string }[] }> = {
  general: { label: 'عام', items: [
    { en: 'Fever', ar: 'حمى' }, { en: 'Fatigue', ar: 'تعب' }, { en: 'Weight loss', ar: 'فقدان وزن' },
    { en: 'Night sweats', ar: 'تعرق ليلي' }, { en: 'Loss of appetite', ar: 'فقدان شهية' },
  ]},
  cardiovascular: { label: 'القلب والأوعية', items: [
    { en: 'Chest pain', ar: 'ألم صدري' }, { en: 'Palpitations', ar: 'خفقان' },
    { en: 'Shortness of breath', ar: 'ضيق تنفس' }, { en: 'Leg swelling', ar: 'تورم الساقين' },
  ]},
  respiratory: { label: 'الجهاز التنفسي', items: [
    { en: 'Cough', ar: 'سعال' }, { en: 'Sputum', ar: 'بلغم' },
    { en: 'Wheezing', ar: 'أزيز' }, { en: 'Hemoptysis', ar: 'نفث الدم' },
  ]},
  gi: { label: 'الجهاز الهضمي', items: [
    { en: 'Nausea', ar: 'غثيان' }, { en: 'Vomiting', ar: 'تقيؤ' }, { en: 'Diarrhea', ar: 'إسهال' },
    { en: 'Constipation', ar: 'إمساك' }, { en: 'Abdominal pain', ar: 'ألم بطني' }, { en: 'Heartburn', ar: 'حرقة' },
  ]},
  neurological: { label: 'العصبي', items: [
    { en: 'Headache', ar: 'صداع' }, { en: 'Dizziness', ar: 'دوخة' }, { en: 'Numbness', ar: 'خدر' },
    { en: 'Vision changes', ar: 'تغيرات بصرية' }, { en: 'Seizures', ar: 'تشنجات' },
  ]},
  msk: { label: 'العضلي الهيكلي', items: [
    { en: 'Joint pain', ar: 'ألم مفصلي' }, { en: 'Back pain', ar: 'ألم ظهري' },
    { en: 'Muscle weakness', ar: 'ضعف عضلي' }, { en: 'Swelling', ar: 'تورم' },
  ]},
  skin: { label: 'الجلد', items: [
    { en: 'Rash', ar: 'طفح' }, { en: 'Itching', ar: 'حكة' },
    { en: 'Wound', ar: 'جرح' }, { en: 'Jaundice', ar: 'يرقان' },
  ]},
  ent: { label: 'الأنف والأذن والحنجرة', items: [
    { en: 'Sore throat', ar: 'التهاب حلق' }, { en: 'Ear pain', ar: 'ألم أذن' },
    { en: 'Nasal congestion', ar: 'احتقان أنفي' }, { en: 'Hearing loss', ar: 'ضعف سمع' },
  ]},
}

// ═══════════════════════════════════════
// Vitals Status Helpers
// ═══════════════════════════════════════

function getHRStatus(hr: number): { label: string; color: string } {
  if (hr < 60) return { label: 'منخفض', color: 'border-amber-400 bg-amber-50' }
  if (hr > 100) return { label: 'مرتفع', color: 'border-red-400 bg-red-50' }
  return { label: 'طبيعي', color: 'border-green-400 bg-green-50' }
}

function getTempStatus(t: number): { label: string; color: string } {
  if (t < 36.1) return { label: 'منخفضة', color: 'border-blue-400 bg-blue-50' }
  if (t <= 37.2) return { label: 'طبيعية', color: 'border-green-400 bg-green-50' }
  if (t <= 38.0) return { label: 'حمى خفيفة', color: 'border-amber-400 bg-amber-50' }
  return { label: 'حمى عالية', color: 'border-red-400 bg-red-50' }
}

function getO2Status(o2: number): { label: string; color: string } {
  if (o2 >= 95) return { label: 'طبيعي', color: 'border-green-400 bg-green-50' }
  if (o2 >= 90) return { label: 'منخفض', color: 'border-amber-400 bg-amber-50' }
  return { label: 'حرج', color: 'border-red-400 bg-red-50' }
}

function getBPStatus(sys: number, dia: number): { label: string; color: string } {
  const cat = getBPCategory(sys, dia)
  const map: Record<string, { label: string; color: string }> = {
    normal: { label: 'طبيعي', color: 'border-green-400 bg-green-50' },
    elevated: { label: 'مرتفع', color: 'border-amber-400 bg-amber-50' },
    high1: { label: 'ضغط مرتفع مرحلة 1', color: 'border-orange-400 bg-orange-50' },
    high2: { label: 'ضغط مرتفع مرحلة 2', color: 'border-red-400 bg-red-50' },
    crisis: { label: 'أزمة ضغطية', color: 'border-red-600 bg-red-100' },
  }
  return map[cat]
}

// ═══════════════════════════════════════
// Component
// ═══════════════════════════════════════

export function MedicalRecordForm({
  patientId,
  patientName,
  patientNameAr,
  appointmentId,
  doctorId: initialDoctorId,
  onSuccess,
  redirectOnSuccess,
}: MedicalRecordFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  // Doctor
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [doctorId, setDoctorId] = useState(initialDoctorId || '')

  // Vitals
  const [bpSystolic, setBpSystolic] = useState('')
  const [bpDiastolic, setBpDiastolic] = useState('')
  const [heartRate, setHeartRate] = useState('')
  const [temp, setTemp] = useState('')
  const [weight, setWeight] = useState('')
  const [height, setHeight] = useState('')
  const [o2sat, setO2sat] = useState('')

  // Chief Complaint
  const [chiefComplaint, setChiefComplaint] = useState('')
  const [chiefComplaintAr, setChiefComplaintAr] = useState('')
  const [historyOfPresentIllness, setHistoryOfPresentIllness] = useState('')

  // Review of Systems
  const [rosExpanded, setRosExpanded] = useState(false)
  const [reviewOfSystems, setReviewOfSystems] = useState<Record<string, string[]>>({})

  // Diagnoses
  const [diagnoses, setDiagnoses] = useState<Diagnosis[]>([])
  const [icdQuery, setIcdQuery] = useState('')
  const [icdResults, setIcdResults] = useState<ICD10Entry[]>([])
  const [icdSearching, setIcdSearching] = useState(false)

  // Treatment
  const [clinicalNotes, setClinicalNotes] = useState('')
  const [procedures, setProcedures] = useState<string[]>([])
  const [procedureInput, setProcedureInput] = useState('')

  // Prescriptions
  const [medications, setMedications] = useState<Medication[]>([])

  // Follow-up
  const [followUpDate, setFollowUpDate] = useState('')
  const [followUpNotes, setFollowUpNotes] = useState('')
  const [homeCareInstructions, setHomeCareInstructions] = useState('')
  const [homeCareInstructionsAr, setHomeCareInstructionsAr] = useState('')
  const [sickLeave, setSickLeave] = useState(false)
  const [sickLeaveFrom, setSickLeaveFrom] = useState('')
  const [sickLeaveTo, setSickLeaveTo] = useState('')

  // Load doctors
  useEffect(() => {
    getDoctors().then(result => {
      if (result.success) setDoctors(result.data)
    })
  }, [])

  // ICD-10 search
  useEffect(() => {
    if (!icdQuery || icdQuery.length < 1) {
      setIcdResults([])
      return
    }
    const timer = setTimeout(async () => {
      setIcdSearching(true)
      const result = await searchICD10(icdQuery)
      if (result.success) setIcdResults(result.data)
      setIcdSearching(false)
    }, 300)
    return () => clearTimeout(timer)
  }, [icdQuery])

  // Calculated BMI
  const bmi = weight && height
    ? calculateBMI(Number(weight), Number(height))
    : null

  // Sick leave days
  const sickLeaveDays = sickLeaveFrom && sickLeaveTo
    ? Math.max(0, Math.ceil((new Date(sickLeaveTo).getTime() - new Date(sickLeaveFrom).getTime()) / 86400000) + 1)
    : 0

  // ── Handlers ──

  const toggleROS = (system: string, item: string) => {
    setReviewOfSystems(prev => {
      const current = prev[system] || []
      if (current.includes(item)) {
        return { ...prev, [system]: current.filter(i => i !== item) }
      }
      return { ...prev, [system]: [...current, item] }
    })
  }

  const addDiagnosisFromICD = (entry: ICD10Entry) => {
    setDiagnoses(prev => [
      ...prev,
      {
        icd10Code: entry.code,
        description: entry.en,
        descriptionAr: entry.ar,
        isPrimary: prev.length === 0,
        severity: 'MILD',
      },
    ])
    setIcdQuery('')
    setIcdResults([])
  }

  const updateDiagnosis = (index: number, field: keyof Diagnosis, value: string | boolean) => {
    setDiagnoses(prev => {
      const items = [...prev]
      items[index] = { ...items[index], [field]: value }
      if (field === 'isPrimary' && value === true) {
        items.forEach((d, i) => {
          if (i !== index) items[i] = { ...d, isPrimary: false }
        })
      }
      return items
    })
  }

  const removeDiagnosis = (index: number) => {
    setDiagnoses(prev => prev.filter((_, i) => i !== index))
  }

  const addProcedure = () => {
    if (procedureInput.trim()) {
      setProcedures(prev => [...prev, procedureInput.trim()])
      setProcedureInput('')
    }
  }

  const addMedication = () => {
    setMedications(prev => [...prev, {
      name: '', nameAr: '', dosage: '', frequency: 'Once daily',
      duration: '', instructions: '', instructionsAr: '',
    }])
  }

  const updateMedication = (index: number, field: keyof Medication, value: string) => {
    setMedications(prev => {
      const items = [...prev]
      items[index] = { ...items[index], [field]: value }
      return items
    })
  }

  const removeMedication = (index: number) => {
    setMedications(prev => prev.filter((_, i) => i !== index))
  }

  const buildVitals = () => {
    const vitals: Record<string, number> = {}
    if (bpSystolic) vitals.bp_systolic = Number(bpSystolic)
    if (bpDiastolic) vitals.bp_diastolic = Number(bpDiastolic)
    if (heartRate) vitals.heartRate = Number(heartRate)
    if (temp) vitals.temp = Number(temp)
    if (weight) vitals.weight = Number(weight)
    if (height) vitals.height = Number(height)
    if (o2sat) vitals.o2sat = Number(o2sat)
    return Object.keys(vitals).length > 0 ? vitals : undefined
  }

  const handleSubmit = (asDraft = true) => {
    setError('')
    setFieldErrors({})

    startTransition(async () => {
      const formData: Record<string, unknown> = {
        patientId,
        appointmentId: appointmentId || undefined,
        doctorId: doctorId || undefined,
        chiefComplaint: chiefComplaint || undefined,
        chiefComplaintAr: chiefComplaintAr || undefined,
        historyOfPresentIllness: historyOfPresentIllness || undefined,
        clinicalNotes: clinicalNotes || undefined,
        vitals: buildVitals(),
        diagnoses: diagnoses.length > 0 ? diagnoses : [],
        procedures,
        referrals: [],
        reviewOfSystems: Object.keys(reviewOfSystems).length > 0 ? reviewOfSystems : undefined,
        medications: medications.length > 0 ? medications : [],
        followUpDate: followUpDate || undefined,
        followUpNotes: followUpNotes || undefined,
        homeCareInstructions: homeCareInstructions || undefined,
        homeCareInstructionsAr: homeCareInstructionsAr || undefined,
        sickLeaveDays: sickLeave ? sickLeaveDays : undefined,
        sickLeaveFrom: sickLeave && sickLeaveFrom ? sickLeaveFrom : undefined,
        sickLeaveTo: sickLeave && sickLeaveTo ? sickLeaveTo : undefined,
      }

      const result = await createMedicalRecord(formData)

      if (result.success) {
        if (onSuccess) {
          onSuccess(result.data.id)
        } else if (redirectOnSuccess) {
          router.push(redirectOnSuccess.replace('[id]', result.data.id))
        } else {
          router.push('/dashboard/medical-records')
        }
      } else {
        setError(result.error)
        if ('fieldErrors' in result && result.fieldErrors) {
          setFieldErrors(result.fieldErrors)
        }
      }
    })
  }

  // ═══════════════════════════════════════
  // Render
  // ═══════════════════════════════════════

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 flex items-center gap-2">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {/* ── SECTION A: Patient & Context ── */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center text-xs font-bold">A</span>
            المريض والسياق
          </h3>
        </div>
        <div className="card-body">
          <div className="flex items-center gap-3 p-3 bg-[var(--bg-secondary)] rounded-lg">
            <div className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
              {patientNameAr.charAt(0)}
            </div>
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">{patientNameAr}</p>
              <p className="text-xs text-[var(--text-muted)]">{patientName}</p>
            </div>
            {appointmentId && (
              <span className="ms-auto text-xs text-[var(--primary)] bg-[var(--primary-light)] px-2 py-1 rounded-full">
                مرتبط بموعد
              </span>
            )}
          </div>

          {!initialDoctorId && (
            <div className="mt-4">
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-2">الطبيب</label>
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
                    <div className="w-9 h-9 rounded-full gradient-primary flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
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
          )}
        </div>
      </div>

      {/* ── SECTION B: Vitals ── */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center text-xs font-bold">B</span>
            <Heart size={14} /> العلامات الحيوية <span className="text-gray-400 text-xs font-normal">(اختياري)</span>
          </h3>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {/* Blood Pressure */}
            <div className={cn('rounded-lg p-3 border-s-4 transition-colors',
              bpSystolic && bpDiastolic ? getBPStatus(Number(bpSystolic), Number(bpDiastolic)).color : 'border-gray-200')}>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">ضغط الدم <span className="text-gray-400 text-[10px] font-normal">(اختياري)</span></label>
              <div className="flex items-center gap-1">
                <input type="number" min="60" max="250" value={bpSystolic} onChange={e => setBpSystolic(e.target.value)}
                  placeholder="120" className="w-full px-2 py-1.5 border border-[var(--border)] rounded text-sm text-center" dir="ltr" />
                <span className="text-xs text-[var(--text-muted)]">/</span>
                <input type="number" min="40" max="150" value={bpDiastolic} onChange={e => setBpDiastolic(e.target.value)}
                  placeholder="80" className="w-full px-2 py-1.5 border border-[var(--border)] rounded text-sm text-center" dir="ltr" />
              </div>
              {bpSystolic && bpDiastolic && (
                <span className="text-[10px] font-medium mt-1 block">{getBPStatus(Number(bpSystolic), Number(bpDiastolic)).label}</span>
              )}
            </div>

            {/* Heart Rate */}
            <div className={cn('rounded-lg p-3 border-s-4 transition-colors',
              heartRate ? getHRStatus(Number(heartRate)).color : 'border-gray-200')}>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">معدل النبض <span className="text-gray-400 text-[10px] font-normal">(اختياري)</span></label>
              <input type="number" min="30" max="250" value={heartRate} onChange={e => setHeartRate(e.target.value)}
                placeholder="72" className="w-full px-2 py-1.5 border border-[var(--border)] rounded text-sm text-center" dir="ltr" />
              {heartRate && <span className="text-[10px] font-medium mt-1 block">{getHRStatus(Number(heartRate)).label} BPM</span>}
            </div>

            {/* Temperature */}
            <div className={cn('rounded-lg p-3 border-s-4 transition-colors',
              temp ? getTempStatus(Number(temp)).color : 'border-gray-200')}>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">الحرارة (°C) <span className="text-gray-400 text-[10px] font-normal">(اختياري)</span></label>
              <input type="number" min="35" max="42" step="0.1" value={temp} onChange={e => setTemp(e.target.value)}
                placeholder="37.0" className="w-full px-2 py-1.5 border border-[var(--border)] rounded text-sm text-center" dir="ltr" />
              {temp && <span className="text-[10px] font-medium mt-1 block">{getTempStatus(Number(temp)).label}</span>}
            </div>

            {/* O2 Saturation */}
            <div className={cn('rounded-lg p-3 border-s-4 transition-colors',
              o2sat ? getO2Status(Number(o2sat)).color : 'border-gray-200')}>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">تشبع الأكسجين (%) <span className="text-gray-400 text-[10px] font-normal">(اختياري)</span></label>
              <input type="number" min="50" max="100" value={o2sat} onChange={e => setO2sat(e.target.value)}
                placeholder="98" className="w-full px-2 py-1.5 border border-[var(--border)] rounded text-sm text-center" dir="ltr" />
              {o2sat && <span className="text-[10px] font-medium mt-1 block">{getO2Status(Number(o2sat)).label}</span>}
            </div>

            {/* Weight */}
            <div className="rounded-lg p-3 border-s-4 border-gray-200">
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">الوزن (كغ) <span className="text-gray-400 text-[10px] font-normal">(اختياري)</span></label>
              <input type="number" min="1" max="500" step="0.1" value={weight} onChange={e => setWeight(e.target.value)}
                placeholder="70" className="w-full px-2 py-1.5 border border-[var(--border)] rounded text-sm text-center" dir="ltr" />
            </div>

            {/* Height */}
            <div className="rounded-lg p-3 border-s-4 border-gray-200">
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">الطول (سم) <span className="text-gray-400 text-[10px] font-normal">(اختياري)</span></label>
              <input type="number" min="30" max="250" value={height} onChange={e => setHeight(e.target.value)}
                placeholder="170" className="w-full px-2 py-1.5 border border-[var(--border)] rounded text-sm text-center" dir="ltr" />
            </div>

            {/* BMI (calculated) */}
            {bmi && (
              <div className={cn('rounded-lg p-3 border-s-4 col-span-2',
                bmi.category === 'normal' ? 'border-green-400 bg-green-50' :
                bmi.category === 'underweight' ? 'border-blue-400 bg-blue-50' :
                bmi.category === 'overweight' ? 'border-amber-400 bg-amber-50' :
                'border-red-400 bg-red-50'
              )}>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">مؤشر كتلة الجسم (BMI)</label>
                <p className="text-lg font-bold">{bmi.value}</p>
                <span className="text-[10px] font-medium">
                  {bmi.category === 'underweight' ? 'نقص الوزن' :
                   bmi.category === 'normal' ? 'طبيعي' :
                   bmi.category === 'overweight' ? 'زيادة الوزن' : 'سمنة'}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── SECTION C: Chief Complaint ── */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center text-xs font-bold">C</span>
            الشكوى الرئيسية
          </h3>
        </div>
        <div className="card-body space-y-4">
          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">الشكوى الرئيسية (عربي) <span className="text-red-500">*</span></label>
            <input value={chiefComplaintAr} onChange={e => setChiefComplaintAr(e.target.value)}
              placeholder="صف الشكوى الرئيسية للمريض..."
              className="w-full px-4 py-2.5 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">Chief Complaint (EN) <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
            <input value={chiefComplaint} onChange={e => setChiefComplaint(e.target.value)}
              placeholder="Describe the chief complaint..."
              className="w-full px-4 py-2.5 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" dir="ltr" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">تاريخ المرض الحالي <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
            <textarea value={historyOfPresentIllness} onChange={e => setHistoryOfPresentIllness(e.target.value)}
              rows={3} placeholder="اوصف تطور المرض الحالي..."
              className="w-full px-4 py-2.5 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] resize-none" />
          </div>
        </div>
      </div>

      {/* ── SECTION D: Review of Systems ── */}
      <div className="card">
        <div className="card-header">
          <button type="button" onClick={() => setRosExpanded(!rosExpanded)}
            className="w-full flex items-center justify-between">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center text-xs font-bold">D</span>
              مراجعة الأجهزة
            </h3>
            {rosExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
        {rosExpanded && (
          <div className="card-body space-y-4">
            {Object.entries(reviewOfSystemsConfig).map(([system, config]) => (
              <div key={system}>
                <h4 className="text-xs font-semibold text-[var(--text-secondary)] mb-2">{config.label}</h4>
                <div className="flex flex-wrap gap-2">
                  {config.items.map(item => {
                    const isChecked = (reviewOfSystems[system] || []).includes(item.en)
                    return (
                      <button key={item.en} type="button" onClick={() => toggleROS(system, item.en)}
                        className={cn('px-3 py-1.5 rounded-full text-xs border transition-all',
                          isChecked ? 'border-[var(--primary)] bg-[var(--primary-light)] text-[var(--primary)] font-medium'
                            : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]')}>
                        {item.ar}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── SECTION E: Diagnosis ── */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs font-bold">E</span>
            <Stethoscope size={14} /> التشخيص <span className="text-gray-400 text-xs font-normal">(اختياري)</span>
          </h3>
        </div>
        <div className="card-body space-y-4">
          {/* ICD-10 Search */}
          <div className="relative">
            <div className="relative">
              <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input value={icdQuery} onChange={e => setIcdQuery(e.target.value)}
                placeholder="ابحث برمز ICD-10 أو الوصف..."
                className="w-full ps-10 pe-4 py-2.5 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
              {icdSearching && <span className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-[var(--primary)]/30 border-t-[var(--primary)] rounded-full animate-spin" />}
            </div>
            {icdResults.length > 0 && (
              <div className="absolute z-50 w-full mt-1 bg-white border border-[var(--border)] rounded-xl shadow-xl max-h-60 overflow-y-auto animate-scale-in">
                {icdResults.map(entry => (
                  <button key={entry.code} type="button" onClick={() => addDiagnosisFromICD(entry)}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[var(--surface-hover)] transition-colors text-start border-b border-[var(--border-light)] last:border-b-0">
                    <span className="text-xs font-mono font-bold text-[var(--primary)] bg-[var(--primary-light)] px-2 py-0.5 rounded">{entry.code}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-[var(--text-primary)] truncate">{entry.ar}</p>
                      <p className="text-[11px] text-[var(--text-muted)] truncate" dir="ltr">{entry.en}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Diagnosis chips */}
          {diagnoses.length === 0 && (
            <p className="text-sm text-[var(--text-muted)] text-center py-4">لا توجد تشخيصات — ابحث وأضف تشخيصاً</p>
          )}
          {diagnoses.map((diag, i) => (
            <div key={i} className="p-3 border border-[var(--border)] rounded-lg space-y-2 bg-[var(--bg-secondary)]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-[var(--primary)]">{diag.icd10Code}</span>
                  <span className="text-sm text-[var(--text-primary)]">{diag.descriptionAr || diag.description}</span>
                  {diag.isPrimary && (
                    <span className="flex items-center gap-0.5 text-[10px] text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-full">
                      <Star size={10} /> رئيسي
                    </span>
                  )}
                </div>
                <button onClick={() => removeDiagnosis(i)} className="p-1 rounded hover:bg-red-50 text-[var(--text-muted)] hover:text-red-500 transition-colors">
                  <X size={14} />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => updateDiagnosis(i, 'isPrimary', true)}
                  className={cn('text-xs px-2 py-1 rounded border transition-colors',
                    diag.isPrimary ? 'border-amber-300 bg-amber-50 text-amber-700' : 'border-[var(--border)] text-[var(--text-muted)] hover:bg-amber-50')}>
                  ★ رئيسي
                </button>
                <select value={diag.severity} onChange={e => updateDiagnosis(i, 'severity', e.target.value)}
                  className={cn('text-xs px-2 py-1 rounded border',
                    severityOptions.find(s => s.value === diag.severity)?.color || '')}>
                  {severityOptions.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── SECTION F: Treatment ── */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-teal-50 text-teal-600 flex items-center justify-center text-xs font-bold">F</span>
            العلاج
          </h3>
        </div>
        <div className="card-body space-y-4">
          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">ملاحظات سريرية <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
            <textarea value={clinicalNotes} onChange={e => setClinicalNotes(e.target.value)}
              rows={3} placeholder="ملاحظات سريرية إضافية..."
              className="w-full px-4 py-2.5 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] resize-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">الإجراءات المنفذة <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
            <div className="flex gap-2">
              <input value={procedureInput} onChange={e => setProcedureInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addProcedure() } }}
                placeholder="أدخل إجراءً ثم اضغط إضافة..."
                className="flex-1 px-4 py-2.5 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
              <button type="button" onClick={addProcedure}
                className="px-4 py-2 text-sm font-medium text-[var(--primary)] border border-[var(--primary)] rounded-lg hover:bg-[var(--primary-light)] transition-colors">
                إضافة
              </button>
            </div>
            {procedures.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {procedures.map((p, i) => (
                  <span key={i} className="flex items-center gap-1.5 px-3 py-1.5 bg-[var(--bg-secondary)] border border-[var(--border)] rounded-full text-sm">
                    {p}
                    <button onClick={() => setProcedures(prev => prev.filter((_, idx) => idx !== i))}
                      className="text-[var(--text-muted)] hover:text-red-500 transition-colors"><Trash2 size={12} /></button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── SECTION G: Prescriptions ── */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center text-xs font-bold">G</span>
            <Pill size={14} /> الوصفة الطبية
          </h3>
          <button onClick={addMedication} className="flex items-center gap-1 text-xs font-medium text-[var(--primary)] hover:underline">
            <Plus size={14} /> إضافة دواء
          </button>
        </div>
        <div className="card-body space-y-3">
          {medications.length === 0 && (
            <p className="text-sm text-[var(--text-muted)] text-center py-4">لا توجد أدوية — أضف دواءً إذا لزم</p>
          )}
          {medications.map((med, i) => (
            <div key={i} className="p-3 border border-[var(--border)] rounded-lg bg-[var(--bg-secondary)] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--text-muted)]">دواء #{i + 1}</span>
                <button onClick={() => removeMedication(i)} className="p-1 rounded hover:bg-red-50 text-[var(--text-muted)] hover:text-red-500 transition-colors">
                  <Trash2 size={14} />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">اسم الدواء *</label>
                  <input value={med.name} onChange={e => updateMedication(i, 'name', e.target.value)}
                    placeholder="اسم الدواء..." className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">الجرعة *</label>
                  <input value={med.dosage} onChange={e => updateMedication(i, 'dosage', e.target.value)}
                    placeholder="مثل: 500mg" className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm" dir="ltr" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">التكرار *</label>
                  <select value={med.frequency} onChange={e => updateMedication(i, 'frequency', e.target.value)}
                    className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm">
                    {frequencyOptions.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">المدة</label>
                  <input value={med.duration} onChange={e => updateMedication(i, 'duration', e.target.value)}
                    placeholder="مثل: 7 أيام" className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">تعليمات</label>
                  <input value={med.instructions} onChange={e => updateMedication(i, 'instructions', e.target.value)}
                    placeholder="تعليمات خاصة..." className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── SECTION H: Follow-up ── */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-cyan-50 text-cyan-600 flex items-center justify-center text-xs font-bold">H</span>
            <CalendarCheck size={14} /> المتابعة
          </h3>
        </div>
        <div className="card-body space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">تاريخ الموعد القادم <span className="text-gray-400 text-[10px] font-normal">(اختياري)</span></label>
              <input type="date" value={followUpDate} onChange={e => setFollowUpDate(e.target.value)}
                className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm" dir="ltr" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">ملاحظات المتابعة <span className="text-gray-400 text-[10px] font-normal">(اختياري)</span></label>
              <input value={followUpNotes} onChange={e => setFollowUpNotes(e.target.value)}
                placeholder="ملاحظات المتابعة..." className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">تعليمات الرعاية المنزلية <span className="text-gray-400 text-[10px] font-normal">(اختياري)</span></label>
            <textarea value={homeCareInstructionsAr} onChange={e => setHomeCareInstructionsAr(e.target.value)}
              rows={2} placeholder="تعليمات للمريض في المنزل..."
              className="w-full px-4 py-2.5 border border-[var(--border)] rounded-lg text-sm resize-none" />
          </div>

          {/* Sick Leave */}
          <div className="border-t border-[var(--border-light)] pt-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={sickLeave} onChange={e => setSickLeave(e.target.checked)}
                className="rounded border-[var(--border)]" />
              <span className="text-sm font-medium text-[var(--text-primary)]">إصدار شهادة إجازة مرضية</span>
            </label>
            {sickLeave && (
              <div className="grid grid-cols-3 gap-3 mt-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">من تاريخ</label>
                  <input type="date" value={sickLeaveFrom} onChange={e => setSickLeaveFrom(e.target.value)}
                    className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm" dir="ltr" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">إلى تاريخ</label>
                  <input type="date" value={sickLeaveTo} onChange={e => setSickLeaveTo(e.target.value)}
                    className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm" dir="ltr" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">عدد الأيام</label>
                  <input type="text" value={sickLeaveDays > 0 ? `${sickLeaveDays} يوم` : '—'} readOnly
                    className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm bg-[var(--bg-secondary)]" />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── FOOTER ── */}
      <div className="flex items-center justify-between pb-6">
        <button type="button" onClick={() => router.back()}
          className="px-6 py-2.5 text-sm font-medium text-[var(--text-secondary)] border border-[var(--border)] rounded-lg hover:bg-[var(--bg-secondary)] transition-all">
          إلغاء
        </button>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => handleSubmit(true)} disabled={isPending}
            className="px-6 py-2.5 text-sm font-medium text-[var(--primary)] border border-[var(--primary)] rounded-lg hover:bg-[var(--primary-light)] disabled:opacity-50 disabled:cursor-not-allowed transition-all">
            {isPending ? 'جارٍ الحفظ...' : 'حفظ كمسودة'}
          </button>
          <button type="button" onClick={() => handleSubmit(false)} disabled={isPending}
            className="flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white gradient-primary rounded-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md shadow-[var(--primary)]/20">
            {isPending ? (
              <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> جارٍ الحفظ...</>
            ) : (
              <>حفظ ونهائي <ArrowRight size={16} className="rtl:rotate-180" /></>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
