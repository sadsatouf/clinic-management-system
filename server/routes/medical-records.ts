import { Router, Response } from 'express'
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

function generatePrescriptionRef(count: number): string {
  return `RX-${String(count + 1).padStart(6, '0')}`
}

// ═══════════════════════════════════════
// GET /api/medical-records — Search
// ═══════════════════════════════════════

router.get('/', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const page = Number(req.query.page) || 1
    const pageSize = Number(req.query.pageSize) || 20
    const query = req.query.query as string | undefined
    const doctorId = req.query.doctorId as string | undefined
    const dateFrom = req.query.dateFrom as string | undefined
    const dateTo = req.query.dateTo as string | undefined

    let where = 'WHERE mr.clinicId = ? AND mr.deletedAt IS NULL'
    const params: any[] = [clinicId]

    if (doctorId) { where += ' AND mr.doctorId = ?'; params.push(doctorId) }
    if (dateFrom) { where += ' AND mr.createdAt >= ?'; params.push(new Date(dateFrom).toISOString()) }
    if (dateTo) { where += ' AND mr.createdAt <= ?'; params.push(new Date(dateTo).toISOString()) }
    if (query) {
      where += ' AND (p.name LIKE ? OR p.nameAr LIKE ? OR mr.chiefComplaint LIKE ?)'
      const like = `%${query}%`
      params.push(like, like, like)
    }

    const total = (dbGet<any>(
      `SELECT COUNT(*) as c FROM MedicalRecord mr LEFT JOIN Patient p ON mr.patientId = p.id ${where}`, params
    ))?.c || 0

    const rows = dbAll<any>(
      `SELECT mr.*,
        p.id as p_id, p.name as p_name, p.nameAr as p_nameAr, p.phone as p_phone,
        u.name as d_name, u.nameAr as d_nameAr,
        rx.id as rx_id, rx.referenceNumber as rx_ref
       FROM MedicalRecord mr
       LEFT JOIN Patient p ON mr.patientId = p.id
       LEFT JOIN Staff s ON mr.doctorId = s.id
       LEFT JOIN User u ON s.userId = u.id
       LEFT JOIN Prescription rx ON rx.medicalRecordId = mr.id
       ${where}
       ORDER BY mr.createdAt DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, (page - 1) * pageSize]
    )

    const items = rows.map(r => ({
      ...r,
      vitals: fromJson(r.vitals, null),
      diagnoses: fromJson(r.diagnoses, []),
      procedures: fromJson(r.proceduresJson, []),
      referrals: fromJson(r.referralsJson, []),
      reviewOfSystems: fromJson(r.reviewOfSystems, null),
      patient: { id: r.p_id, name: r.p_name, nameAr: r.p_nameAr, phone: r.p_phone },
      doctor: { user: { name: r.d_name, nameAr: r.d_nameAr } },
      prescription: r.rx_id ? { id: r.rx_id, referenceNumber: r.rx_ref } : null,
    }))

    return res.json({
      success: true,
      data: { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) },
    })
  } catch (err: any) {
    console.error('[MedicalRecords] search error:', err)
    return res.status(500).json({ success: false, error: 'فشل البحث عن السجلات الطبية' })
  }
})

// ═══════════════════════════════════════
// GET /api/medical-records/icd10 — Search ICD-10
// ═══════════════════════════════════════

// Cache ICD-10 data in memory
let icd10Cache: { code: string; en: string; ar: string }[] | null = null

function loadIcd10Data(): { code: string; en: string; ar: string }[] {
  if (icd10Cache) return icd10Cache

  const fs = require('fs')
  const path = require('path')

  // Try multiple paths (dev vs packaged)
  const paths = [
    path.join(process.cwd(), 'data', 'icd10-common.json'),
    path.join(__dirname, '../../data/icd10-common.json'),
    path.join(__dirname, '../../../data/icd10-common.json'),
  ]
  // In packaged Electron app
  if ((process as any).resourcesPath) {
    paths.push(path.join((process as any).resourcesPath, 'data', 'icd10-common.json'))
  }

  for (const p of paths) {
    try {
      if (fs.existsSync(p)) {
        icd10Cache = JSON.parse(fs.readFileSync(p, 'utf-8'))
        console.log(`[ICD10] Loaded ${icd10Cache!.length} codes from ${p}`)
        return icd10Cache!
      }
    } catch {}
  }

  console.warn('[ICD10] Could not find icd10-common.json')
  icd10Cache = []
  return icd10Cache
}

router.get('/icd10', (req: AuthRequest, res: Response) => {
  try {
    const q = (String(req.query.query || req.query.q || '')).trim().toLowerCase()
    const data = loadIcd10Data()

    if (!q || q.length < 1) {
      // Return common codes when no query
      return res.json({ success: true, data: data.slice(0, 20) })
    }

    const results = data
      .filter(item =>
        item.code.toLowerCase().includes(q) ||
        item.en.toLowerCase().includes(q) ||
        item.ar.includes(String(req.query.query || req.query.q || '').trim())
      )
      .slice(0, 20)

    return res.json({ success: true, data: results })
  } catch (err: any) {
    console.error('[MedicalRecords] icd10 error:', err)
    return res.json({ success: true, data: [] })
  }
})

// ═══════════════════════════════════════
// GET /api/medical-records/patient/:patientId
// ═══════════════════════════════════════

router.get('/patient/:patientId', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const { patientId } = req.params

    const rows = dbAll<any>(
      `SELECT mr.*,
        u.name as d_name, u.nameAr as d_nameAr,
        rx.id as rx_id, rx.referenceNumber as rx_ref, rx.medications as rx_meds
       FROM MedicalRecord mr
       LEFT JOIN Staff s ON mr.doctorId = s.id
       LEFT JOIN User u ON s.userId = u.id
       LEFT JOIN Prescription rx ON rx.medicalRecordId = mr.id
       WHERE mr.clinicId=? AND mr.patientId=? AND mr.deletedAt IS NULL
       ORDER BY mr.createdAt DESC`,
      [clinicId, patientId]
    )

    const items = rows.map(r => ({
      ...r,
      vitals: fromJson(r.vitals, null),
      diagnoses: fromJson(r.diagnoses, []),
      procedures: fromJson(r.proceduresJson, []),
      referrals: fromJson(r.referralsJson, []),
      doctor: { user: { name: r.d_name, nameAr: r.d_nameAr } },
      prescription: r.rx_id ? { id: r.rx_id, referenceNumber: r.rx_ref, medications: fromJson(r.rx_meds, []) } : null,
    }))

    return res.json({ success: true, data: items })
  } catch (err: any) {
    console.error('[MedicalRecords] by-patient error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل السجلات الطبية' })
  }
})

// ═══════════════════════════════════════
// GET /api/medical-records/patient/:patientId/vitals
// ═══════════════════════════════════════

router.get('/patient/:patientId/vitals', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const { patientId } = req.params

    const records = dbAll<any>(
      `SELECT vitals, createdAt FROM MedicalRecord
       WHERE clinicId=? AND patientId=? AND deletedAt IS NULL AND vitals IS NOT NULL
       ORDER BY createdAt ASC LIMIT 20`,
      [clinicId, patientId]
    )

    const history = records.map(r => ({
      date: r.createdAt,
      ...fromJson(r.vitals, {}),
    }))

    return res.json({ success: true, data: history })
  } catch (err: any) {
    console.error('[MedicalRecords] vitals error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل سجل العلامات الحيوية' })
  }
})

// ═══════════════════════════════════════
// GET /api/medical-records/appointment/:appointmentId
// ═══════════════════════════════════════

router.get('/appointment/:appointmentId', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const { appointmentId } = req.params

    const apt = dbGet<any>(
      `SELECT a.id, a.type, a.scheduledAt, a.chiefComplaint, a.patientId, a.doctorId,
        p.id as p_id, p.name as p_name, p.nameAr as p_nameAr, p.dob as p_dob,
        p.gender as p_gender, p.bloodType as p_bloodType, p.allergiesJson, p.chronicConditionsJson,
        u.name as d_name, u.nameAr as d_nameAr, s.id as s_id
       FROM Appointment a
       LEFT JOIN Patient p ON a.patientId = p.id
       LEFT JOIN Staff s ON a.doctorId = s.id
       LEFT JOIN User u ON s.userId = u.id
       WHERE a.id=? AND a.clinicId=? AND a.deletedAt IS NULL`,
      [appointmentId, clinicId]
    )

    if (!apt) return res.status(404).json({ success: false, error: 'الموعد غير موجود' })

    const existingRecord = dbGet('SELECT id FROM MedicalRecord WHERE appointmentId=? AND clinicId=?', [appointmentId, clinicId])

    const lastRecord = dbGet<any>(
      `SELECT vitals FROM MedicalRecord
       WHERE clinicId=? AND patientId=? AND deletedAt IS NULL AND vitals IS NOT NULL
       ORDER BY createdAt DESC LIMIT 1`,
      [clinicId, apt.patientId]
    )

    return res.json({
      success: true,
      data: {
        appointment: {
          id: apt.id, type: apt.type, scheduledAt: apt.scheduledAt,
          chiefComplaint: apt.chiefComplaint, hasExistingRecord: !!existingRecord,
        },
        patient: {
          id: apt.p_id, name: apt.p_name, nameAr: apt.p_nameAr,
          dob: apt.p_dob, gender: apt.p_gender, bloodType: apt.p_bloodType,
          allergies: fromJson(apt.allergiesJson, []),
          chronicConditions: fromJson(apt.chronicConditionsJson, []),
        },
        doctor: { id: apt.s_id, name: apt.d_name, nameAr: apt.d_nameAr },
        lastVitals: lastRecord?.vitals ? fromJson(lastRecord.vitals, null) : null,
      },
    })
  } catch (err: any) {
    console.error('[MedicalRecords] appointment context error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل بيانات الموعد' })
  }
})

// ═══════════════════════════════════════
// GET /api/medical-records/:id
// ═══════════════════════════════════════

router.get('/:id', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const { id } = req.params

    const record = dbGet<any>(
      `SELECT mr.*,
        p.id as p_id, p.name as p_name, p.nameAr as p_nameAr, p.dob as p_dob, p.gender as p_gender, p.bloodType as p_bloodType,
        u.name as d_name, u.nameAr as d_nameAr,
        a.id as apt_id, a.type as apt_type, a.scheduledAt as apt_scheduledAt
       FROM MedicalRecord mr
       LEFT JOIN Patient p ON mr.patientId = p.id
       LEFT JOIN Staff s ON mr.doctorId = s.id
       LEFT JOIN User u ON s.userId = u.id
       LEFT JOIN Appointment a ON mr.appointmentId = a.id
       WHERE mr.id=? AND mr.clinicId=? AND mr.deletedAt IS NULL`,
      [id, clinicId]
    )

    if (!record) return res.status(404).json({ success: false, error: 'السجل الطبي غير موجود' })

    const prescription = dbGet<any>('SELECT * FROM Prescription WHERE medicalRecordId=?', [id])

    return res.json({
      success: true,
      data: {
        ...record,
        vitals: fromJson(record.vitals, null),
        diagnoses: fromJson(record.diagnoses, []),
        procedures: fromJson(record.proceduresJson, []),
        referrals: fromJson(record.referralsJson, []),
        reviewOfSystems: fromJson(record.reviewOfSystems, null),
        patient: { id: record.p_id, name: record.p_name, nameAr: record.p_nameAr, dob: record.p_dob, gender: record.p_gender, bloodType: record.p_bloodType },
        doctor: { user: { name: record.d_name, nameAr: record.d_nameAr } },
        appointment: record.apt_id ? { id: record.apt_id, type: record.apt_type, scheduledAt: record.apt_scheduledAt } : null,
        prescription: prescription ? { ...prescription, medications: fromJson(prescription.medications, []) } : null,
      },
    })
  } catch (err: any) {
    console.error('[MedicalRecords] get error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل السجل الطبي' })
  }
})

// ═══════════════════════════════════════
// POST /api/medical-records — Create
// ═══════════════════════════════════════

router.post('/', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const userId = req.user!.id
    const input = req.body

    if (!input.patientId || !input.doctorId) {
      return res.status(400).json({ success: false, error: 'بيانات ناقصة' })
    }

    if (input.appointmentId) {
      const existingRecord = dbGet('SELECT id FROM MedicalRecord WHERE appointmentId=? AND clinicId=?', [input.appointmentId, clinicId])
      if (existingRecord) {
        return res.status(400).json({ success: false, error: 'يوجد سجل طبي مرتبط بهذا الموعد بالفعل' })
      }
    }

    const recordId = cuid()
    const timestamp = now()
    let prescriptionId: string | null = null

    dbTransaction(() => {
      dbRun(
        `INSERT INTO MedicalRecord (id, clinicId, patientId, doctorId, appointmentId,
          vitals, chiefComplaint, chiefComplaintAr, historyOfPresentIllness, reviewOfSystems,
          diagnoses, clinicalNotes, proceduresJson, referralsJson,
          followUpDate, followUpNotes, homeCareInstructions, homeCareInstructionsAr,
          sickLeaveDays, sickLeaveFrom, sickLeaveTo, createdAt, updatedAt)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [recordId, clinicId, input.patientId, input.doctorId, input.appointmentId || null,
         input.vitals ? JSON.stringify(input.vitals) : null,
         input.chiefComplaint || null, input.chiefComplaintAr || null,
         input.historyOfPresentIllness || null,
         input.reviewOfSystems ? JSON.stringify(input.reviewOfSystems) : null,
         input.diagnoses ? JSON.stringify(input.diagnoses) : null,
         input.clinicalNotes || null,
         JSON.stringify(input.procedures || []),
         JSON.stringify(input.referrals || []),
         input.followUpDate ? new Date(input.followUpDate).toISOString() : null,
         input.followUpNotes || null,
         input.homeCareInstructions || null, input.homeCareInstructionsAr || null,
         input.sickLeaveDays || null,
         input.sickLeaveFrom ? new Date(input.sickLeaveFrom).toISOString() : null,
         input.sickLeaveTo ? new Date(input.sickLeaveTo).toISOString() : null,
         timestamp, timestamp]
      )

      if (input.medications && input.medications.length > 0) {
        prescriptionId = cuid()
        const rxCount = (dbGet<any>('SELECT COUNT(*) as c FROM Prescription WHERE clinicId=?', [clinicId]))?.c || 0
        dbRun(
          `INSERT INTO Prescription (id, medicalRecordId, clinicId, patientId, medications, referenceNumber, createdAt, updatedAt)
           VALUES (?,?,?,?,?,?,?,?)`,
          [prescriptionId, recordId, clinicId, input.patientId, JSON.stringify(input.medications),
           generatePrescriptionRef(rxCount), timestamp, timestamp]
        )
      }

      if (input.appointmentId) {
        dbRun("UPDATE Appointment SET status='COMPLETED', completedAt=?, updatedAt=? WHERE id=?",
          [timestamp, timestamp, input.appointmentId])
      }
    })

    createAuditLog({ userId, clinicId, action: 'CREATED_MEDICAL_RECORD', entity: 'MedicalRecord', entityId: recordId,
      newData: { patientId: input.patientId, doctorId: input.doctorId } })

    return res.json({ success: true, data: { id: recordId, prescriptionId }, message: 'تم إنشاء السجل الطبي بنجاح' })
  } catch (err: any) {
    console.error('[MedicalRecords] create error:', err)
    return res.status(500).json({ success: false, error: 'فشل إنشاء السجل الطبي' })
  }
})

// ═══════════════════════════════════════
// PATCH /api/medical-records/:id — Update
// ═══════════════════════════════════════

router.patch('/:id', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const userId = req.user!.id
    const { id } = req.params
    const input = req.body

    const existing = dbGet('SELECT id FROM MedicalRecord WHERE id=? AND clinicId=? AND deletedAt IS NULL', [id, clinicId])
    if (!existing) return res.status(404).json({ success: false, error: 'السجل الطبي غير موجود' })

    const fields: string[] = []
    const vals: any[] = []

    const map: Record<string, any> = {
      vitals: input.vitals !== undefined ? JSON.stringify(input.vitals) : undefined,
      chiefComplaint: input.chiefComplaint,
      chiefComplaintAr: input.chiefComplaintAr,
      historyOfPresentIllness: input.historyOfPresentIllness,
      reviewOfSystems: input.reviewOfSystems !== undefined ? JSON.stringify(input.reviewOfSystems) : undefined,
      diagnoses: input.diagnoses !== undefined ? JSON.stringify(input.diagnoses) : undefined,
      clinicalNotes: input.clinicalNotes,
      proceduresJson: input.procedures !== undefined ? JSON.stringify(input.procedures) : undefined,
      referralsJson: input.referrals !== undefined ? JSON.stringify(input.referrals) : undefined,
      followUpDate: input.followUpDate !== undefined ? (input.followUpDate ? new Date(input.followUpDate).toISOString() : null) : undefined,
      followUpNotes: input.followUpNotes,
      homeCareInstructions: input.homeCareInstructions,
      homeCareInstructionsAr: input.homeCareInstructionsAr,
      sickLeaveDays: input.sickLeaveDays,
      sickLeaveFrom: input.sickLeaveFrom !== undefined ? (input.sickLeaveFrom ? new Date(input.sickLeaveFrom).toISOString() : null) : undefined,
      sickLeaveTo: input.sickLeaveTo !== undefined ? (input.sickLeaveTo ? new Date(input.sickLeaveTo).toISOString() : null) : undefined,
    }

    for (const [key, val] of Object.entries(map)) {
      if (val !== undefined) { fields.push(`${key} = ?`); vals.push(val) }
    }
    if (!fields.length) return res.json({ success: true, data: { id } })

    fields.push('updatedAt = ?'); vals.push(now()); vals.push(id)
    dbRun(`UPDATE MedicalRecord SET ${fields.join(', ')} WHERE id=?`, vals)

    createAuditLog({ userId, clinicId, action: 'UPDATED_MEDICAL_RECORD', entity: 'MedicalRecord', entityId: id })

    return res.json({ success: true, data: { id }, message: 'تم تحديث السجل الطبي' })
  } catch (err: any) {
    console.error('[MedicalRecords] update error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحديث السجل الطبي' })
  }
})

export default router
