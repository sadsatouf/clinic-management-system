import { Router, Response } from 'express'
import { dbGet, dbRun, cuid, now, fromJson } from '../db'
import { AuthRequest, authMiddleware } from '../middleware/auth'
import { clinicMiddleware } from '../middleware/clinic'

const router = Router()
router.use(authMiddleware)
router.use(clinicMiddleware)

// ═══════════════════════════════════════
// GET /api/settings — Get clinic settings
// ═══════════════════════════════════════

router.get('/', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!

    const clinic = dbGet<any>('SELECT * FROM Clinic WHERE id=?', [clinicId])
    if (!clinic) {
      return res.status(404).json({ success: false, error: 'العيادة غير موجودة' })
    }

    return res.json({
      success: true,
      data: {
        ...clinic,
        isActive: clinic.isActive === 1,
        settings: fromJson(clinic.settings, null),
      },
    })
  } catch (err) {
    console.error('[Settings] get error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل الإعدادات' })
  }
})

// ═══════════════════════════════════════
// PATCH /api/settings — Update clinic settings
// ═══════════════════════════════════════

router.patch('/', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const userId = req.user!.id
    const input = req.body

    const fields: string[] = []
    const vals: any[] = []

    const map: Record<string, any> = {
      name: input.name, nameAr: input.nameAr, phone: input.phone,
      email: input.email, address: input.address, addressAr: input.addressAr,
      website: input.website, licenseNumber: input.licenseNumber,
      defaultCurrency: input.defaultCurrency, taxRate: input.taxRate,
      timezone: input.timezone, logo: input.logo,
      settings: input.settings !== undefined ? JSON.stringify(input.settings) : undefined,
    }

    for (const [key, val] of Object.entries(map)) {
      if (val !== undefined) { fields.push(`${key} = ?`); vals.push(val) }
    }
    if (!fields.length) return res.json({ success: true, message: 'لا توجد تغييرات' })

    fields.push('updatedAt = ?'); vals.push(now()); vals.push(clinicId)
    dbRun(`UPDATE Clinic SET ${fields.join(', ')} WHERE id=?`, vals)

    // Audit log
    try {
      dbRun(
        `INSERT INTO AuditLog (id, userId, clinicId, action, entity, entityId, newData, createdAt)
         VALUES (?,?,?,?,?,?,?,?)`,
        [cuid(), userId, clinicId, 'UPDATED_SETTINGS', 'Clinic', clinicId, JSON.stringify(Object.keys(input)), now()]
      )
    } catch { /* ignore audit failure */ }

    return res.json({ success: true, message: 'تم تحديث الإعدادات بنجاح' })
  } catch (err) {
    console.error('[Settings] update error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحديث الإعدادات' })
  }
})

export default router
