import { z } from 'zod'

export const vitalsSchema = z.object({
  bp_systolic: z.coerce.number().min(60).max(250).optional().nullable(),
  bp_diastolic: z.coerce.number().min(40).max(150).optional().nullable(),
  heartRate: z.coerce.number().min(30).max(250).optional().nullable(),
  temp: z.coerce.number().min(35).max(42).optional().nullable(),
  weight: z.coerce.number().min(1).max(500).optional().nullable(),
  height: z.coerce.number().min(30).max(250).optional().nullable(),
  bmi: z.coerce.number().optional().nullable(),
  o2sat: z.coerce.number().min(50).max(100).optional().nullable(),
})

export const diagnosisSchema = z.object({
  icd10Code: z.string().min(1, 'ICD-10 code is required'),
  description: z.string().min(1, 'Description is required'),
  descriptionAr: z.string().optional().default(''),
  isPrimary: z.boolean().default(false),
  severity: z.enum(['MILD', 'MODERATE', 'SEVERE']).default('MILD'),
})

export const medicationSchema = z.object({
  name: z.string().min(1, 'Medication name is required'),
  nameAr: z.string().optional().default(''),
  dosage: z.string().min(1, 'Dosage is required'),
  frequency: z.string().min(1, 'Frequency is required'),
  duration: z.string().optional().default(''),
  instructions: z.string().optional().default(''),
  instructionsAr: z.string().optional().default(''),
})

export const medicalRecordSchema = z.object({
  patientId: z.string().min(1, 'Patient is required'),
  appointmentId: z.string().optional().nullable(),
  // doctorId is resolved server-side — optional from client
  doctorId: z.string().optional().nullable(),
  vitals: vitalsSchema.optional(),
  chiefComplaint: z.string().optional(),
  chiefComplaintAr: z.string().min(1, 'الشكوى مطلوبة'),
  historyOfPresentIllness: z.string().optional(),
  reviewOfSystems: z.record(z.string(), z.array(z.string())).optional(),
  diagnoses: z.array(diagnosisSchema).optional().default([]),
  clinicalNotes: z.string().optional(),
  procedures: z.array(z.string()).optional().default([]),
  referrals: z.array(z.string()).optional().default([]),
  followUpDate: z.coerce.date().optional().nullable(),
  followUpNotes: z.string().optional(),
  homeCareInstructions: z.string().optional(),
  homeCareInstructionsAr: z.string().optional(),
  sickLeaveDays: z.coerce.number().int().min(0).optional().nullable(),
  sickLeaveFrom: z.coerce.date().optional().nullable(),
  sickLeaveTo: z.coerce.date().optional().nullable(),
  medications: z.array(medicationSchema).optional().default([]),
})

export type VitalsInput = z.infer<typeof vitalsSchema>
export type DiagnosisInput = z.infer<typeof diagnosisSchema>
export type MedicationInput = z.infer<typeof medicationSchema>
export type MedicalRecordInput = z.infer<typeof medicalRecordSchema>
