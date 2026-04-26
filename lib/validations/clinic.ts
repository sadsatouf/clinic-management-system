import { z } from 'zod'

export const clinicSchema = z.object({
  name: z.string().min(2, 'Clinic name is required'),
  nameAr: z.string().min(2, 'اسم العيادة مطلوب'),
  slug: z
    .string()
    .min(3, 'Slug must be at least 3 characters')
    .max(50)
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  address: z.string().optional(),
  addressAr: z.string().optional(),
  licenseNumber: z.string().optional(),
  website: z.string().url().optional().or(z.literal('')),
  defaultCurrency: z.string().default('SAR'),
  taxRate: z.number().min(0).max(100).default(15),
  timezone: z.string().default('Asia/Riyadh'),
})

export const staffSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(2, 'Name is required'),
  nameAr: z.string().min(2, 'الاسم مطلوب'),
  role: z.enum(['ADMIN', 'DOCTOR', 'RECEPTIONIST', 'NURSE']),
  phone: z.string().optional(),
  specialization: z.string().optional(),
  specializationAr: z.string().optional(),
  bio: z.string().optional(),
  bioAr: z.string().optional(),
  yearsOfExperience: z.number().min(0).optional(),
  consultationFee: z.number().min(0).optional(),
})

export const workingHoursSchema = z.object({
  sun: z.object({
    isOpen: z.boolean(),
    start: z.string(),
    end: z.string(),
    breaks: z.array(z.object({ start: z.string(), end: z.string() })),
  }),
  mon: z.object({
    isOpen: z.boolean(),
    start: z.string(),
    end: z.string(),
    breaks: z.array(z.object({ start: z.string(), end: z.string() })),
  }),
  tue: z.object({
    isOpen: z.boolean(),
    start: z.string(),
    end: z.string(),
    breaks: z.array(z.object({ start: z.string(), end: z.string() })),
  }),
  wed: z.object({
    isOpen: z.boolean(),
    start: z.string(),
    end: z.string(),
    breaks: z.array(z.object({ start: z.string(), end: z.string() })),
  }),
  thu: z.object({
    isOpen: z.boolean(),
    start: z.string(),
    end: z.string(),
    breaks: z.array(z.object({ start: z.string(), end: z.string() })),
  }),
  fri: z.object({
    isOpen: z.boolean(),
    start: z.string(),
    end: z.string(),
    breaks: z.array(z.object({ start: z.string(), end: z.string() })),
  }),
  sat: z.object({
    isOpen: z.boolean(),
    start: z.string(),
    end: z.string(),
    breaks: z.array(z.object({ start: z.string(), end: z.string() })),
  }),
})

export type ClinicInput = z.infer<typeof clinicSchema>
export type StaffInput = z.infer<typeof staffSchema>
export type WorkingHoursInput = z.infer<typeof workingHoursSchema>
