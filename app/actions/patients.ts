// ═══════════════════════════════════════
// COMPATIBILITY WRAPPER — Desktop Edition
// These wrappers match the original server action signatures
// but delegate to the Express API via api-client.
// Components only need to change import paths if using 'use server' directly.
// ═══════════════════════════════════════

import { api } from '@/lib/api-client'

type ActionResult<T> = { success: true; data: T; message?: string } | { success: false; error: string; fieldErrors?: Record<string, string> }

export async function searchPatients(params: Record<string, unknown> = {}): Promise<ActionResult<{ items: Record<string, unknown>[]; total: number; page: number; pageSize: number; totalPages: number }>> {
  return api.patients.search(params) as Promise<ActionResult<{ items: Record<string, unknown>[]; total: number; page: number; pageSize: number; totalPages: number }>>
}

export async function getPatientStats(): Promise<ActionResult<Record<string, unknown>>> {
  return api.patients.getStats() as Promise<ActionResult<Record<string, unknown>>>
}

export async function getPatient(id: string): Promise<ActionResult<Record<string, unknown>>> {
  return api.patients.get(id) as Promise<ActionResult<Record<string, unknown>>>
}

export async function getPatientProfile(id: string): Promise<ActionResult<Record<string, unknown>>> {
  return api.patients.getProfile(id) as Promise<ActionResult<Record<string, unknown>>>
}

export type PatientProfile = Record<string, unknown>

export async function getPatientTimeline(id: string): Promise<ActionResult<Record<string, unknown>[]>> {
  return api.patients.getTimeline(id) as Promise<ActionResult<Record<string, unknown>[]>>
}

export async function createPatient(data: Record<string, unknown>): Promise<ActionResult<{ id: string }>> {
  return api.patients.create(data) as Promise<ActionResult<{ id: string }>>
}

export async function updatePatient(id: string, data: Record<string, unknown>): Promise<ActionResult<{ id: string }>> {
  return api.patients.update(id, data) as Promise<ActionResult<{ id: string }>>
}

export async function togglePatientStatus(id: string): Promise<ActionResult<{ id: string; isActive: boolean }>> {
  return api.patients.toggleStatus(id) as Promise<ActionResult<{ id: string; isActive: boolean }>>
}

export async function deletePatient(id: string): Promise<ActionResult<{ id: string }>> {
  return api.patients.delete(id) as Promise<ActionResult<{ id: string }>>
}
