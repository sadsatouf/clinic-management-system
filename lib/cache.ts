import { updateTag } from 'next/cache'

// ═══════════════════════════════════════
// Cache Keys & Tags
// ═══════════════════════════════════════

export const CACHE_KEYS = {
  CLINIC_INFO:   (clinicId: string) => `clinic:${clinicId}`,
  PATIENT_STATS: (clinicId: string) => `patient-stats:${clinicId}`,
  REVENUE_STATS: (clinicId: string, period: string) => `revenue:${clinicId}:${period}`,
  DOCTOR_LIST:   (clinicId: string) => `doctors:${clinicId}`,
  SYSTEM_STATUS: 'system:initialized',
}

export const CACHE_TAGS = {
  PATIENTS:     (clinicId: string) => `patients-${clinicId}`,
  APPOINTMENTS: (clinicId: string) => `appointments-${clinicId}`,
  INVOICES:     (clinicId: string) => `invoices-${clinicId}`,
  STAFF:        (clinicId: string) => `staff-${clinicId}`,
  CLINIC:       (clinicId: string) => `clinic-${clinicId}`,
}

// ═══════════════════════════════════════
// Cache Invalidation — call after mutations
// Uses updateTag (Next.js 16) for server action context
// ═══════════════════════════════════════

export function invalidatePatientCache(clinicId: string) {
  updateTag(CACHE_TAGS.PATIENTS(clinicId))
}

export function invalidateAppointmentCache(clinicId: string) {
  updateTag(CACHE_TAGS.APPOINTMENTS(clinicId))
}

export function invalidateInvoiceCache(clinicId: string) {
  updateTag(CACHE_TAGS.INVOICES(clinicId))
}

export function invalidateStaffCache(clinicId: string) {
  updateTag(CACHE_TAGS.STAFF(clinicId))
}

export function invalidateClinicCache(clinicId: string) {
  updateTag(CACHE_TAGS.CLINIC(clinicId))
}
