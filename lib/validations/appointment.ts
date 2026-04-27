import { z } from 'zod'
import type { AppointmentStatus } from '@/types'

// Valid state machine transitions
const validTransitions: Record<string, string[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['IN_PROGRESS', 'CANCELLED', 'NO_SHOW'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
}

export function isValidTransition(
  current: AppointmentStatus,
  next: AppointmentStatus
): boolean {
  return validTransitions[current]?.includes(next) ?? false
}

export const appointmentSchema = z.object({
  patientId: z.string().min(1, 'Patient is required'),
  doctorId: z.string().min(1, 'Doctor is required'),
  scheduledAt: z
    .string()
    .min(1, 'Date and time are required')
    .refine(
      val => {
        const date = new Date(val)
        return date > new Date()
      },
      { message: 'Appointment must be scheduled in the future' }
    ),
  duration: z
    .number()
    .refine(val => [15, 30, 45, 60, 90, 120].includes(val), {
      message: 'Duration must be 15, 30, 45, 60, 90, or 120 minutes',
    })
    .optional(),
  type: z.enum(['CONSULTATION', 'FOLLOW_UP', 'PROCEDURE', 'EMERGENCY', 'CHECKUP']).optional(),
  chiefComplaint: z.string().optional(),
  chiefComplaintAr: z.string().optional(),
  notes: z.string().optional(),
  internalNotes: z.string().optional(),
  sendSmsConfirmation: z.boolean().default(true),
})

export const appointmentStatusSchema = z.object({
  id: z.string().min(1),
  newStatus: z.enum(['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW']),
  reason: z.string().optional(),
})

export const rescheduleSchema = z.object({
  id: z.string().min(1),
  newDateTime: z
    .string()
    .min(1, 'New date and time are required')
    .refine(
      val => new Date(val) > new Date(),
      { message: 'New time must be in the future' }
    ),
})

export type AppointmentInput = z.infer<typeof appointmentSchema>
export type AppointmentStatusInput = z.infer<typeof appointmentStatusSchema>
export type RescheduleInput = z.infer<typeof rescheduleSchema>
