// Client-safe utilities — no server-only imports (prisma, auth, etc.)
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, formatDistanceToNow, differenceInYears, differenceInMonths } from 'date-fns'
import { ar } from 'date-fns/locale'
import type {
  Locale,
  BMIResult,
  AgeResult,
  InvoiceTotals,
  InvoiceLineItem,
  DiscountType,
  WorkingHours,
  DaySchedule,
} from '@/types'

// ═══════════════════════════════════════
// Tailwind Merge Helper
// ═══════════════════════════════════════

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}

// ═══════════════════════════════════════
// Date Utilities
// ═══════════════════════════════════════

export function formatDate(
  date: Date | string,
  locale: Locale = 'en',
  formatStr?: string
): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const fmt = formatStr || (locale === 'ar' ? 'dd/MM/yyyy' : 'MMM dd, yyyy')
  return format(d, fmt, { locale: locale === 'ar' ? ar : undefined })
}

export function formatDateTime(date: Date | string, locale: Locale = 'en'): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const fmt = locale === 'ar' ? 'dd/MM/yyyy HH:mm' : 'MMM dd, yyyy h:mm a'
  return format(d, fmt, { locale: locale === 'ar' ? ar : undefined })
}

export function formatRelativeTime(date: Date | string, locale: Locale = 'en'): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return formatDistanceToNow(d, {
    addSuffix: true,
    locale: locale === 'ar' ? ar : undefined,
  })
}

export function formatTime(date: Date | string, locale: Locale = 'en'): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return format(d, locale === 'ar' ? 'HH:mm' : 'h:mm a')
}

// ═══════════════════════════════════════
// Working Hours & Availability
// ═══════════════════════════════════════

const dayKeys: (keyof WorkingHours)[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

export function getDaySchedule(workingHours: WorkingHours, date: Date): DaySchedule | null {
  const dayIndex = date.getDay()
  const dayKey = dayKeys[dayIndex]
  const schedule = workingHours[dayKey]
  return schedule?.isOpen ? schedule : null
}

export function generateTimeSlots(start: string, end: string, interval: number): string[] {
  const slots: string[] = []
  const [startHour, startMin] = start.split(':').map(Number)
  const [endHour, endMin] = end.split(':').map(Number)
  let currentMinutes = startHour * 60 + startMin
  const endMinutes = endHour * 60 + endMin
  while (currentMinutes < endMinutes) {
    const hours = Math.floor(currentMinutes / 60)
    const mins = currentMinutes % 60
    slots.push(`${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`)
    currentMinutes += interval
  }
  return slots
}

export function isWorkingHour(date: Date, workingHours: WorkingHours): boolean {
  const schedule = getDaySchedule(workingHours, date)
  if (!schedule) return false
  const timeStr = format(date, 'HH:mm')
  if (timeStr < schedule.start || timeStr >= schedule.end) return false
  for (const brk of schedule.breaks) {
    if (timeStr >= brk.start && timeStr < brk.end) return false
  }
  return true
}

function addMinutesToTime(time: string, minutes: number): string {
  const [h, m] = time.split(':').map(Number)
  const totalMin = h * 60 + m + minutes
  const hours = Math.floor(totalMin / 60)
  const mins = totalMin % 60
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`
}

export function getAvailableSlots(
  date: Date,
  workingHours: WorkingHours,
  bookedSlots: { start: Date; end: Date }[],
  duration: number
): string[] {
  const schedule = getDaySchedule(workingHours, date)
  if (!schedule) return []
  const allSlots = generateTimeSlots(schedule.start, schedule.end, duration)
  const slotsAfterBreaks = allSlots.filter(slot => {
    for (const brk of schedule.breaks) {
      const slotEnd = addMinutesToTime(slot, duration)
      if (slot < brk.end && slotEnd > brk.start) return false
    }
    return true
  })
  return slotsAfterBreaks.filter(slot => {
    const slotStart = new Date(date)
    const [h, m] = slot.split(':').map(Number)
    slotStart.setHours(h, m, 0, 0)
    const slotEnd = new Date(slotStart)
    slotEnd.setMinutes(slotEnd.getMinutes() + duration)
    return !bookedSlots.some(booked => slotStart < booked.end && slotEnd > booked.start)
  })
}

// ═══════════════════════════════════════
// Reference Number Generators
// ═══════════════════════════════════════

export function generateAppointmentRef(count: number): string {
  const year = new Date().getFullYear()
  return `APT-${year}-${(count + 1).toString().padStart(5, '0')}`
}

export function generateInvoiceRef(count: number): string {
  const year = new Date().getFullYear()
  return `INV-${year}-${(count + 1).toString().padStart(5, '0')}`
}

export function generatePrescriptionRef(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let result = 'RX-'
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

export function generatePatientRef(count: number): string {
  const year = new Date().getFullYear()
  return `PT-${year}-${(count + 1).toString().padStart(5, '0')}`
}

// ═══════════════════════════════════════
// Medical Calculators
// ═══════════════════════════════════════

export function calculateBMI(weight: number, height: number): BMIResult {
  if (height <= 0 || weight <= 0) return { value: 0, category: 'normal' }
  const heightInMeters = height / 100
  const bmi = weight / (heightInMeters * heightInMeters)
  const value = Math.round(bmi * 10) / 10
  let category: BMIResult['category']
  if (bmi < 18.5) category = 'underweight'
  else if (bmi < 25) category = 'normal'
  else if (bmi < 30) category = 'overweight'
  else category = 'obese'
  return { value, category }
}

export function calculateAge(dob: Date | string): AgeResult {
  const birthDate = typeof dob === 'string' ? new Date(dob) : dob
  const now = new Date()
  const years = differenceInYears(now, birthDate)
  const months = differenceInMonths(now, birthDate) % 12
  let display: string
  if (years === 0) display = `${months}m`
  else if (months === 0) display = `${years}y`
  else display = `${years}y ${months}m`
  return { years, months, display }
}

export function getBPCategory(
  systolic: number,
  diastolic: number
): 'normal' | 'elevated' | 'high1' | 'high2' | 'crisis' {
  if (systolic >= 180 || diastolic >= 120) return 'crisis'
  if (systolic >= 140 || diastolic >= 90) return 'high2'
  if (systolic >= 130 || diastolic >= 80) return 'high1'
  if (systolic >= 120 && diastolic < 80) return 'elevated'
  return 'normal'
}

// ═══════════════════════════════════════
// Financial Utilities
// ═══════════════════════════════════════

const currencySymbolMap: Record<string, string> = {
  SAR: 'ر.س',
  USD: '$',
  AED: 'د.إ',
  KWD: 'د.ك',
  BHD: 'د.ب',
  OMR: 'ر.ع',
  QAR: 'ر.ق',
  JOD: 'د.أ',
  SYP: 'ل.س',
}

export function getCurrencySymbol(currency: string): string {
  return currencySymbolMap[currency] || currency
}

export function formatCurrency(amount: number, currency: string = 'SAR', locale: Locale = 'en'): string {
  const symbol = getCurrencySymbol(currency)
  if (locale === 'ar') {
    const formatted = amount.toLocaleString('ar-SA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    return `${formatted} ${symbol}`
  }
  return `${currency} ${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function calculateInvoiceTotals(
  lineItems: InvoiceLineItem[],
  discountType: DiscountType | null,
  discountValue: number,
  taxRate: number,
  insuranceCoverage: number
): InvoiceTotals {
  const subtotal = lineItems.reduce((sum, item) => sum + item.qty * item.unitPrice, 0)
  let discountAmount = 0
  if (discountType === 'PERCENTAGE') discountAmount = subtotal * (discountValue / 100)
  else if (discountType === 'FIXED') discountAmount = discountValue
  const afterDiscount = subtotal - discountAmount
  const taxAmount = afterDiscount * (taxRate / 100)
  const beforeInsurance = afterDiscount + taxAmount
  const insuranceAmount = beforeInsurance * (insuranceCoverage / 100)
  const total = beforeInsurance - insuranceAmount
  return {
    subtotal: Math.round(subtotal * 100) / 100,
    discountAmount: Math.round(discountAmount * 100) / 100,
    taxAmount: Math.round(taxAmount * 100) / 100,
    insuranceAmount: Math.round(insuranceAmount * 100) / 100,
    total: Math.round(total * 100) / 100,
  }
}

// ═══════════════════════════════════════
// Phone Formatting
// ═══════════════════════════════════════

export function formatPhone(phone: string): string {
  const cleaned = phone.replace(/\D/g, '')
  if (cleaned.startsWith('966') && cleaned.length === 12) {
    return `+${cleaned.slice(0, 3)} ${cleaned.slice(3, 5)} ${cleaned.slice(5, 8)} ${cleaned.slice(8)}`
  }
  return phone
}

// ═══════════════════════════════════════
// Zod Error Formatter
// ═══════════════════════════════════════

export function formatZodErrors(err: { issues: Array<{ path: PropertyKey[]; message: string }> }): Record<string, string> {
  const fieldErrors: Record<string, string> = {}
  for (const issue of err.issues) {
    const path = issue.path.map(String).join('.')
    if (!fieldErrors[path]) fieldErrors[path] = issue.message
  }
  return fieldErrors
}

// ═══════════════════════════════════════
// Number Formatting
// ═══════════════════════════════════════

export function formatNumber(num: number, locale: Locale = 'en'): string {
  return num.toLocaleString(locale === 'ar' ? 'ar-SA' : 'en-US')
}

export function formatPercentage(value: number, locale: Locale = 'en'): string {
  const formatted = value.toLocaleString(locale === 'ar' ? 'ar-SA' : 'en-US', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
  return locale === 'ar' ? `${formatted}٪` : `${formatted}%`
}

// ═══════════════════════════════════════
// Slug Generator
// ═══════════════════════════════════════

export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim()
}

// ═══════════════════════════════════════
// Status Color Maps
// ═══════════════════════════════════════

export const appointmentStatusColors: Record<string, { bg: string; text: string }> = {
  PENDING: { bg: 'bg-amber-100', text: 'text-amber-800' },
  CONFIRMED: { bg: 'bg-blue-100', text: 'text-blue-800' },
  IN_PROGRESS: { bg: 'bg-emerald-100', text: 'text-emerald-800' },
  COMPLETED: { bg: 'bg-slate-100', text: 'text-slate-600' },
  CANCELLED: { bg: 'bg-red-100', text: 'text-red-800' },
  NO_SHOW: { bg: 'bg-orange-100', text: 'text-orange-800' },
}

export const invoiceStatusColors: Record<string, { bg: string; text: string }> = {
  DRAFT: { bg: 'bg-gray-100', text: 'text-gray-800' },
  SENT: { bg: 'bg-blue-100', text: 'text-blue-800' },
  PAID: { bg: 'bg-emerald-100', text: 'text-emerald-800' },
  OVERDUE: { bg: 'bg-red-100', text: 'text-red-800' },
  CANCELLED: { bg: 'bg-slate-100', text: 'text-slate-600' },
}

// ═══════════════════════════════════════
// Blood Type Display Map
// ═══════════════════════════════════════

export const bloodTypeMap: Record<string, string> = {
  A_POS: 'A+', A_NEG: 'A-',
  B_POS: 'B+', B_NEG: 'B-',
  AB_POS: 'AB+', AB_NEG: 'AB-',
  O_POS: 'O+', O_NEG: 'O-',
}

export const bloodTypeReverseMap: Record<string, string> = Object.fromEntries(
  Object.entries(bloodTypeMap).map(([k, v]) => [v, k])
)
