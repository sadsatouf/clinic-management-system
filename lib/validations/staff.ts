import { z } from 'zod'

// ═══════════════════════════════════════
// Shared Field Validators
// ═══════════════════════════════════════

export const saudiPhone = z.string()
  .regex(/^(\+966|00966|0)(5\d{8})$/, {
    message: 'رقم الهاتف غير صحيح. مثال: 0512345678'
  })
  .transform(phone => phone.replace(/^(00966|0)/, '+966'))

export const arabicText = z.string()
  .regex(/[\u0600-\u06FF]/, 'يجب أن يحتوي على حروف عربية')

export const cuidId = z.string().min(1, 'معرّف غير صالح')

export const futureDate = z.coerce.date()
  .min(new Date(), 'يجب أن يكون التاريخ في المستقبل')

export const pastDate = z.coerce.date()
  .max(new Date(), 'يجب أن يكون التاريخ في الماضي')

// ═══════════════════════════════════════
// Staff Validation
// ═══════════════════════════════════════

const dayScheduleSchema = z.object({
  isOpen: z.boolean(),
  start:  z.string().regex(/^([0-1]\d|2[0-3]):[0-5]\d$/).optional(),
  end:    z.string().regex(/^([0-1]\d|2[0-3]):[0-5]\d$/).optional(),
  breaks: z.array(z.object({
    start: z.string().regex(/^([0-1]\d|2[0-3]):[0-5]\d$/),
    end:   z.string().regex(/^([0-1]\d|2[0-3]):[0-5]\d$/),
  })).default([]),
}).refine(d => {
  if (d.isOpen && (!d.start || !d.end)) return false
  if (d.isOpen && d.start && d.end && d.start >= d.end) return false
  return true
}, { message: 'وقت البداية يجب أن يكون قبل وقت النهاية' })

export const workingHoursSchema = z.object({
  sun: dayScheduleSchema,
  mon: dayScheduleSchema,
  tue: dayScheduleSchema,
  wed: dayScheduleSchema,
  thu: dayScheduleSchema,
  fri: dayScheduleSchema,
  sat: dayScheduleSchema,
})

export const staffSchema = z.object({
  name:              z.string().min(2).max(100),
  nameAr:            z.string().min(2).max(100),
  email:             z.string().email().optional().or(z.literal('')),
  phone:             saudiPhone,
  role:              z.enum(['DOCTOR', 'RECEPTIONIST', 'NURSE', 'ADMIN']),
  specialization:    z.string().optional(),
  specializationAr:  z.string().optional(),
  consultationFee:   z.number().min(0).optional(),
  yearsOfExperience: z.number().min(0).max(60).optional(),
  bio:               z.string().max(1000).optional(),
  bioAr:             z.string().max(1000).optional(),
})

export const createStaffSchema = staffSchema.extend({
  password: z.string()
    .min(8, 'يجب أن تكون 8 أحرف على الأقل')
    .regex(/[A-Z]/, 'يجب أن تحتوي على حرف كبير')
    .regex(/[0-9]/, 'يجب أن تحتوي على رقم'),
  confirmPassword: z.string(),
}).refine(d => d.password === d.confirmPassword, {
  message: 'كلمتا المرور غير متطابقتين',
  path: ['confirmPassword'],
})

export type StaffInput = z.infer<typeof staffSchema>
export type CreateStaffInput = z.infer<typeof createStaffSchema>
export type WorkingHoursInput = z.infer<typeof workingHoursSchema>
