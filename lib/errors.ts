import type { Locale } from '@/types'

// ═══════════════════════════════════════
// Base Error Class
// ═══════════════════════════════════════

export class AppError extends Error {
  public code: string
  public statusCode: number
  public details?: unknown

  constructor(code: string, message: string, statusCode = 500, details?: unknown) {
    super(message)
    this.code = code
    this.statusCode = statusCode
    this.details = details
    this.name = 'AppError'
  }
}

// ═══════════════════════════════════════
// Domain Error Classes
// ═══════════════════════════════════════

export class AuthError extends AppError {
  constructor(message = 'Authentication required') {
    super('AUTH_ERROR', message, 401)
    this.name = 'AuthError'
  }
}

export class PermissionError extends AppError {
  public resource: string
  public action: string

  constructor(resource: string, action = '') {
    super('PERMISSION_DENIED', `No permission: ${action} on ${resource}`, 403)
    this.resource = resource
    this.action = action
    this.name = 'PermissionError'
  }
}

export class NotFoundError extends AppError {
  constructor(entity = 'Record') {
    super('NOT_FOUND', `${entity} not found`, 404)
    this.name = 'NotFoundError'
  }
}

export class ConflictError extends AppError {
  constructor(message = 'This record already exists') {
    super('CONFLICT', message, 409)
    this.name = 'ConflictError'
  }
}

export class ValidationError extends AppError {
  public fieldErrors?: Record<string, string>

  constructor(message = 'Validation failed', fieldErrors?: Record<string, string>) {
    super('VALIDATION_ERROR', message, 422)
    this.fieldErrors = fieldErrors
    this.name = 'ValidationError'
  }
}

export class RateLimitError extends AppError {
  constructor(message = 'Too many attempts, please try again later') {
    super('RATE_LIMITED', message, 429)
    this.name = 'RateLimitError'
  }
}

export class AppointmentConflictError extends AppError {
  constructor() {
    super('APPOINTMENT_CONFLICT', 'Time slot already booked', 409)
    this.name = 'AppointmentConflictError'
  }
}

export class OutsideWorkingHoursError extends AppError {
  constructor() {
    super('OUTSIDE_WORKING_HOURS', 'Outside working hours', 409)
    this.name = 'OutsideWorkingHoursError'
  }
}

export class OtpExpiredError extends AppError {
  constructor() {
    super('OTP_EXPIRED', 'OTP expired', 400)
    this.name = 'OtpExpiredError'
  }
}

export class OtpInvalidError extends AppError {
  constructor() {
    super('OTP_INVALID', 'OTP invalid', 400)
    this.name = 'OtpInvalidError'
  }
}

export class InvoicePaidError extends AppError {
  constructor() {
    super('INVOICE_PAID', 'Invoice already paid', 409)
    this.name = 'InvoicePaidError'
  }
}

export class SetupCompleteError extends AppError {
  constructor() {
    super('SETUP_COMPLETE', 'System already initialized', 409)
    this.name = 'SetupCompleteError'
  }
}

// ═══════════════════════════════════════
// Bilingual Error Messages
// ═══════════════════════════════════════

export const ERROR_MESSAGES: Record<string, { en: string; ar: string }> = {
  AUTH_ERROR: {
    en: 'Session expired. Please log in again.',
    ar: 'انتهت جلستك. يرجى تسجيل الدخول مجدداً.',
  },
  PERMISSION_DENIED: {
    en: "You don't have permission for this action.",
    ar: 'ليس لديك صلاحية للقيام بهذا الإجراء.',
  },
  NOT_FOUND: {
    en: 'The requested record was not found.',
    ar: 'السجل المطلوب غير موجود.',
  },
  CONFLICT: {
    en: 'This record already exists.',
    ar: 'هذا السجل موجود مسبقاً.',
  },
  VALIDATION_ERROR: {
    en: 'Please check the form for errors.',
    ar: 'يرجى مراجعة البيانات المدخلة.',
  },
  RATE_LIMITED: {
    en: 'Too many attempts. Please try again later.',
    ar: 'محاولات كثيرة جداً. يرجى المحاولة لاحقاً.',
  },
  APPOINTMENT_CONFLICT: {
    en: 'This time slot is already booked.',
    ar: 'هذا الوقت محجوز مسبقاً.',
  },
  OUTSIDE_WORKING_HOURS: {
    en: "Outside the doctor's working hours.",
    ar: 'خارج ساعات عمل الطبيب.',
  },
  OTP_EXPIRED: {
    en: 'Verification code expired. Request a new one.',
    ar: 'انتهت صلاحية الرمز. اطلب رمزاً جديداً.',
  },
  OTP_INVALID: {
    en: 'Invalid verification code.',
    ar: 'رمز التحقق غير صحيح.',
  },
  INVOICE_PAID: {
    en: 'Invoice already paid and cannot be modified.',
    ar: 'الفاتورة مدفوعة ولا يمكن تعديلها.',
  },
  SETUP_COMPLETE: {
    en: 'System is already initialized.',
    ar: 'النظام مهيّأ مسبقاً.',
  },
  DEFAULT: {
    en: 'An unexpected error occurred.',
    ar: 'حدث خطأ غير متوقع.',
  },
}

// ═══════════════════════════════════════
// Error Helpers
// ═══════════════════════════════════════

export function getErrorMessage(err: unknown, locale: Locale = 'en'): string {
  if (err instanceof AppError) {
    const msg = ERROR_MESSAGES[err.code]
    if (msg) return msg[locale]
    return err.message
  }

  if (err instanceof Error) {
    // Never expose Prisma internals to client
    if (err.message.includes('Prisma') || err.message.includes('prisma')) {
      return ERROR_MESSAGES.DEFAULT[locale]
    }
    if (process.env.NODE_ENV === 'development') {
      return err.message
    }
    return ERROR_MESSAGES.DEFAULT[locale]
  }

  if (typeof err === 'string') return err

  return ERROR_MESSAGES.DEFAULT[locale]
}

export function isAppError(err: unknown): err is AppError {
  return err instanceof AppError
}
