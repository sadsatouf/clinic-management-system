// ═══════════════════════════════════════
// COMPATIBILITY WRAPPER — Desktop Edition
// ═══════════════════════════════════════

import { api } from '@/lib/api-client'

type ActionResult<T> = { success: true; data: T; message?: string } | { success: false; error: string }

export async function getDashboardStats() {
  return api.dashboard.getStats() as Promise<ActionResult<Record<string, unknown>>>
}

export async function getTodayQueue() {
  return api.dashboard.getQueue() as Promise<ActionResult<Record<string, unknown>[]>>
}

export async function getDoctorScheduleToday() {
  return api.dashboard.getSchedule() as Promise<ActionResult<Record<string, unknown>[]>>
}

export async function getBillingStats() {
  return api.dashboard.getBillingStats() as Promise<ActionResult<Record<string, unknown>>>
}

export async function getRecentInvoices(limit?: number) {
  return api.dashboard.getRecentInvoices(limit) as Promise<ActionResult<Record<string, unknown>[]>>
}

export async function getReportsData() {
  return api.dashboard.getReportsData() as Promise<ActionResult<Record<string, unknown>>>
}
