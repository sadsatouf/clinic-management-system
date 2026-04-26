// ═══════════════════════════════════════
// Enum Validation — Desktop Edition
// SQLite has no native enums; validate at runtime
// ═══════════════════════════════════════

export const ENUMS = {
  UserRole:          ['SUPER_ADMIN', 'ADMIN', 'DOCTOR', 'RECEPTIONIST', 'NURSE'],
  AppointmentStatus: ['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW'],
  AppointmentType:   ['CONSULTATION', 'FOLLOW_UP', 'PROCEDURE', 'EMERGENCY', 'CHECKUP'],
  InvoiceStatus:     ['DRAFT', 'SENT', 'PAID', 'OVERDUE', 'CANCELLED'],
  PaymentMethod:     ['CASH', 'CARD', 'INSURANCE', 'TRANSFER'],
  Gender:            ['MALE', 'FEMALE'],
  BloodType:         ['A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG'],
  DiagnosisSeverity: ['MILD', 'MODERATE', 'SEVERE'],
  DiscountType:      ['PERCENTAGE', 'FIXED'],
  NotificationType:  ['APPOINTMENT_REMINDER', 'APPOINTMENT_CONFIRMED', 'APPOINTMENT_CANCELLED',
                      'INVOICE_SENT', 'PAYMENT_RECEIVED', 'GENERAL'],
} as const

export type EnumName = keyof typeof ENUMS

export function isValidEnum(enumName: EnumName, value: string): boolean {
  return (ENUMS[enumName] as readonly string[]).includes(value)
}

export function assertValidEnum(enumName: EnumName, value: string): void {
  if (!isValidEnum(enumName, value)) {
    throw new Error(`Invalid ${enumName}: "${value}". Valid values: ${ENUMS[enumName].join(', ')}`)
  }
}

// ── Appointment State Machine ────────

export const VALID_TRANSITIONS: Record<string, string[]> = {
  PENDING:     ['CONFIRMED', 'CANCELLED'],
  CONFIRMED:   ['IN_PROGRESS', 'CANCELLED', 'NO_SHOW'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
  COMPLETED:   [],
  CANCELLED:   [],
  NO_SHOW:     [],
}

export function isValidTransition(from: string, to: string): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false
}
