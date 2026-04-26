// ═══════════════════════════════════════
// COMPATIBILITY WRAPPER — Desktop Edition
// ═══════════════════════════════════════

import { api } from '@/lib/api-client'

type ActionResult<T> = { success: true; data: T; message?: string } | { success: false; error: string }

export async function searchMedicalRecords(params: Record<string, unknown> = {}) {
  return api.medicalRecords.search(params)
}

export async function searchICD10(query: string) {
  return api.medicalRecords.searchICD10(query)
}

export async function getMedicalRecord(id: string) {
  return api.medicalRecords.get(id) as Promise<ActionResult<Record<string, unknown>>>
}

export async function getMedicalRecordsByPatient(patientId: string) {
  return api.medicalRecords.getByPatient(patientId)
}

export async function getVitalsHistory(patientId: string) {
  return api.medicalRecords.getVitalsHistory(patientId)
}

export async function getAppointmentForMedicalRecord(appointmentId: string) {
  return api.medicalRecords.getAppointmentContext(appointmentId)
}

export async function createMedicalRecord(data: Record<string, unknown>) {
  return api.medicalRecords.create(data)
}

export async function updateMedicalRecord(id: string, data: Record<string, unknown>) {
  return api.medicalRecords.update(id, data)
}
