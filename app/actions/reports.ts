// ═══════════════════════════════════════
// COMPATIBILITY WRAPPER — Desktop Edition
// ═══════════════════════════════════════

import { api } from '@/lib/api-client'

type ActionResult<T> = { success: true; data: T; message?: string } | { success: false; error: string }

export type MonthlyReportData = Record<string, unknown>

export async function generateMonthlyReport(month: number, year: number) {
  return api.reports.getMonthlyReport(month, year) as Promise<ActionResult<MonthlyReportData>>
}

// PDF export is now handled client-side using @react-pdf/renderer directly
export async function exportMonthlyReportPDF(month: number, year: number) {
  // First get the report data, then PDF is rendered client-side
  return api.reports.getMonthlyReport(month, year) as Promise<ActionResult<MonthlyReportData>>
}
