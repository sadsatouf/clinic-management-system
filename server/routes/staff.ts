import { Router, Response } from 'express'
import bcrypt from 'bcryptjs'
import { dbAll, dbGet, dbRun, dbTransaction, cuid, now, fromJson } from '../db'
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

const defaultWorkingHours = {
  sun: { isOpen: false, start: '09:00', end: '17:00', breaks: [] },
  mon: { isOpen: true, start: '09:00', end: '17:00', breaks: [] },
  tue: { isOpen: true, start: '09:00', end: '17:00', breaks: [] },
  wed: { isOpen: true, start: '09:00', end: '17:00', breaks: [] },
  thu: { isOpen: true, start: '09:00', end: '17:00', breaks: [] },
  fri: { isOpen: false, start: '09:00', end: '17:00', breaks: [] },
  sat: { isOpen: true, start: '09:00', end: '17:00', breaks: [] },
}

// ═══════════════════════════════════════
// GET /api/staff — List
// ═══════════════════════════════════════

router.get('/', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const page = Number(req.query.page) || 1
    const pageSize = Number(req.query.pageSize) || 20
    const role = req.query.role as string | undefined
    const isActive = req.query.isActive as string | undefined

    let where = 'WHERE s.clinicId = ?'
    const params: any[] = [clinicId]

    if (role) { where += ' AND u.role = ?'; params.push(role) }
    if (isActive !== undefined) { where += ' AND u.isActive = ?'; params.push(isActive === 'true' ? 1 : 0) }

    const total = (dbGet<any>(
      `SELECT COUNT(*) as c FROM Staff s JOIN User u ON s.userId = u.id ${where}`, params
    ))?.c || 0

    const rows = dbAll<any>(
      `SELECT s.*, u.id as u_id, u.name as u_name, u.nameAr as u_nameAr, u.email as u_email,
        u.role as u_role, u.avatar as u_avatar, u.isActive as u_isActive
       FROM Staff s
       JOIN User u ON s.userId = u.id
       ${where}
       ORDER BY u.name ASC LIMIT ? OFFSET ?`,
      [...params, pageSize, (page - 1) * pageSize]
    )

    // Get appointment counts for this month
    const startOfMonth = new Date()
    startOfMonth.setDate(1); startOfMonth.setHours(0, 0, 0, 0)
    const staffIds = rows.map((s: any) => s.id)

    let countMap = new Map<string, number>()
    if (staffIds.length > 0) {
      const placeholders = staffIds.map(() => '?').join(',')
      const aptCounts = dbAll<any>(
        `SELECT doctorId, COUNT(*) as c FROM Appointment
         WHERE doctorId IN (${placeholders}) AND clinicId=? AND scheduledAt >= ? AND deletedAt IS NULL
         GROUP BY doctorId`,
        [...staffIds, clinicId, startOfMonth.toISOString()]
      )
      aptCounts.forEach(c => countMap.set(c.doctorId, c.c))
    }

    const items = rows.map((s: any) => ({
      id: s.id, userId: s.userId, clinicId: s.clinicId,
      specialization: s.specialization, specializationAr: s.specializationAr,
      workingHours: fromJson(s.workingHours, null),
      bio: s.bio, bioAr: s.bioAr,
      yearsOfExperience: s.yearsOfExperience, consultationFee: s.consultationFee,
      currency: s.currency, rating: s.rating, totalRatings: s.totalRatings,
      isOnLeave: s.isOnLeave === 1, leaveUntil: s.leaveUntil,
      createdAt: s.createdAt, updatedAt: s.updatedAt,
      user: { id: s.u_id, name: s.u_name, nameAr: s.u_nameAr, email: s.u_email, role: s.u_role, avatar: s.u_avatar, isActive: s.u_isActive === 1 },
      appointmentCountThisMonth: countMap.get(s.id) || 0,
    }))

    return res.json({
      success: true,
      data: { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) },
    })
  } catch (err: any) {
    console.error('[Staff] list error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل الموظفين' })
  }
})

// ═══════════════════════════════════════
// GET /api/staff/doctors — Dropdown
// ═══════════════════════════════════════

router.get('/doctors', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!

    const rows = dbAll<any>(
      `SELECT s.id, s.specialization, s.specializationAr, u.name, u.nameAr, u.avatar
       FROM Staff s
       JOIN User u ON s.userId = u.id
       WHERE s.clinicId=? AND u.role='DOCTOR' AND u.isActive=1 AND s.isOnLeave=0
       ORDER BY u.name ASC`,
      [clinicId]
    )

    return res.json({ success: true, data: rows })
  } catch (err: any) {
    console.error('[Staff] doctors error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل الأطباء' })
  }
})

// ═══════════════════════════════════════
// GET /api/staff/:id
// ═══════════════════════════════════════

router.get('/:id', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const { id } = req.params

    const staff = dbGet<any>(
      `SELECT s.*, u.id as u_id, u.name as u_name, u.nameAr as u_nameAr, u.email as u_email,
        u.role as u_role, u.avatar as u_avatar, u.isActive as u_isActive
       FROM Staff s JOIN User u ON s.userId = u.id
       WHERE s.id=? AND s.clinicId=?`,
      [id, clinicId]
    )

    if (!staff) return res.status(404).json({ success: false, error: 'الموظف غير موجود' })

    const aptCount = (dbGet<any>('SELECT COUNT(*) as c FROM Appointment WHERE doctorId=? AND deletedAt IS NULL', [id]))?.c || 0
    const recCount = (dbGet<any>('SELECT COUNT(*) as c FROM MedicalRecord WHERE doctorId=? AND deletedAt IS NULL', [id]))?.c || 0

    return res.json({
      success: true,
      data: {
        ...staff,
        workingHours: fromJson(staff.workingHours, null),
        isOnLeave: staff.isOnLeave === 1,
        user: { id: staff.u_id, name: staff.u_name, nameAr: staff.u_nameAr, email: staff.u_email, role: staff.u_role, avatar: staff.u_avatar, isActive: staff.u_isActive === 1 },
        _count: { appointments: aptCount, medicalRecords: recCount },
      },
    })
  } catch (err: any) {
    console.error('[Staff] get error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل بيانات الموظف' })
  }
})

// ═══════════════════════════════════════
// GET /api/staff/:id/profile
// ═══════════════════════════════════════

router.get('/:id/profile', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const { id } = req.params

    const staff = dbGet<any>(
      `SELECT s.*, u.id as u_id, u.name as u_name, u.nameAr as u_nameAr, u.email as u_email, u.phone as u_phone,
        u.role as u_role, u.avatar as u_avatar, u.isActive as u_isActive, u.lastLoginAt as u_lastLoginAt, u.createdAt as u_createdAt
       FROM Staff s JOIN User u ON s.userId = u.id
       WHERE s.id=? AND s.clinicId=?`,
      [id, clinicId]
    )
    if (!staff) return res.status(404).json({ success: false, error: 'الموظف غير موجود' })

    const appointments = dbAll<any>(
      `SELECT a.*, p.id as p_id, p.name as p_name, p.nameAr as p_nameAr, p.phone as p_phone, p.avatar as p_avatar
       FROM Appointment a LEFT JOIN Patient p ON a.patientId = p.id
       WHERE a.doctorId=? AND a.clinicId=? AND a.deletedAt IS NULL
       ORDER BY a.scheduledAt DESC LIMIT 10`,
      [id, clinicId]
    ).map(a => ({
      ...a,
      patient: { id: a.p_id, name: a.p_name, nameAr: a.p_nameAr, phone: a.p_phone, avatar: a.p_avatar },
    }))

    const medicalRecords = dbAll<any>(
      'SELECT id, createdAt, diagnoses, patientId FROM MedicalRecord WHERE doctorId=? AND clinicId=? AND deletedAt IS NULL ORDER BY createdAt DESC LIMIT 5',
      [id, clinicId]
    ).map(r => ({ ...r, diagnoses: fromJson(r.diagnoses, []) }))

    const startOfMonth = new Date(); startOfMonth.setDate(1); startOfMonth.setHours(0, 0, 0, 0)
    const aptThisMonth = (dbGet<any>('SELECT COUNT(*) as c FROM Appointment WHERE doctorId=? AND clinicId=? AND scheduledAt >= ? AND deletedAt IS NULL', [id, clinicId, startOfMonth.toISOString()]))?.c || 0
    const aptTotal = (dbGet<any>('SELECT COUNT(*) as c FROM Appointment WHERE doctorId=? AND clinicId=? AND deletedAt IS NULL', [id, clinicId]))?.c || 0
    const completedTotal = (dbGet<any>("SELECT COUNT(*) as c FROM Appointment WHERE doctorId=? AND clinicId=? AND status='COMPLETED' AND deletedAt IS NULL", [id, clinicId]))?.c || 0
    const noShowCount = (dbGet<any>("SELECT COUNT(*) as c FROM Appointment WHERE doctorId=? AND clinicId=? AND status='NO_SHOW' AND deletedAt IS NULL", [id, clinicId]))?.c || 0
    const recTotal = (dbGet<any>('SELECT COUNT(*) as c FROM MedicalRecord WHERE doctorId=? AND clinicId=? AND deletedAt IS NULL', [id, clinicId]))?.c || 0

    return res.json({
      success: true,
      data: {
        id: staff.id, userId: staff.userId, clinicId: staff.clinicId,
        specialization: staff.specialization, specializationAr: staff.specializationAr,
        workingHours: fromJson(staff.workingHours, null),
        bio: staff.bio, bioAr: staff.bioAr,
        yearsOfExperience: staff.yearsOfExperience, consultationFee: staff.consultationFee,
        isOnLeave: staff.isOnLeave === 1, leaveUntil: staff.leaveUntil,
        user: { id: staff.u_id, name: staff.u_name, nameAr: staff.u_nameAr, email: staff.u_email, phone: staff.u_phone, role: staff.u_role, avatar: staff.u_avatar, isActive: staff.u_isActive === 1, lastLoginAt: staff.u_lastLoginAt, createdAt: staff.u_createdAt },
        appointments,
        medicalRecords,
        stats: { appointmentsThisMonth: aptThisMonth, appointmentsTotal: aptTotal, completedTotal, noShowCount, medicalRecordsTotal: recTotal },
      },
    })
  } catch (err: any) {
    console.error('[Staff] profile error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل ملف الموظف' })
  }
})

// ═══════════════════════════════════════
// GET /api/staff/:id/appointments
// ═══════════════════════════════════════

router.get('/:id/appointments', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const { id } = req.params
    const weekStart = req.query.weekStart as string
    const weekEnd = req.query.weekEnd as string

    const rows = dbAll<any>(
      `SELECT a.*, p.id as p_id, p.name as p_name, p.nameAr as p_nameAr, p.phone as p_phone, p.avatar as p_avatar
       FROM Appointment a LEFT JOIN Patient p ON a.patientId = p.id
       WHERE a.doctorId=? AND a.clinicId=? AND a.deletedAt IS NULL AND a.scheduledAt >= ? AND a.scheduledAt <= ?
       ORDER BY a.scheduledAt ASC`,
      [id, clinicId, new Date(weekStart).toISOString(), new Date(weekEnd).toISOString()]
    )

    const data = rows.map(a => ({
      ...a,
      patient: { id: a.p_id, name: a.p_name, nameAr: a.p_nameAr, phone: a.p_phone, avatar: a.p_avatar },
    }))

    return res.json({ success: true, data })
  } catch (err: any) {
    console.error('[Staff] appointments error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل المواعيد' })
  }
})

// ═══════════════════════════════════════
// GET /api/staff/:id/performance
// ═══════════════════════════════════════

router.get('/:id/performance', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const { id } = req.params

    const staff = dbGet<any>('SELECT id, userId FROM Staff WHERE id=? AND clinicId=?', [id, clinicId])
    if (!staff) return res.status(404).json({ success: false, error: 'الموظف غير موجود' })

    const sixMonthsAgo = new Date()
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)
    sixMonthsAgo.setDate(1); sixMonthsAgo.setHours(0, 0, 0, 0)

    const appointments = dbAll<any>(
      'SELECT scheduledAt, status, type FROM Appointment WHERE doctorId=? AND clinicId=? AND scheduledAt >= ? AND deletedAt IS NULL',
      [id, clinicId, sixMonthsAgo.toISOString()]
    )

    const auditLogs = dbAll<any>(
      'SELECT id, action, entity, entityId, createdAt FROM AuditLog WHERE userId=? AND clinicId=? ORDER BY createdAt DESC LIMIT 10',
      [staff.userId, clinicId]
    )

    const monthNames = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
    const monthMap = new Map<string, { month: string; completed: number; cancelled: number; noShow: number; pending: number; total: number }>()

    for (const apt of appointments) {
      const date = new Date(apt.scheduledAt)
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      const monthLabel = `${monthNames[date.getMonth()]} ${date.getFullYear()}`
      if (!monthMap.has(key)) monthMap.set(key, { month: monthLabel, completed: 0, cancelled: 0, noShow: 0, pending: 0, total: 0 })
      const entry = monthMap.get(key)!
      entry.total++
      if (apt.status === 'COMPLETED') entry.completed++
      else if (apt.status === 'CANCELLED') entry.cancelled++
      else if (apt.status === 'NO_SHOW') entry.noShow++
      else entry.pending++
    }

    const monthlyData = Array.from(monthMap.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([, val]) => val)

    const typeMap = new Map<string, number>()
    for (const apt of appointments) typeMap.set(apt.type, (typeMap.get(apt.type) || 0) + 1)
    const typeBreakdown = Array.from(typeMap.entries()).map(([type, count]) => ({ type, count }))

    return res.json({ success: true, data: { monthlyData, typeBreakdown, recentActivity: auditLogs } })
  } catch (err: any) {
    console.error('[Staff] performance error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل الأداء' })
  }
})

// ═══════════════════════════════════════
// POST /api/staff — Create
// ═══════════════════════════════════════

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const userId = req.user!.id
    const input = req.body

    const emailExists = dbGet('SELECT id FROM User WHERE email=?', [input.email])
    if (emailExists) {
      return res.status(400).json({ success: false, error: 'هذا البريد مسجل مسبقاً', fieldErrors: { email: 'البريد مسجل مسبقاً' } })
    }

    const hashedPassword = await bcrypt.hash(input.password, 12)
    const newUserId = cuid()
    const staffId = cuid()
    const timestamp = now()

    dbTransaction(() => {
      dbRun(
        `INSERT INTO User (id, email, password, name, nameAr, phone, role, clinicId, isActive, createdAt, updatedAt)
         VALUES (?,?,?,?,?,?,?,?,1,?,?)`,
        [newUserId, input.email, hashedPassword, input.name, input.nameAr, input.phone || null, input.role, clinicId, timestamp, timestamp]
      )

      dbRun(
        `INSERT INTO Staff (id, userId, clinicId, specialization, specializationAr, yearsOfExperience, consultationFee, bio, bioAr, workingHours, createdAt, updatedAt)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
        [staffId, newUserId, clinicId, input.specialization || null, input.specializationAr || null,
         input.yearsOfExperience || null, input.consultationFee || null, input.bio || null, input.bioAr || null,
         JSON.stringify(defaultWorkingHours), timestamp, timestamp]
      )
    })

    createAuditLog({ userId, clinicId, action: 'CREATED_STAFF', entity: 'Staff', entityId: staffId,
      newData: { name: input.name, email: input.email, role: input.role } })

    return res.json({ success: true, data: { id: staffId, userId: newUserId }, message: 'تمت إضافة الموظف بنجاح' })
  } catch (err: any) {
    console.error('[Staff] create error:', err)
    return res.status(500).json({ success: false, error: 'فشل إضافة الموظف' })
  }
})

// ═══════════════════════════════════════
// PATCH /api/staff/:id/hours
// ═══════════════════════════════════════

router.patch('/:id/hours', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const userId = req.user!.id
    const { id } = req.params
    const { workingHours } = req.body

    const staff = dbGet('SELECT id FROM Staff WHERE id=? AND clinicId=?', [id, clinicId])
    if (!staff) return res.status(404).json({ success: false, error: 'الموظف غير موجود' })

    dbRun('UPDATE Staff SET workingHours=?, updatedAt=? WHERE id=?', [JSON.stringify(workingHours), now(), id])

    createAuditLog({ userId, clinicId, action: 'UPDATED_WORKING_HOURS', entity: 'Staff', entityId: id })

    return res.json({ success: true, data: { id }, message: 'تم تحديث ساعات العمل بنجاح' })
  } catch (err: any) {
    console.error('[Staff] hours error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحديث ساعات العمل' })
  }
})

// ═══════════════════════════════════════
// PATCH /api/staff/:id/leave
// ═══════════════════════════════════════

router.patch('/:id/leave', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const userId = req.user!.id
    const { id } = req.params
    const { isOnLeave, leaveUntil } = req.body

    const staff = dbGet('SELECT id FROM Staff WHERE id=? AND clinicId=?', [id, clinicId])
    if (!staff) return res.status(404).json({ success: false, error: 'الموظف غير موجود' })

    dbRun('UPDATE Staff SET isOnLeave=?, leaveUntil=?, updatedAt=? WHERE id=?',
      [isOnLeave ? 1 : 0, leaveUntil ? new Date(leaveUntil).toISOString() : null, now(), id])

    createAuditLog({ userId, clinicId, action: isOnLeave ? 'STAFF_ON_LEAVE' : 'STAFF_RETURNED', entity: 'Staff', entityId: id })

    return res.json({ success: true, data: { id }, message: isOnLeave ? 'تم تسجيل الإجازة' : 'تم إنهاء الإجازة' })
  } catch (err: any) {
    console.error('[Staff] leave error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحديث الإجازة' })
  }
})

export default router
