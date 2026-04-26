// ═══════════════════════════════════════
// COMPATIBILITY WRAPPER — Desktop Edition
// ═══════════════════════════════════════

import { api } from '@/lib/api-client'

type ActionResult<T> = { success: true; data: T; message?: string } | { success: false; error: string }

export async function initializeSystem(data: Record<string, unknown>) {
  return api.setup.initialize(data) as Promise<ActionResult<{ clinicId: string }>>
}
