import { Router, Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import { dbGet, dbRun, dbTransaction, cuid, now } from '../db'

const router = Router()

// ═══════════════════════════════════════
// GET /api/setup/status — Check if system is initialized
// Public — no auth required
// ═══════════════════════════════════════

router.get('/status', (_req: Request, res: Response) => {
  try {
    // Check if ANY admin or super_admin exists
    const admin = dbGet<any>(
      `SELECT id FROM User WHERE role IN ('ADMIN', 'SUPER_ADMIN') AND isActive = 1 LIMIT 1`
    )

    // Also check if clinic exists
    const clinic = dbGet<any>(`SELECT id FROM Clinic LIMIT 1`)

    res.json({
      success: true,
      data: {
        hasAdmin:  !!admin,
        hasClinic: !!clinic,
        isReady:   !!(admin && clinic),
      }
    })
  } catch (err: any) {
    // DB might not be ready yet — return not ready
    res.json({
      success: true,
      data: { hasAdmin: false, hasClinic: false, isReady: false }
    })
  }
})

// ═══════════════════════════════════════
// POST /api/setup — First-time clinic initialization
// No auth required (only works when no clinic exists)
// ═══════════════════════════════════════

router.post('/', async (req: Request, res: Response) => {
  try {
    // 1. Double-check: prevent setup if admin already exists
    const existing = dbGet<any>(
      `SELECT id FROM User WHERE role IN ('ADMIN', 'SUPER_ADMIN') LIMIT 1`
    )
    if (existing) {
      return res.status(409).json({
        success: false,
        error: 'النظام مهيّأ مسبقاً / System already initialized'
      })
    }

    // 2. Extract setup data (support both field naming conventions)
    const {
      clinicName,
      clinicNameAr,
      slug,
      currency,
      timezone,
      adminName,
      adminNameAr,
      adminEmail,
      email,
      adminPassword,
      password,
    } = req.body

    const finalEmail = adminEmail || email
    const finalPassword = adminPassword || password

    // 3. Basic validation
    if (!clinicName || !finalEmail || !finalPassword || !adminName) {
      return res.status(400).json({
        success: false,
        error: 'يرجى ملء جميع الحقول المطلوبة / Please fill all required fields',
      })
    }

    // 4. Check email uniqueness
    const emailExists = dbGet('SELECT id FROM User WHERE email = ?', [finalEmail])
    if (emailExists) {
      return res.status(409).json({
        success: false,
        error: 'هذا البريد مسجل مسبقاً / Email already in use',
        fieldErrors: { adminEmail: 'مسجل مسبقاً', email: 'Already in use' },
      })
    }

    // 5. Hash password
    const hashedPassword = await bcrypt.hash(finalPassword, 12)

    // 6. Create Clinic + SUPER_ADMIN + Staff in single transaction
    const clinicId = cuid()
    const userId   = cuid()
    const staffId  = cuid()
    const timestamp = now()

    const computedSlug = slug
      || clinicName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      || 'clinic'

    dbTransaction(() => {
      // Create clinic
      dbRun(
        `INSERT INTO Clinic (id, name, nameAr, slug, defaultCurrency, timezone, isActive, createdAt, updatedAt)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        [clinicId, clinicName, clinicNameAr || '', computedSlug, currency || 'SAR', timezone || 'Asia/Riyadh', timestamp, timestamp]
      )

      // Create admin user
      dbRun(
        `INSERT INTO User (id, name, nameAr, email, password, role, clinicId, isActive, createdAt, updatedAt)
         VALUES (?, ?, ?, ?, ?, 'SUPER_ADMIN', ?, 1, ?, ?)`,
        [userId, adminName, adminNameAr || '', finalEmail, hashedPassword, clinicId, timestamp, timestamp]
      )

      // Create staff record for admin (needed for the system)
      dbRun(
        `INSERT INTO Staff (id, userId, clinicId, workingHours, createdAt, updatedAt)
         VALUES (?, ?, ?, '{}', ?, ?)`,
        [staffId, userId, clinicId, timestamp, timestamp]
      )
    })

    console.log('[Setup] System initialized:', {
      clinicId,
      clinicName,
      adminEmail: finalEmail,
    })

    return res.json({
      success: true,
      data: { clinicId, message: 'تم إعداد النظام بنجاح / System initialized successfully' },
      message: 'تم إعداد النظام بنجاح',
    })
  } catch (err: any) {
    console.error('[Setup] Error:', err)
    return res.status(500).json({ success: false, error: err.message || 'حدث خطأ أثناء إعداد النظام' })
  }
})

export default router
