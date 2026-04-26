import { Router, Response } from 'express'
import { dbAll, dbGet, dbRun, cuid, now, toJson, fromJson } from '../db'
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

function deserializePatient(row: any) {
  if (!row) return null
  return {
    ...row,
    allergies: fromJson(row.allergiesJson, []),
    chronicConditions: fromJson(row.chronicConditionsJson, []),
    isActive: row.isActive === 1,
    allergiesJson: undefined,
    chronicConditionsJson: undefined,
  }
}

// ═══════════════════════════════════════
// GET /api/patients — Search / List
// ═══════════════════════════════════════

router.get('/', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const page = Number(req.query.page) || 1
    const pageSize = Number(req.query.pageSize) || 20
    const query = req.query.query as string | undefined
    const gender = req.query.gender as string | undefined
    const bloodType = req.query.bloodType as string | undefined
    const isActive = req.query.isActive as string | undefined
    const sortBy = (req.query.sortBy as string) || 'createdAt'
    const sortOrder = (req.query.sortOrder as string)?.toUpperCase() === 'ASC' ? 'ASC' : 'DESC'

    let where = 'WHERE p.clinicId = ? AND p.deletedAt IS NULL'
    const params: any[] = [clinicId]

    if (query) {
      where += ' AND (p.name LIKE ? OR p.nameAr LIKE ? OR p.phone LIKE ? OR p.nationalId LIKE ? OR p.email LIKE ?)'
      const like = `%${query}%`
      params.push(like, like, like, like, like)
    }
    if (gender) { where += ' AND p.gender = ?'; params.push(gender) }
    if (bloodType) { where += ' AND p.bloodType = ?'; params.push(bloodType) }
    if (isActive !== undefined) { where += ' AND p.isActive = ?'; params.push(isActive === 'true' ? 1 : 0) }

    const total = (dbGet<any>(`SELECT COUNT(*) as c FROM Patient p ${where}`, params))?.c || 0

    let orderCol = 'p.createdAt'
    if (sortBy === 'name') orderCol = 'p.name'
    else if (sortBy === 'lastVisit') orderCol = 'p.updatedAt'

    const rows = dbAll(
      `SELECT p.* FROM Patient p ${where} ORDER BY ${orderCol} ${sortOrder} LIMIT ? OFFSET ?`,
      [...params, pageSize, (page - 1) * pageSize]
    )

    return res.json({
      success: true,
      data: { items: rows.map(deserializePatient), total, page, pageSize, totalPages: Math.ceil(total / pageSize) },
    })
  } catch (err: any) {
    console.error('[Patients] search error:', err)
    return res.status(500).json({ success: false, error: 'فشل البحث عن المرضى' })
  }
})

// ═══════════════════════════════════════
// GET /api/patients/stats
// ═══════════════════════════════════════

router.get('/stats', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const n = new Date()
    const startOfMonth = new Date(n.getFullYear(), n.getMonth(), 1).toISOString()
    const startOfDay = new Date(n.getFullYear(), n.getMonth(), n.getDate()).toISOString()
    const endOfDay = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1).toISOString()

    const total = (dbGet<any>('SELECT COUNT(*) as c FROM Patient WHERE clinicId=? AND deletedAt IS NULL', [clinicId]))?.c || 0
    const newThisMonth = (dbGet<any>('SELECT COUNT(*) as c FROM Patient WHERE clinicId=? AND deletedAt IS NULL AND createdAt >= ?', [clinicId, startOfMonth]))?.c || 0
    const activeToday = (dbGet<any>('SELECT COUNT(DISTINCT patientId) as c FROM Appointment WHERE clinicId=? AND deletedAt IS NULL AND scheduledAt >= ? AND scheduledAt < ?', [clinicId, startOfDay, endOfDay]))?.c || 0
    const withInsurance = (dbGet<any>('SELECT COUNT(DISTINCT patientId) as c FROM InsuranceInfo WHERE clinicId=? AND isActive=1', [clinicId]))?.c || 0

    const patients = dbAll<any>('SELECT gender, bloodType FROM Patient WHERE clinicId=? AND deletedAt IS NULL', [clinicId])
    let male = 0, female = 0
    const btMap: Record<string, number> = {}
    patients.forEach(p => {
      if (p.gender === 'MALE') male++
      else if (p.gender === 'FEMALE') female++
      if (p.bloodType) btMap[p.bloodType] = (btMap[p.bloodType] || 0) + 1
    })

    return res.json({
      success: true,
      data: { total, newThisMonth, activeToday, withInsurance, byGender: { male, female }, byBloodType: btMap },
    })
  } catch (err: any) {
    console.error('[Patients] stats error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل إحصائيات المرضى' })
  }
})

// ═══════════════════════════════════════
// GET /api/patients/search — Patient picker (billing, appointments)
// Must be BEFORE /:id or Express treats "search" as an ID
// ═══════════════════════════════════════

router.get('/search', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const q = String(req.query.q || '').trim()
    const limit = Math.min(parseInt(String(req.query.limit || '10')), 50)

    if (!q || q.length < 1) {
      return res.json({ success: true, data: [] })
    }

    const like = `%${q}%`
    const rows = dbAll<any>(
      `SELECT p.id, p.name, p.nameAr, p.phone, p.email, p.dob, p.gender,
              p.bloodType, p.nationalId
       FROM Patient p
       WHERE p.clinicId=? AND p.deletedAt IS NULL AND p.isActive=1
         AND (p.name LIKE ? OR p.nameAr LIKE ? OR p.phone LIKE ? OR p.nationalId LIKE ? OR p.email LIKE ?)
       ORDER BY p.name ASC
       LIMIT ?`,
      [clinicId, like, like, like, like, like, limit]
    )

    return res.json({ success: true, data: rows })
  } catch (err: any) {
    console.error('[Patients] search error:', err)
    return res.status(500).json({ success: false, error: 'فشل البحث' })
  }
})

// ═══════════════════════════════════════
// GET /api/patients/:id
// ═══════════════════════════════════════

router.get('/:id', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const { id } = req.params

    if (req.query.profile === 'true') {
      return getPatientProfile(req, res)
    }

    const patient = dbGet<any>('SELECT * FROM Patient WHERE id=? AND clinicId=? AND deletedAt IS NULL', [id, clinicId])
    if (!patient) {
      return res.status(404).json({ success: false, error: 'المريض غير موجود' })
    }

    const insuranceInfos = dbAll('SELECT * FROM InsuranceInfo WHERE patientId=? AND isActive=1 LIMIT 1', [id])

    return res.json({
      success: true,
      data: {
        ...deserializePatient(patient),
        insuranceInfos,
      },
    })
  } catch (err: any) {
    console.error('[Patients] get error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل بيانات المريض' })
  }
})

// ═══════════════════════════════════════
// GET /api/patients/:id/profile
// ═══════════════════════════════════════

function getPatientProfile(req: AuthRequest, res: Response) {
  try {
    const clinicId = req.clinicId!
    const { id } = req.params

    const patient = dbGet<any>('SELECT * FROM Patient WHERE id=? AND clinicId=? AND deletedAt IS NULL', [id, clinicId])
    if (!patient) {
      return res.status(404).json({ success: false, error: 'المريض غير موجود' })
    }

    const insuranceInfos = dbAll('SELECT * FROM InsuranceInfo WHERE patientId=? AND isActive=1', [id])

    // Appointments — include medicalRecord and invoices sub-objects
    const appointmentRows = dbAll<any>(
      `SELECT a.*, u.name as doctorName, u.nameAr as doctorNameAr,
              (SELECT mr2.id FROM MedicalRecord mr2 WHERE mr2.appointmentId=a.id LIMIT 1) as medRecordId
       FROM Appointment a
       JOIN Staff s ON a.doctorId = s.id
       JOIN User u ON s.userId = u.id
       WHERE a.patientId=? AND a.clinicId=? AND a.deletedAt IS NULL
       ORDER BY a.scheduledAt DESC LIMIT 30`,
      [id, clinicId]
    )

    const appointments = appointmentRows.map(a => {
      const aptInvoices = dbAll<any>(
        'SELECT id, referenceNumber, status, total FROM Invoice WHERE appointmentId=? AND clinicId=? LIMIT 5',
        [a.id, clinicId]
      )
      return {
        ...a,
        doctor: { user: { name: a.doctorName, nameAr: a.doctorNameAr } },
        medicalRecord: a.medRecordId ? { id: a.medRecordId } : null,
        invoices: aptInvoices,
        doctorName: undefined, doctorNameAr: undefined, medRecordId: undefined,
      }
    })

    // Medical Records — with prescription sub-object
    const medicalRecords = dbAll<any>(
      `SELECT mr.*, u.name as doctorName, u.nameAr as doctorNameAr,
              rx.id as rxId, rx.referenceNumber as rxRef, rx.medications as rxMeds
       FROM MedicalRecord mr
       JOIN Staff s ON mr.doctorId = s.id
       JOIN User u ON s.userId = u.id
       LEFT JOIN Prescription rx ON rx.medicalRecordId = mr.id
       WHERE mr.patientId=? AND mr.clinicId=? AND mr.deletedAt IS NULL
       ORDER BY mr.createdAt DESC LIMIT 30`,
      [id, clinicId]
    ).map(r => ({
      ...r,
      vitals: fromJson(r.vitals, null),
      diagnoses: fromJson(r.diagnoses, []),
      procedures: fromJson(r.proceduresJson, []),
      referrals: fromJson(r.referralsJson, []),
      doctor: { user: { name: r.doctorName, nameAr: r.doctorNameAr } },
      prescription: r.rxId ? {
        id: r.rxId,
        referenceNumber: r.rxRef,
        medications: fromJson(r.rxMeds, []),
      } : null,
      doctorName: undefined, doctorNameAr: undefined,
      rxId: undefined, rxRef: undefined, rxMeds: undefined,
    }))

    // Invoices
    const invoices = dbAll<any>(
      `SELECT id, referenceNumber, status, total, currency, createdAt FROM Invoice
       WHERE patientId=? AND clinicId=?
       ORDER BY createdAt DESC LIMIT 30`,
      [id, clinicId]
    )

    // Prescriptions (standalone list for records tab)
    const prescriptions = dbAll<any>(
      `SELECT rx.id, rx.referenceNumber, rx.issuedAt, rx.medications, rx.medicalRecordId
       FROM Prescription rx
       WHERE rx.patientId=? AND rx.clinicId=?
       ORDER BY rx.issuedAt DESC LIMIT 30`,
      [id, clinicId]
    ).map(rx => ({
      ...rx,
      medications: fromJson(rx.medications, []),
    }))

    // Stats — required by the frontend KPI cards
    const totalVisits = (dbGet<any>('SELECT COUNT(*) as c FROM Appointment WHERE patientId=? AND status=? AND deletedAt IS NULL', [id, 'COMPLETED']))?.c || 0
    const upcomingCount = (dbGet<any>(`SELECT COUNT(*) as c FROM Appointment WHERE patientId=? AND status IN ('PENDING','CONFIRMED') AND scheduledAt>? AND deletedAt IS NULL`, [id, new Date().toISOString()]))?.c || 0
    const totalPaid = (dbGet<any>('SELECT COALESCE(SUM(p.amount),0) as v FROM Payment p JOIN Invoice i ON p.invoiceId=i.id WHERE i.patientId=? AND i.clinicId=?', [id, clinicId]))?.v || 0
    const totalDue = (dbGet<any>(`SELECT COALESCE(SUM(total),0) as v FROM Invoice WHERE patientId=? AND clinicId=? AND status IN ('SENT','OVERDUE')`, [id, clinicId]))?.v || 0
    const lastVisitRow = dbGet<any>('SELECT scheduledAt FROM Appointment WHERE patientId=? AND status=? AND deletedAt IS NULL ORDER BY scheduledAt DESC LIMIT 1', [id, 'COMPLETED'])
    const lastVisit = lastVisitRow?.scheduledAt || null

    return res.json({
      success: true,
      data: {
        ...deserializePatient(patient),
        insuranceInfos,
        appointments,
        medicalRecords,
        invoices,
        prescriptions,
        stats: {
          totalVisits,
          upcomingCount,
          totalPaid,
          totalDue,
          lastVisit,
        },
      },
    })
  } catch (err: any) {
    console.error('[Patients] profile error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل ملف المريض' })
  }
}

router.get('/:id/profile', (req: AuthRequest, res: Response) => {
  return getPatientProfile(req, res)
})

// ═══════════════════════════════════════
// GET /api/patients/:id/timeline
// ═══════════════════════════════════════

router.get('/:id/timeline', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const { id } = req.params

    const appointments = dbAll<any>(
      `SELECT a.*, u.name as doctorName, u.nameAr as doctorNameAr
       FROM Appointment a
       JOIN Staff s ON a.doctorId = s.id
       JOIN User u ON s.userId = u.id
       WHERE a.patientId=? AND a.clinicId=? AND a.deletedAt IS NULL
       ORDER BY a.scheduledAt DESC LIMIT 20`,
      [id, clinicId]
    )

    const records = dbAll<any>(
      `SELECT mr.*, u.name as doctorName, u.nameAr as doctorNameAr
       FROM MedicalRecord mr
       JOIN Staff s ON mr.doctorId = s.id
       JOIN User u ON s.userId = u.id
       WHERE mr.patientId=? AND mr.clinicId=? AND mr.deletedAt IS NULL
       ORDER BY mr.createdAt DESC LIMIT 20`,
      [id, clinicId]
    )

    const invoices = dbAll<any>(
      `SELECT * FROM Invoice WHERE patientId=? AND clinicId=? ORDER BY createdAt DESC LIMIT 10`,
      [id, clinicId]
    )

    const timeline: Record<string, unknown>[] = []

    appointments.forEach(apt => {
      timeline.push({
        id: apt.id, type: 'APPOINTMENT', date: apt.scheduledAt,
        title: `Appointment - ${apt.type}`, titleAr: `موعد - ${apt.type}`,
        description: apt.chiefComplaint || '', status: apt.status,
        doctorName: apt.doctorNameAr, link: `/appointments/${apt.id}`,
      })
    })

    records.forEach(rec => {
      timeline.push({
        id: rec.id, type: 'MEDICAL_RECORD', date: rec.createdAt,
        title: 'Medical Record', titleAr: 'سجل طبي',
        description: rec.chiefComplaint || '', doctorName: rec.doctorNameAr,
        link: `/medical-records/${rec.id}`,
      })
    })

    invoices.forEach(inv => {
      timeline.push({
        id: inv.id, type: 'INVOICE', date: inv.createdAt,
        title: `Invoice ${inv.referenceNumber}`, titleAr: `فاتورة ${inv.referenceNumber}`,
        description: `${inv.total} ${inv.currency}`, status: inv.status,
        link: `/billing/${inv.id}`,
      })
    })

    timeline.sort((a, b) => new Date(b.date as string).getTime() - new Date(a.date as string).getTime())

    return res.json({ success: true, data: timeline })
  } catch (err: any) {
    console.error('[Patients] timeline error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل السجل الزمني' })
  }
})

// ═══════════════════════════════════════
// POST /api/patients — Create
// ═══════════════════════════════════════

router.post('/', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const userId = req.user!.id
    const input = req.body

    // Check phone uniqueness within clinic
    if (input.phone) {
      const exists = dbGet('SELECT id FROM Patient WHERE clinicId=? AND phone=? AND deletedAt IS NULL', [clinicId, input.phone])
      if (exists) {
        return res.status(400).json({ success: false, error: 'رقم الهاتف مسجل مسبقاً', fieldErrors: { phone: 'مسجل مسبقاً' } })
      }
    }

    // Check national ID uniqueness
    if (input.nationalId) {
      const exists = dbGet('SELECT id FROM Patient WHERE clinicId=? AND nationalId=? AND deletedAt IS NULL', [clinicId, input.nationalId])
      if (exists) {
        return res.status(400).json({ success: false, error: 'رقم الهوية مسجل مسبقاً', fieldErrors: { nationalId: 'مسجل مسبقاً' } })
      }
    }

    const id = cuid()
    const timestamp = now()

    dbRun(
      `INSERT INTO Patient (id, clinicId, name, nameAr, dob, gender, phone, email, nationalId, bloodType,
        allergiesJson, chronicConditionsJson, emergencyContactName, emergencyContactPhone,
        emergencyContactRelation, notes, isActive, registeredAt, createdAt, updatedAt)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?,?)`,
      [id, clinicId, input.name, input.nameAr || '', input.dob || null, input.gender || null,
       input.phone, input.email || null, input.nationalId || null, input.bloodType || null,
       toJson(input.allergies), toJson(input.chronicConditions),
       input.emergencyContactName || null, input.emergencyContactPhone || null,
       input.emergencyContactRelation || null, input.notes || null,
       timestamp, timestamp, timestamp]
    )

    createAuditLog({ userId, clinicId, action: 'CREATED_PATIENT', entity: 'Patient', entityId: id, newData: { name: input.name, phone: input.phone } })

    return res.json({ success: true, data: { id }, message: 'تم إضافة المريض بنجاح' })
  } catch (err: any) {
    console.error('[Patients] create error:', err)
    return res.status(500).json({ success: false, error: 'فشل إضافة المريض' })
  }
})

// ═══════════════════════════════════════
// PATCH /api/patients/:id — Update
// ═══════════════════════════════════════

router.patch('/:id', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const userId = req.user!.id
    const { id } = req.params
    const input = req.body

    const existing = dbGet('SELECT id FROM Patient WHERE id=? AND clinicId=? AND deletedAt IS NULL', [id, clinicId])
    if (!existing) {
      return res.status(404).json({ success: false, error: 'المريض غير موجود' })
    }

    const fields: string[] = []
    const vals: any[] = []

    const map: Record<string, any> = {
      name: input.name, nameAr: input.nameAr, dob: input.dob,
      gender: input.gender, phone: input.phone, email: input.email,
      nationalId: input.nationalId, bloodType: input.bloodType,
      allergiesJson: input.allergies !== undefined ? toJson(input.allergies) : undefined,
      chronicConditionsJson: input.chronicConditions !== undefined ? toJson(input.chronicConditions) : undefined,
      emergencyContactName: input.emergencyContactName,
      emergencyContactPhone: input.emergencyContactPhone,
      emergencyContactRelation: input.emergencyContactRelation,
      notes: input.notes,
    }

    for (const [key, val] of Object.entries(map)) {
      if (val !== undefined) { fields.push(`${key} = ?`); vals.push(val) }
    }
    if (!fields.length) return res.json({ success: true, data: { id } })

    fields.push('updatedAt = ?'); vals.push(now()); vals.push(id)
    dbRun(`UPDATE Patient SET ${fields.join(', ')} WHERE id=?`, vals)

    createAuditLog({ userId, clinicId, action: 'UPDATED_PATIENT', entity: 'Patient', entityId: id, newData: input })

    return res.json({ success: true, data: { id }, message: 'تم تحديث بيانات المريض' })
  } catch (err: any) {
    console.error('[Patients] update error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحديث بيانات المريض' })
  }
})

// ═══════════════════════════════════════
// PATCH /api/patients/:id/status — Toggle active
// ═══════════════════════════════════════

router.patch('/:id/status', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const { id } = req.params

    const patient = dbGet<any>('SELECT id, isActive FROM Patient WHERE id=? AND clinicId=? AND deletedAt IS NULL', [id, clinicId])
    if (!patient) {
      return res.status(404).json({ success: false, error: 'المريض غير موجود' })
    }

    const newActive = patient.isActive === 1 ? 0 : 1
    dbRun('UPDATE Patient SET isActive=?, updatedAt=? WHERE id=?', [newActive, now(), id])

    return res.json({
      success: true,
      data: { id, isActive: newActive === 1 },
      message: newActive === 0 ? 'تم تعطيل المريض' : 'تم تفعيل المريض',
    })
  } catch (err: any) {
    console.error('[Patients] status error:', err)
    return res.status(500).json({ success: false, error: 'فشل تغيير حالة المريض' })
  }
})

// ═══════════════════════════════════════
// DELETE /api/patients/:id — Soft delete
// ═══════════════════════════════════════

router.delete('/:id', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const userId = req.user!.id
    const { id } = req.params

    const patient = dbGet('SELECT id FROM Patient WHERE id=? AND clinicId=? AND deletedAt IS NULL', [id, clinicId])
    if (!patient) {
      return res.status(404).json({ success: false, error: 'المريض غير موجود' })
    }

    const timestamp = now()
    dbRun('UPDATE Patient SET deletedAt=?, isActive=0, updatedAt=? WHERE id=?', [timestamp, timestamp, id])

    createAuditLog({ userId, clinicId, action: 'DELETED_PATIENT', entity: 'Patient', entityId: id })

    return res.json({ success: true, data: { id }, message: 'تم حذف المريض' })
  } catch (err: any) {
    console.error('[Patients] delete error:', err)
    return res.status(500).json({ success: false, error: 'فشل حذف المريض' })
  }
})

export default router
