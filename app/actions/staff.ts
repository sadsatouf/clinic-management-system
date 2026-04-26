// ═══════════════════════════════════════
// COMPATIBILITY WRAPPER — Desktop Edition
// ═══════════════════════════════════════

import { api } from '@/lib/api-client'

type ActionResult<T> = { success: true; data: T; message?: string } | { success: false; error: string }

export async function getStaffList(params: Record<string, unknown> = {}) {
  return api.staff.getList(params)
}

export async function getDoctors() {
  return api.staff.getDoctors()
}

export async function getStaffMember(id: string) {
  return api.staff.get(id) as Promise<ActionResult<Record<string, unknown>>>
}

export async function getStaffProfile(id: string) {
  return api.staff.getProfile(id) as Promise<ActionResult<Record<string, unknown>>>
}

export type StaffProfile = Record<string, unknown>
export type StaffPerformance = Record<string, unknown>

export async function getStaffAppointments(id: string, weekStart: string, weekEnd: string) {
  return api.staff.getAppointments(id, weekStart, weekEnd)
}

export async function getStaffPerformance(id: string) {
  return api.staff.getPerformance(id) as Promise<ActionResult<StaffPerformance>>
}

export async function createStaffMember(data: Record<string, unknown>) {
  return api.staff.create(data)
}

export async function updateWorkingHours(id: string, workingHours: Record<string, unknown>) {
  return api.staff.updateWorkingHours(id, workingHours)
}

export async function toggleStaffLeave(id: string, isOnLeave: boolean, leaveUntil?: string) {
  return api.staff.toggleLeave(id, isOnLeave, leaveUntil)
}

export async function toggleStaffStatus(id: string, isActive: boolean) {
  return api.staff.toggleStatus(id, isActive)
}

export async function deleteStaffMember(id: string) {
  return api.staff.delete(id)
}

export async function updateStaffMember(id: string, data: Record<string, unknown>) {
  return api.staff.update(id, data)
}
