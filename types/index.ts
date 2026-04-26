// types/index.ts — THE SINGLE SOURCE OF TRUTH

export type Locale = 'ar' | 'en'

export type UserRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'DOCTOR'
  | 'RECEPTIONIST'
  | 'NURSE'

export type AppointmentStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW'

export type AppointmentType =
  | 'CONSULTATION'
  | 'FOLLOW_UP'
  | 'PROCEDURE'
  | 'EMERGENCY'
  | 'CHECKUP'

export type InvoiceStatus =
  | 'DRAFT'
  | 'SENT'
  | 'PAID'
  | 'OVERDUE'
  | 'CANCELLED'

export type PaymentMethod = 'CASH' | 'CARD' | 'INSURANCE' | 'TRANSFER'

export type BloodType = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-'

export type Gender = 'MALE' | 'FEMALE'

export type DiagnosisSeverity = 'MILD' | 'MODERATE' | 'SEVERE'

export type DiscountType = 'PERCENTAGE' | 'FIXED'

export type NotificationType =
  | 'APPOINTMENT_REMINDER'
  | 'APPOINTMENT_CONFIRMED'
  | 'APPOINTMENT_CANCELLED'
  | 'INVOICE_SENT'
  | 'PAYMENT_RECEIVED'
  | 'GENERAL'

// Session shape — injected in every server action and API route
export interface SessionUser {
  id: string
  email: string
  name: string
  nameAr: string
  role: UserRole
  clinicId: string
  clinicSlug: string
  avatar?: string
}

// Server Action response wrapper — ALWAYS use this shape
export type ActionResult<T = void> =
  | { success: true; data: T; message?: string }
  | { success: false; error: string; fieldErrors?: Record<string, string> }

// Pagination
export interface PaginationParams {
  page: number
  pageSize: number
}

export interface PaginatedResult<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

// Bilingual text — used for any user-facing label stored in DB
export interface BilingualText {
  en: string
  ar: string
}

// Working hours structure
export interface DaySchedule {
  isOpen: boolean
  start: string
  end: string
  breaks: { start: string; end: string }[]
}

export interface WorkingHours {
  sun: DaySchedule
  mon: DaySchedule
  tue: DaySchedule
  wed: DaySchedule
  thu: DaySchedule
  fri: DaySchedule
  sat: DaySchedule
}

// Vitals
export interface Vitals {
  bp_systolic?: number
  bp_diastolic?: number
  heartRate?: number
  temp?: number
  weight?: number
  height?: number
  bmi?: number
  o2sat?: number
}

// Diagnosis
export interface Diagnosis {
  icd10Code: string
  description: string
  descriptionAr: string
  isPrimary: boolean
  severity: DiagnosisSeverity
}

// Medication
export interface Medication {
  name: string
  nameAr: string
  dosage: string
  frequency: string
  duration: string
  instructions: string
  instructionsAr: string
}

// Invoice line item
export interface InvoiceLineItem {
  description: string
  descriptionAr: string
  qty: number
  unitPrice: number
  total: number
  type: 'SERVICE' | 'PROCEDURE' | 'MEDICATION' | 'TEST' | 'OTHER'
}

// Timeline event (patient profile)
export interface TimelineEvent {
  id: string
  type: 'APPOINTMENT' | 'MEDICAL_RECORD' | 'INVOICE' | 'NOTE'
  date: Date
  title: string
  titleAr: string
  description: string
  status?: string
  doctorName?: string
  link: string
}

// Patient stats
export interface PatientStats {
  total: number
  newThisMonth: number
  activeToday: number
  withInsurance: number
  byGender: { male: number; female: number }
  byBloodType: Record<string, number>
}

// Revenue stats
export interface RevenueStats {
  today: { total: number; count: number; vsYesterdayPct: number }
  thisWeek: { total: number; count: number }
  thisMonth: { total: number; count: number; vsLastMonthPct: number }
  thisYear: { total: number; count: number }
  outstanding: { total: number; count: number }
  byPaymentMethod: Record<PaymentMethod, number>
  trend: { date: string; amount: number }[]
  topDoctors: { doctorId: string; doctorName: string; total: number; count: number }[]
}

// Availability
export interface AvailabilityResult {
  workingHours: { start: string; end: string } | null
  bookedSlots: { start: Date; end: Date }[]
  availableSlots: string[]
}

// SSE Event
export interface AppointmentEvent {
  type: 'APPOINTMENT_CREATED' | 'APPOINTMENT_UPDATED' | 'APPOINTMENT_CANCELLED'
  payload: {
    id: string
    status: AppointmentStatus
    patientName: string
    doctorName: string
    scheduledAt: string
  }
}

// Search params
export interface SearchPatientsParams extends PaginationParams {
  query?: string
  gender?: Gender
  bloodType?: BloodType
  hasInsurance?: boolean
  isActive?: boolean
  sortBy?: 'name' | 'createdAt' | 'lastVisit'
  sortOrder?: 'asc' | 'desc'
}

// BMI result
export interface BMIResult {
  value: number
  category: 'underweight' | 'normal' | 'overweight' | 'obese'
}

// Age result
export interface AgeResult {
  years: number
  months: number
  display: string
}

// Invoice totals
export interface InvoiceTotals {
  subtotal: number
  discountAmount: number
  taxAmount: number
  insuranceAmount: number
  total: number
}
