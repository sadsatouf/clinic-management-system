import { z } from 'zod'

const lineItemSchema = z.object({
  description: z.string().optional().default(''),
  descriptionAr: z.string().min(1, 'وصف البند مطلوب'),
  qty: z.number().min(1, 'Quantity must be at least 1'),
  unitPrice: z.number().min(0, 'Unit price must be positive'),
  total: z.number().optional().default(0),
  type: z.enum(['SERVICE', 'PROCEDURE', 'MEDICATION', 'TEST', 'OTHER']).default('SERVICE'),
})

export const invoiceSchema = z.object({
  patientId: z.string().min(1, 'Patient is required'),
  appointmentId: z.string().optional(),
  doctorId: z.string().optional(),
  lineItems: z
    .array(lineItemSchema)
    .min(1, 'At least one line item is required'),
  discountType: z.enum(['PERCENTAGE', 'FIXED']).optional().nullable(),
  discountValue: z.number().min(0).default(0),
  taxRate: z.number().min(0).max(100).default(15),
  insuranceCoverage: z.number().min(0).max(100).default(0),
  notes: z.string().optional(),
  notesAr: z.string().optional(),
  dueDate: z.string().optional(),
  currency: z.string().default('SAR'),
})

export const paymentSchema = z.object({
  invoiceId: z.string().min(1, 'Invoice is required'),
  amount: z.number().min(0.01, 'Amount must be greater than 0'),
  currency: z.string().default('SAR'),
  method: z.enum(['CASH', 'CARD', 'INSURANCE', 'TRANSFER']),
  reference: z.string().optional(),
  notes: z.string().optional(),
})

export type InvoiceInput = z.infer<typeof invoiceSchema>
export type PaymentInput = z.infer<typeof paymentSchema>
export type LineItemInput = z.infer<typeof lineItemSchema>
