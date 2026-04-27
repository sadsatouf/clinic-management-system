import { z } from 'zod'

export const patientSchema = z.object({
  name: z
    .string()
    .max(100, 'Name cannot exceed 100 characters')
    .optional()
    .or(z.literal('')),
  nameAr: z
    .string()
    .min(2, 'الاسم يجب أن يكون حرفين على الأقل')
    .max(100, 'الاسم لا يمكن أن يتجاوز 100 حرف'),
  dob: z
    .string()
    .optional()
    .refine(
      val => {
        if (!val) return true
        const date = new Date(val)
        return date <= new Date()
      },
      { message: 'Date of birth must be in the past' }
    ),
  gender: z.enum(['MALE', 'FEMALE'], { required_error: 'الجنس مطلوب' }),
  phone: z
    .string()
    .min(1, 'Phone number is required')
    .regex(
      /^\+?(966|971|973|974|968|965)?[0-9]{8,10}$/,
      'Invalid phone number format'
    ),
  email: z
    .string()
    .email('Invalid email address')
    .optional()
    .or(z.literal('')),
  nationalId: z
    .string()
    .optional()
    .refine(
      val => {
        if (!val) return true
        return /^[0-9]{10}$/.test(val)
      },
      { message: 'National ID must be 10 digits' }
    ),
  bloodType: z
    .enum(['A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG'])
    .optional(),
  allergies: z.array(z.string()).default([]),
  chronicConditions: z.array(z.string()).default([]),
  emergencyContactName: z.string().optional(),
  emergencyContactPhone: z
    .string()
    .optional()
    .refine(
      val => {
        if (!val) return true
        return /^\+?[0-9]{8,15}$/.test(val)
      },
      { message: 'Invalid emergency contact phone' }
    ),
  emergencyContactRelation: z.string().optional(),
  notes: z.string().optional(),
  avatar: z.string().optional(),
})

export const patientSearchSchema = z.object({
  query: z.string().optional(),
  gender: z.enum(['MALE', 'FEMALE']).optional(),
  bloodType: z
    .enum(['A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG'])
    .optional(),
  hasInsurance: z.boolean().optional(),
  isActive: z.boolean().optional(),
  page: z.number().min(1).default(1),
  pageSize: z.number().min(1).max(100).default(20),
  sortBy: z.enum(['name', 'createdAt', 'lastVisit']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
})

export const insuranceSchema = z.object({
  provider: z.string().min(1, 'Provider is required'),
  providerAr: z.string().optional(),
  policyNumber: z.string().min(1, 'Policy number is required'),
  coverageType: z.string().optional(),
  coveragePercentage: z
    .number()
    .min(0, 'Coverage must be at least 0%')
    .max(100, 'Coverage cannot exceed 100%'),
  validFrom: z.string().optional(),
  validUntil: z.string().optional(),
  isActive: z.boolean().default(true),
})

export type PatientInput = z.infer<typeof patientSchema>
export type PatientSearchInput = z.infer<typeof patientSearchSchema>
export type InsuranceInput = z.infer<typeof insuranceSchema>
