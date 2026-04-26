'use client'

import { useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { PageHeader } from '@/components/shared/PageHeader'
import { MedicalRecordForm } from '@/components/emr/MedicalRecordForm'
import { PatientSearchCombobox } from '@/components/shared/PatientSearchCombobox'
import { getAppointmentForMedicalRecord } from '@/app/actions/medical-records'
import { AlertCircle, ArrowRight, Stethoscope } from 'lucide-react'

// ═══════════════════════════════════════
// Types
// ═══════════════════════════════════════

interface AppointmentData {
  patient: { id: string; name: string; nameAr: string; phone: string }
  appointment: { id: string; type: string; scheduledAt: Date; chiefComplaint: string | null }
  doctor: { id: string; name: string; nameAr: string }
}

interface PatientOption {
  id: string
  name: string
  nameAr: string
  phone: string
  gender: string | null
  dob: string | null
}

// ═══════════════════════════════════════
// Page Component
// ═══════════════════════════════════════

export default function NewMedicalRecordPage() {
  const searchParams = useSearchParams()
  const router = useRouter()

  const appointmentIdParam = searchParams.get('appointmentId')
  const patientIdParam = searchParams.get('patientId')

  const [loading, setLoading] = useState(!!appointmentIdParam)
  const [error, setError] = useState('')
  const [appointmentData, setAppointmentData] = useState<AppointmentData | null>(null)

  // Manual patient selection (when no appointmentId or patientId)
  const [selectedPatientId, setSelectedPatientId] = useState(patientIdParam || '')
  const [selectedPatientName, setSelectedPatientName] = useState('')
  const [selectedPatientNameAr, setSelectedPatientNameAr] = useState('')

  // If appointmentId is provided, fetch appointment data server-side
  useEffect(() => {
    if (appointmentIdParam) {
      setLoading(true)
      getAppointmentForMedicalRecord(appointmentIdParam).then(result => {
        if (result.success) {
          setAppointmentData(result.data)
        } else {
          setError(result.error)
        }
        setLoading(false)
      })
    }
  }, [appointmentIdParam])

  // Loading state
  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
        <PageHeader title="سجل طبي جديد" subtitle="جارٍ تحميل بيانات الموعد..." />
        <div className="card p-10">
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 rounded-full gradient-primary flex items-center justify-center">
              <Stethoscope size={24} className="text-white animate-pulse" />
            </div>
            <div className="space-y-2 text-center">
              <div className="skeleton h-4 w-48 mx-auto" />
              <div className="skeleton h-3 w-32 mx-auto" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
        <PageHeader title="سجل طبي جديد" subtitle="خطأ في تحميل البيانات" />
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 flex items-center gap-2">
          <AlertCircle size={16} /> {error}
        </div>
        <button onClick={() => router.back()}
          className="px-6 py-2.5 text-sm font-medium text-[var(--text-secondary)] border border-[var(--border)] rounded-lg hover:bg-[var(--bg-secondary)]">
          العودة
        </button>
      </div>
    )
  }

  // Determine patient data source
  const resolvedPatientId = appointmentData?.patient.id || selectedPatientId
  const resolvedPatientName = appointmentData?.patient.name || selectedPatientName
  const resolvedPatientNameAr = appointmentData?.patient.nameAr || selectedPatientNameAr
  const resolvedAppointmentId = appointmentData?.appointment?.id || undefined
  const resolvedDoctorId = appointmentData?.doctor?.id || undefined

  // Patient selection phase (no appointmentId, no patientId)
  if (!resolvedPatientId) {
    return (
      <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
        <PageHeader title="سجل طبي جديد" subtitle="حدد المريض لإنشاء السجل الطبي" />
        
        <div className="card">
          <div className="card-header">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center text-xs font-bold">1</span>
              اختر المريض
            </h3>
          </div>
          <div className="card-body">
            <PatientSearchCombobox
              value={selectedPatientId}
              onChange={(id, patient) => {
                setSelectedPatientId(id)
                if (patient) {
                  setSelectedPatientName(patient.name)
                  setSelectedPatientNameAr(patient.nameAr)
                }
              }}
              placeholder="ابحث باسم المريض أو رقم الهاتف..."
            />
          </div>
        </div>
      </div>
    )
  }

  // Main form
  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
      <PageHeader title="سجل طبي جديد" subtitle={`إنشاء سجل طبي — ${resolvedPatientNameAr}`} />

      <MedicalRecordForm
        patientId={resolvedPatientId}
        patientName={resolvedPatientName}
        patientNameAr={resolvedPatientNameAr}
        appointmentId={resolvedAppointmentId}
        doctorId={resolvedDoctorId}
        redirectOnSuccess="/dashboard/medical-records"
      />
    </div>
  )
}
