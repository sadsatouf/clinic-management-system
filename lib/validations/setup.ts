import { z } from 'zod'

// ═══════════════════════════════════════
// Setup Wizard Validation
// ═══════════════════════════════════════

export const setupSchema = z.object({
  clinicName:   z.string().min(2, 'At least 2 characters').max(100),
  clinicNameAr: z.string().min(2, 'على الأقل حرفين').max(100),
  slug: z.string()
    .min(3, 'At least 3 characters')
    .max(50)
    .regex(/^[a-z0-9-]+$/, 'Only lowercase letters, numbers, hyphens'),
  currency: z.enum(['SAR', 'USD', 'AED', 'KWD', 'BHD', 'OMR', 'QAR', 'JOD', 'SYP']),
  timezone: z.string().min(1),
  adminName:   z.string().min(2).max(100),
  adminNameAr: z.string().min(2).max(100),
  adminEmail:  z.string().email('بريد إلكتروني غير صالح'),
  adminPassword: z.string()
    .min(8, 'يجب أن تكون 8 أحرف على الأقل')
    .regex(/[A-Z]/, 'يجب أن تحتوي على حرف كبير')
    .regex(/[0-9]/, 'يجب أن تحتوي على رقم'),
  confirmPassword: z.string(),
}).refine(d => d.adminPassword === d.confirmPassword, {
  message: 'كلمتا المرور غير متطابقتين',
  path: ['confirmPassword'],
})

export type SetupInput = z.infer<typeof setupSchema>
