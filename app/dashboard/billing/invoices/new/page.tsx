'use client'

import { useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { DollarSign, AlertCircle } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { InvoiceForm } from '@/components/billing/InvoiceForm'
import { PatientSearchCombobox } from '@/components/shared/PatientSearchCombobox'
import { getAppointmentForInvoice } from '@/app/actions/billing'
import { getDoctors } from '@/app/actions/staff'

// ═══════════════════════════════════════
// Types
// ═══════════════════════════════════════

interface AppointmentData {
  patient: { id: string; name: string; nameAr: string; phone: string }
  appointment: { id: string; type: string; scheduledAt: Date }
  doctor: { id: string; name: string; nameAr: string; consultationFee: number | null }
  clinic: { name: string; nameAr: string }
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

export default function NewInvoicePage() {
  const searchParams = useSearchParams()
  const router = useRouter()

  const appointmentIdParam = searchParams.get('appointmentId')
  const patientIdParam = searchParams.get('patientId')

  const [loading, setLoading] = useState(!!appointmentIdParam)
  const [error, setError] = useState('')
  const [appointmentData, setAppointmentData] = useState<AppointmentData | null>(null)

  // Manual patient selection
  const [selectedPatientId, setSelectedPatientId] = useState(patientIdParam || '')
  const [selectedPatientName, setSelectedPatientName] = useState('')
  const [selectedPatientNameAr, setSelectedPatientNameAr] = useState('')

  // Doctor selection (for manual mode)
  const [doctors, setDoctors] = useState<{ id: string; nameAr: string }[]>([])
  const [manualDoctorId, setManualDoctorId] = useState('')

  // If appointmentId is provided, fetch appointment data
  useEffect(() => {
    if (appointmentIdParam) {
      setLoading(true)
      getAppointmentForInvoice(appointmentIdParam).then(result => {
        if (result.success) {
          setAppointmentData(result.data)
        } else {
          setError(result.error)
        }
        setLoading(false)
      })
    }
  }, [appointmentIdParam])

  // Load doctors for manual mode
  useEffect(() => {
    if (!appointmentIdParam) {
      getDoctors().then(r => {
        if (r.success) setDoctors(r.data.map(d => ({ id: d.id, nameAr: d.nameAr })))
      })
    }
  }, [appointmentIdParam])

  // Loading
  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
        <PageHeader title="فاتورة جديدة" subtitle="جارٍ تحميل بيانات الموعد..." />
        <div className="card p-10">
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 rounded-full gradient-primary flex items-center justify-center">
              <DollarSign size={24} className="text-white animate-pulse" />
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

  // Error
  if (error) {
    return (
      <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
        <PageHeader title="فاتورة جديدة" subtitle="خطأ في تحميل البيانات" />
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

  // Determine data source
  const resolvedPatientId = appointmentData?.patient.id || selectedPatientId
  const resolvedPatientName = appointmentData?.patient.name || selectedPatientName
  const resolvedPatientNameAr = appointmentData?.patient.nameAr || selectedPatientNameAr
  const resolvedAppointmentId = appointmentData?.appointment?.id || undefined
  const resolvedDoctorId = appointmentData?.doctor?.id || manualDoctorId || undefined
  const resolvedDoctorNameAr = appointmentData?.doctor?.nameAr || undefined
  const resolvedConsultationFee = appointmentData?.doctor?.consultationFee || undefined

  // Patient selection phase (no appointmentId, no patientId selected)
  if (!resolvedPatientId) {
    return (
      <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
        <PageHeader title="فاتورة جديدة" subtitle="حدد المريض لإنشاء الفاتورة" />

        <div className="card">
          <div className="card-header">
            <h3 className="text-sm font-semibold">اختيار المريض</h3>
          </div>
          <div className="card-body grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">المريض *</label>
              <PatientSearchCombobox
                value={selectedPatientId}
                onChange={(id, patient) => {
                  setSelectedPatientId(id)
                  if (patient) {
                    setSelectedPatientName(patient.name)
                    setSelectedPatientNameAr(patient.nameAr)
                  }
                }}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">الطبيب</label>
              <select value={manualDoctorId} onChange={e => setManualDoctorId(e.target.value)}
                className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]">
                <option value="">— اختياري —</option>
                {doctors.map(d => <option key={d.id} value={d.id}>{d.nameAr}</option>)}
              </select>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Main form
  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      <PageHeader title="فاتورة جديدة" subtitle={`إنشاء فاتورة — ${resolvedPatientNameAr}`} />

      <InvoiceForm
        patientId={resolvedPatientId}
        patientName={resolvedPatientName}
        patientNameAr={resolvedPatientNameAr}
        appointmentId={resolvedAppointmentId}
        doctorId={resolvedDoctorId}
        doctorNameAr={resolvedDoctorNameAr}
        initialConsultationFee={resolvedConsultationFee}
        redirectOnSuccess="/dashboard/billing"
      />
    </div>
  )
}
