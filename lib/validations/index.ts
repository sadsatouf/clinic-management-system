// ═══════════════════════════════════════
// Validation Schemas — Central Re-export
// ═══════════════════════════════════════

export * from './patient'
export * from './appointment'
export * from './medical-record'
export * from './invoice'
export * from './auth'
export * from './setup'
export * from './staff'
export * from './settings'

// Re-export shared validators from staff (where they're defined)
export { saudiPhone, arabicText, cuidId, futureDate, pastDate } from './staff'
