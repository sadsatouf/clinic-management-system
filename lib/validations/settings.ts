import { z } from 'zod'

// ═══════════════════════════════════════
// Clinic Settings Validation
// ═══════════════════════════════════════

export const clinicSettingsSchema = z.object({
  name:            z.string().min(2),
  nameAr:          z.string().min(2),
  phone:           z.string().optional(),
  email:           z.string().email().optional(),
  address:         z.string().optional(),
  addressAr:       z.string().optional(),
  licenseNumber:   z.string().optional(),
  defaultCurrency: z.enum(['SAR', 'USD', 'AED', 'KWD', 'BHD', 'OMR', 'QAR', 'JOD', 'SYP']),
  taxRate:         z.number().min(0).max(100),
  timezone:        z.string(),
})

export type ClinicSettingsInput = z.infer<typeof clinicSettingsSchema>
