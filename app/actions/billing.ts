// ═══════════════════════════════════════
// COMPATIBILITY WRAPPER — Desktop Edition
// ═══════════════════════════════════════

import { api } from '@/lib/api-client'

type ActionResult<T> = { success: true; data: T; message?: string } | { success: false; error: string }

export async function searchInvoices(params: Record<string, unknown> = {}) {
  return api.billing.searchInvoices(params)
}

export async function getInvoice(id: string) {
  return api.billing.getInvoice(id) as Promise<ActionResult<Record<string, unknown>>>
}

export async function getRevenueStats() {
  return api.billing.getRevenueStats()
}

export async function getAppointmentForInvoice(appointmentId: string) {
  return api.billing.getAppointmentForInvoice(appointmentId)
}

export async function createInvoice(data: Record<string, unknown>) {
  return api.billing.createInvoice(data)
}

export async function recordPayment(params: { invoiceId: string; amount: number; method: string; reference?: string; notes?: string } | any) {
  const { invoiceId, ...data } = params
  return api.billing.recordPayment(invoiceId, data)
}

export async function updateInvoiceStatus(id: string, status: string) {
  return api.billing.updateInvoiceStatus(id, status)
}
