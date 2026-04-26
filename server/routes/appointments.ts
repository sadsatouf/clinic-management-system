import { Router, Response } from 'express'
import { dbAll, dbGet, dbRun, cuid, now, fromJson } from '../db'
import { AuthRequest, authMiddleware } from '../middleware/auth'
import { clinicMiddleware } from '../middleware/clinic'

const router = Router()
router.use(authMiddleware)
router.use(clinicMiddleware)

// Audit log helper
function createAuditLog(params: {
  userId: string; clinicId: string; action: string; entity: string; entityId: string;
  oldData?: Record<string, unknown>; newData?: Record<string, unknown>;
}) {
  try {
    dbRun(
      `INSERT INTO AuditLog (id, userId, clinicId, action, entity, entityId, oldData, newData, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [cuid(), params.userId, params.clinicId, params.action, params.entity, params.entityId,
       params.oldData ? JSON.stringify(params.oldData) : null,
       params.newData ? JSON.stringify(params.newData) : null, now()]
    )
  } catch (err) { console.error('Audit log failed:', err) }
}

function generateAppointmentRef(count: number): string {
  return `APT-${String(count + 1).padStart(6, '0')}`
}

// ═══════════════════════════════════════
// GET /api/appointments — Search / List
// ═══════════════════════════════════════

router.get('/', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const page = Number(req.query.page) || 1
    const pageSize = Number(req.query.pageSize) || 20
    const query = req.query.query as string | undefined
    const status = req.query.status as string | undefined
    const doctorId = req.query.doctorId as string | undefined
    const dateFrom = req.query.dateFrom as string | undefined
    const dateTo = req.query.dateTo as string | undefined
    const type = req.query.type as string | undefined

    let where = 'WHERE a.clinicId = ? AND a.deletedAt IS NULL'
    const params: any[] = [clinicId]

    if (status) { where += ' AND a.status = ?'; params.push(status) }
    if (type) { where += ' AND a.type = ?'; params.push(type) }
    if (doctorId) { where += ' AND a.doctorId = ?'; params.push(doctorId) }
    if (dateFrom) { where += ' AND a.scheduledAt >= ?'; params.push(new Date(dateFrom).toISOString()) }
    if (dateTo) { where += ' AND a.scheduledAt <= ?'; params.push(new Date(dateTo).toISOString()) }
    if (query) {
      where += ' AND (a.referenceNumber LIKE ? OR p.name LIKE ? OR p.nameAr LIKE ? OR p.phone LIKE ?)'
      const like = `%${query}%`
      params.push(like, like, like, like)
    }

    const total = (dbGet<any>(
      `SELECT COUNT(*) as c FROM Appointment a LEFT JOIN Patient p ON a.patientId = p.id ${where}`, params
    ))?.c || 0

    const rows = dbAll<any>(
      `SELECT a.*,
        p.id as p_id, p.name as p_name, p.nameAr as p_nameAr, p.phone as p_phone, p.avatar as p_avatar,
        u.name as d_name, u.nameAr as d_nameAr, u.avatar as d_avatar
       FROM Appointment a
       LEFT JOIN Patient p ON a.patientId = p.id
       LEFT JOIN Staff s ON a.doctorId = s.id
       LEFT JOIN User u ON s.userId = u.id
       ${where}
       ORDER BY a.scheduledAt DESC
       LIMIT ? OFFSET ?`,
      [...params, pageSize, (page - 1) * pageSize]
    )

    const items = rows.map(r => ({
      ...r,
      patient: { id: r.p_id, name: r.p_name, nameAr: r.p_nameAr, phone: r.p_phone, avatar: r.p_avatar },
      doctor: { user: { name: r.d_name, nameAr: r.d_nameAr, avatar: r.d_avatar } },
      p_id: undefined, p_name: undefined, p_nameAr: undefined, p_phone: undefined, p_avatar: undefined,
      d_name: undefined, d_nameAr: undefined, d_avatar: undefined,
    }))

    return res.json({
      success: true,
      data: { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) },
    })
  } catch (err: any) {
    console.error('[Appointments] search error:', err)
    return res.status(500).json({ success: false, error: 'فشل البحث عن المواعيد' })
  }
})

// ═══════════════════════════════════════
// GET /api/appointments/by-date
// ═══════════════════════════════════════

router.get('/by-date', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const date = req.query.date as string
    if (!date) return res.status(400).json({ success: false, error: 'date required' })

    const dayStart = new Date(date); dayStart.setHours(0, 0, 0, 0)
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000)

    const rows = dbAll<any>(
      `SELECT a.*,
        p.id as p_id, p.name as p_name, p.nameAr as p_nameAr, p.phone as p_phone, p.avatar as p_avatar,
        u.name as d_name, u.nameAr as d_nameAr, u.avatar as d_avatar
       FROM Appointment a
       LEFT JOIN Patient p ON a.patientId = p.id
       LEFT JOIN Staff s ON a.doctorId = s.id
       LEFT JOIN User u ON s.userId = u.id
       WHERE a.clinicId=? AND a.deletedAt IS NULL AND a.scheduledAt >= ? AND a.scheduledAt < ?
       ORDER BY a.scheduledAt ASC`,
      [clinicId, dayStart.toISOString(), dayEnd.toISOString()]
    )

    const data = rows.map(r => ({
      ...r,
      patient: { id: r.p_id, name: r.p_name, nameAr: r.p_nameAr, phone: r.p_phone, avatar: r.p_avatar },
      doctor: { user: { name: r.d_name, nameAr: r.d_nameAr, avatar: r.d_avatar } },
      p_id: undefined, p_name: undefined, p_nameAr: undefined, p_phone: undefined, p_avatar: undefined,
      d_name: undefined, d_nameAr: undefined, d_avatar: undefined,
    }))

    return res.json({ success: true, data })
  } catch (err: any) {
    console.error('[Appointments] by-date error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل المواعيد' })
  }
})

// ═══════════════════════════════════════
// GET /api/appointments/availability
// ═══════════════════════════════════════

router.get('/availability', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const doctorId = req.query.doctorId as string
    const date = req.query.date as string

    if (!doctorId || !date) {
      return res.status(400).json({ success: false, error: 'doctorId and date are required' })
    }

    const doctor = dbGet<any>('SELECT * FROM Staff WHERE id=? AND clinicId=?', [doctorId, clinicId])
    if (!doctor) {
      return res.status(404).json({ success: false, error: 'الطبيب غير موجود' })
    }

    const workingHours = doctor.workingHours ? JSON.parse(doctor.workingHours) : null
    const dayOfWeek = new Date(date).getDay()
    const dayNames = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
    const dayKey = dayNames[dayOfWeek]
    const daySchedule = workingHours?.[dayKey]

    if (!daySchedule || !daySchedule.isOpen) {
      return res.json({ success: true, data: { workingHours: null, bookedSlots: [], availableSlots: [] } })
    }

    const dayStart = new Date(date); dayStart.setHours(0, 0, 0, 0)
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000)

    const booked = dbAll<any>(
      `SELECT scheduledAt, duration FROM Appointment
       WHERE clinicId=? AND doctorId=? AND scheduledAt >= ? AND scheduledAt < ? AND status != 'CANCELLED' AND deletedAt IS NULL`,
      [clinicId, doctorId, dayStart.toISOString(), dayEnd.toISOString()]
    )

    const bookedSlots = booked.map(b => ({
      start: new Date(b.scheduledAt),
      end: new Date(new Date(b.scheduledAt).getTime() + b.duration * 60 * 1000),
    }))

    const [startH, startM] = daySchedule.start.split(':').map(Number)
    const [endH, endM] = daySchedule.end.split(':').map(Number)
    const slotDuration = 30

    const availableSlots: string[] = []
    let currentMinutes = startH * 60 + startM
    const endMinutes = endH * 60 + endM
    const n = new Date()
    const isToday = dayStart.toDateString() === n.toDateString()

    while (currentMinutes + slotDuration <= endMinutes) {
      const slotHour = Math.floor(currentMinutes / 60)
      const slotMin = currentMinutes % 60
      const slotTime = `${String(slotHour).padStart(2, '0')}:${String(slotMin).padStart(2, '0')}`

      if (isToday) {
        const slotDate = new Date(date); slotDate.setHours(slotHour, slotMin, 0, 0)
        if (slotDate <= n) { currentMinutes += slotDuration; continue }
      }

      const slotStart = new Date(date); slotStart.setHours(slotHour, slotMin, 0, 0)
      const slotEnd = new Date(slotStart.getTime() + slotDuration * 60 * 1000)

      const conflict = bookedSlots.some(b => slotStart < b.end && slotEnd > b.start)
      const breaks = daySchedule.breaks || []
      const inBreak = breaks.some((brk: { start: string; end: string }) => {
        const [bs, bsm] = brk.start.split(':').map(Number)
        const [be, bem] = brk.end.split(':').map(Number)
        return currentMinutes >= bs * 60 + bsm && currentMinutes < be * 60 + bem
      })

      if (!conflict && !inBreak) availableSlots.push(slotTime)
      currentMinutes += slotDuration
    }

    return res.json({ success: true, data: { workingHours: { start: daySchedule.start, end: daySchedule.end }, bookedSlots, availableSlots } })
  } catch (err: any) {
    console.error('[Appointments] availability error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل التوافر' })
  }
})

// ═══════════════════════════════════════
// GET /api/appointments/:id
// ═══════════════════════════════════════

router.get('/:id', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const { id } = req.params

    const apt = dbGet<any>(
      `SELECT a.*,
        p.id as p_id, p.name as p_name, p.nameAr as p_nameAr, p.phone as p_phone, p.avatar as p_avatar, p.dob as p_dob, p.gender as p_gender, p.bloodType as p_bloodType,
        p.email as p_email, p.allergiesJson as p_allergiesJson,
        u.name as d_name, u.nameAr as d_nameAr, u.avatar as d_avatar,
        s.id as s_id, s.specialization as s_spec, s.specializationAr as s_specAr,
        s.consultationFee as s_fee, s.yearsOfExperience as s_exp
       FROM Appointment a
       LEFT JOIN Patient p ON a.patientId = p.id
       LEFT JOIN Staff s ON a.doctorId = s.id
       LEFT JOIN User u ON s.userId = u.id
       WHERE a.id=? AND a.clinicId=? AND a.deletedAt IS NULL`,
      [id, clinicId]
    )

    if (!apt) {
      return res.status(404).json({ success: false, error: 'الموعد غير موجود' })
    }

    // Patient insurance
    const insuranceInfos = dbAll('SELECT * FROM InsuranceInfo WHERE patientId=? AND isActive=1', [apt.p_id])

    // Full medical record with vitals/diagnoses/prescription
    const mrRow = dbGet<any>(
      `SELECT mr.*, rx.id as rxId, rx.referenceNumber as rxRef, rx.medications as rxMeds
       FROM MedicalRecord mr
       LEFT JOIN Prescription rx ON rx.medicalRecordId = mr.id
       WHERE mr.appointmentId=? AND mr.deletedAt IS NULL`,
      [id]
    )
    const medicalRecord = mrRow ? {
      id: mrRow.id,
      createdAt: mrRow.createdAt,
      chiefComplaint: mrRow.chiefComplaint,
      chiefComplaintAr: mrRow.chiefComplaintAr,
      vitals: fromJson(mrRow.vitals, null),
      diagnoses: fromJson(mrRow.diagnoses, []),
      procedures: fromJson(mrRow.proceduresJson, []),
      referrals: fromJson(mrRow.referralsJson, []),
      prescription: mrRow.rxId ? {
        id: mrRow.rxId,
        referenceNumber: mrRow.rxRef,
        medications: fromJson(mrRow.rxMeds, []),
      } : null,
    } : null

    // Invoices with payments
    const invoiceRows = dbAll<any>('SELECT * FROM Invoice WHERE appointmentId=? AND clinicId=?', [id, clinicId])
    const invoices = invoiceRows.map(inv => {
      const payments = dbAll<any>('SELECT id, amount, method, reference, paidAt FROM Payment WHERE invoiceId=? ORDER BY paidAt DESC', [inv.id])
      return {
        ...inv,
        lineItems: fromJson(inv.lineItems, []),
        payments,
      }
    })

    return res.json({
      success: true,
      data: {
        ...apt,
        patient: {
          id: apt.p_id, name: apt.p_name, nameAr: apt.p_nameAr,
          phone: apt.p_phone, avatar: apt.p_avatar, dob: apt.p_dob,
          gender: apt.p_gender, bloodType: apt.p_bloodType,
          email: apt.p_email,
          allergies: fromJson(apt.p_allergiesJson, []),
          insuranceInfos,
        },
        doctor: {
          id: apt.s_id,
          specialization: apt.s_spec,
          specializationAr: apt.s_specAr,
          consultationFee: apt.s_fee,
          yearsOfExperience: apt.s_exp,
          user: { name: apt.d_name, nameAr: apt.d_nameAr, avatar: apt.d_avatar },
        },
        medicalRecord,
        invoices,
      },
    })
  } catch (err: any) {
    console.error('[Appointments] get error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل الموعد' })
  }
})

// ═══════════════════════════════════════
// POST /api/appointments — Create
// ═══════════════════════════════════════

router.post('/', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const userId = req.user!.id
    const input = req.body

    if (!input.patientId || !input.doctorId || !input.scheduledAt) {
      return res.status(400).json({ success: false, error: 'بيانات ناقصة' })
    }

    const scheduledAt = new Date(input.scheduledAt)
    const duration = input.duration || 30
    const endTime = new Date(scheduledAt.getTime() + duration * 60 * 1000)
    const startCheck = new Date(scheduledAt.getTime() - duration * 60 * 1000)

    const conflict = dbGet(
      `SELECT id FROM Appointment
       WHERE clinicId=? AND doctorId=? AND deletedAt IS NULL AND status != 'CANCELLED'
       AND scheduledAt < ? AND scheduledAt >= ?`,
      [clinicId, input.doctorId, endTime.toISOString(), startCheck.toISOString()]
    )

    if (conflict) {
      return res.status(409).json({ success: false, error: 'يوجد تعارض مع موعد آخر في نفس الوقت' })
    }

    const count = (dbGet<any>('SELECT COUNT(*) as c FROM Appointment WHERE clinicId=?', [clinicId]))?.c || 0
    const referenceNumber = generateAppointmentRef(count)
    const id = cuid()
    const timestamp = now()

    dbRun(
      `INSERT INTO Appointment (id, clinicId, patientId, doctorId, scheduledAt, duration, type, status,
        chiefComplaint, chiefComplaintAr, notes, referenceNumber, createdById, createdAt, updatedAt)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [id, clinicId, input.patientId, input.doctorId, scheduledAt.toISOString(), duration,
       input.type || 'CONSULTATION', 'PENDING',
       input.chiefComplaint || null, input.chiefComplaintAr || null, input.notes || null,
       referenceNumber, userId, timestamp, timestamp]
    )

    createAuditLog({ userId, clinicId, action: 'CREATED_APPOINTMENT', entity: 'Appointment', entityId: id,
      newData: { patientId: input.patientId, doctorId: input.doctorId, scheduledAt: input.scheduledAt } })

    return res.json({ success: true, data: { id, referenceNumber }, message: 'تم حجز الموعد بنجاح' })
  } catch (err: any) {
    console.error('[Appointments] create error:', err)
    return res.status(500).json({ success: false, error: 'فشل إنشاء الموعد' })
  }
})

// ═══════════════════════════════════════
// PATCH /api/appointments/:id/status
// ═══════════════════════════════════════

router.patch('/:id/status', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const userId = req.user!.id
    const { id } = req.params
    const { status, cancellationReason } = req.body

    const apt = dbGet<any>('SELECT id, status FROM Appointment WHERE id=? AND clinicId=? AND deletedAt IS NULL', [id, clinicId])
    if (!apt) return res.status(404).json({ success: false, error: 'الموعد غير موجود' })

    const fields: string[] = ['status = ?', 'updatedAt = ?']
    const vals: any[] = [status, now()]

    if (status === 'CONFIRMED') { fields.push('confirmedAt = ?'); vals.push(now()) }
    if (status === 'IN_PROGRESS') { fields.push('startedAt = ?'); vals.push(now()) }
    if (status === 'COMPLETED') { fields.push('completedAt = ?'); vals.push(now()) }
    if (status === 'CANCELLED') { fields.push('cancelledAt = ?'); vals.push(now()); fields.push('cancellationReason = ?'); vals.push(cancellationReason || null) }

    vals.push(id)
    dbRun(`UPDATE Appointment SET ${fields.join(', ')} WHERE id=?`, vals)

    createAuditLog({ userId, clinicId, action: 'UPDATED_APPOINTMENT_STATUS', entity: 'Appointment', entityId: id,
      oldData: { status: apt.status }, newData: { status } })

    return res.json({ success: true, data: { id }, message: 'تم تحديث حالة الموعد' })
  } catch (err: any) {
    console.error('[Appointments] status error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحديث حالة الموعد' })
  }
})

// ═══════════════════════════════════════
// PATCH /api/appointments/:id/reschedule
// ═══════════════════════════════════════

router.patch('/:id/reschedule', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const userId = req.user!.id
    const { id } = req.params
    const { scheduledAt, duration } = req.body

    const apt = dbGet<any>('SELECT * FROM Appointment WHERE id=? AND clinicId=? AND deletedAt IS NULL', [id, clinicId])
    if (!apt) return res.status(404).json({ success: false, error: 'الموعد غير موجود' })
    if (['COMPLETED', 'CANCELLED'].includes(apt.status)) {
      return res.status(400).json({ success: false, error: 'لا يمكن إعادة جدولة هذا الموعد' })
    }

    dbRun('UPDATE Appointment SET scheduledAt=?, duration=?, status=?, updatedAt=? WHERE id=?',
      [new Date(scheduledAt).toISOString(), duration || apt.duration, 'PENDING', now(), id])

    createAuditLog({ userId, clinicId, action: 'RESCHEDULED_APPOINTMENT', entity: 'Appointment', entityId: id,
      oldData: { scheduledAt: apt.scheduledAt }, newData: { scheduledAt } })

    return res.json({ success: true, data: { id }, message: 'تمت إعادة جدولة الموعد' })
  } catch (err: any) {
    console.error('[Appointments] reschedule error:', err)
    return res.status(500).json({ success: false, error: 'فشل إعادة الجدولة' })
  }
})

// ═══════════════════════════════════════
// PATCH /api/appointments/:id/notes
// ═══════════════════════════════════════

router.patch('/:id/notes', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const { id } = req.params
    const { notes, internalNotes } = req.body

    const apt = dbGet('SELECT id FROM Appointment WHERE id=? AND clinicId=? AND deletedAt IS NULL', [id, clinicId])
    if (!apt) return res.status(404).json({ success: false, error: 'الموعد غير موجود' })

    const fields: string[] = ['updatedAt = ?']
    const vals: any[] = [now()]
    if (notes !== undefined) { fields.push('notes = ?'); vals.push(notes) }
    if (internalNotes !== undefined) { fields.push('internalNotes = ?'); vals.push(internalNotes) }

    vals.push(id)
    dbRun(`UPDATE Appointment SET ${fields.join(', ')} WHERE id=?`, vals)

    return res.json({ success: true, data: { id }, message: 'تم تحديث الملاحظات' })
  } catch (err: any) {
    console.error('[Appointments] notes error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحديث الملاحظات' })
  }
})

// ═══════════════════════════════════════
// DELETE /api/appointments/:id — Soft delete
// ═══════════════════════════════════════

router.delete('/:id', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const userId = req.user!.id
    const { id } = req.params

    const apt = dbGet('SELECT id FROM Appointment WHERE id=? AND clinicId=? AND deletedAt IS NULL', [id, clinicId])
    if (!apt) return res.status(404).json({ success: false, error: 'الموعد غير موجود' })

    dbRun('UPDATE Appointment SET deletedAt=?, updatedAt=? WHERE id=?', [now(), now(), id])

    createAuditLog({ userId, clinicId, action: 'DELETED_APPOINTMENT', entity: 'Appointment', entityId: id })

    return res.json({ success: true, data: { id }, message: 'تم حذف الموعد' })
  } catch (err: any) {
    console.error('[Appointments] delete error:', err)
    return res.status(500).json({ success: false, error: 'فشل حذف الموعد' })
  }
})

export default router
