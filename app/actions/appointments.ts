// ═══════════════════════════════════════
// COMPATIBILITY WRAPPER — Desktop Edition
// ═══════════════════════════════════════

import { api } from '@/lib/api-client'

type ActionResult<T> = { success: true; data: T; message?: string } | { success: false; error: string }

export async function getAppointments(params: Record<string, unknown> = {}) {
  return api.appointments.search(params) as Promise<ActionResult<{ items: Record<string, unknown>[]; total: number; page: number; pageSize: number; totalPages: number }>>
}

export async function getAppointmentsByDate(date: string) {
  return api.appointments.getByDate(date) as Promise<ActionResult<Record<string, unknown>[]>>
}

export async function getDoctorAvailability(doctorId: string, date: string) {
  return api.appointments.getAvailability(doctorId, date)
}

export async function getAppointment(id: string) {
  return api.appointments.get(id) as Promise<ActionResult<Record<string, unknown>>>
}

export async function getAppointmentDetail(id: string) {
  return api.appointments.get(id) as Promise<ActionResult<Record<string, unknown>>>
}

export type AppointmentDetailFull = Record<string, unknown>

export async function createAppointment(data: Record<string, unknown>) {
  return api.appointments.create(data)
}

export async function updateAppointmentStatus(idOrParams: string | { id: string; newStatus: string; cancellationReason?: string }, status?: string, cancellationReason?: string) {
  if (typeof idOrParams === 'object') {
    return api.appointments.updateStatus(idOrParams.id, idOrParams.newStatus, idOrParams.cancellationReason)
  }
  return api.appointments.updateStatus(idOrParams, status!, cancellationReason)
}

export async function rescheduleAppointment(id: string, data: Record<string, unknown>) {
  return api.appointments.reschedule(id, data)
}

export async function updateAppointmentNotes(id: string, dataOrNotes: Record<string, unknown> | string) {
  const data = typeof dataOrNotes === 'string' ? { internalNotes: dataOrNotes } : dataOrNotes
  return api.appointments.updateNotes(id, data)
}

export async function deleteAppointment(id: string) {
  return api.appointments.delete(id)
}

// Desktop: no SMS/email service — stub that returns success
export async function sendAppointmentReminder(_appointmentId: string) {
  return { success: true as const, data: { sent: false }, message: 'Reminders not available in desktop mode' }
}
