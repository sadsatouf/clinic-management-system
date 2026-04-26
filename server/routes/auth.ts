import { Router, Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { dbGet, dbRun, now } from '../db'

const router = Router()

// ═══════════════════════════════════════
// POST /api/auth/login
// ═══════════════════════════════════════

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body as { email: string; password: string }

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password required' })
    }

    // Find user with clinic info
    const user = dbGet<any>(
      `SELECT u.*, c.slug as clinicSlug, c.name as clinicName, c.nameAr as clinicNameAr,
              c.isActive as clinicIsActive
       FROM User u
       JOIN Clinic c ON u.clinicId = c.id
       WHERE u.email = ? AND u.isActive = 1
       LIMIT 1`,
      [email.trim().toLowerCase()]
    )

    if (!user) {
      return res.status(401).json({ success: false, error: 'بيانات الدخول غير صحيحة' })
    }

    if (!user.clinicIsActive) {
      return res.status(403).json({ success: false, error: 'العيادة غير مفعلة' })
    }

    // Verify password
    const passwordMatch = await bcrypt.compare(password, user.password)
    if (!passwordMatch) {
      return res.status(401).json({ success: false, error: 'بيانات الدخول غير صحيحة' })
    }

    // Update last login
    dbRun('UPDATE User SET lastLoginAt = ? WHERE id = ?', [now(), user.id])

    // Create JWT
    const tokenPayload = {
      id:         user.id,
      email:      user.email,
      name:       user.name,
      nameAr:     user.nameAr || '',
      role:       user.role,
      clinicId:   user.clinicId,
      clinicSlug: user.clinicSlug,
    }

    const token = jwt.sign(
      tokenPayload,
      process.env.JWT_SECRET!,
      { expiresIn: '30d' }
    )

    // Set cookie — THESE SETTINGS ARE CRITICAL FOR ELECTRON
    res.cookie('auth_token', token, {
      httpOnly: true,
      secure:   false,      // false for localhost/127.0.0.1
      sameSite: 'lax',      // lax works for same-site navigation
      maxAge:   30 * 24 * 60 * 60 * 1000,  // 30 days in ms
      path:     '/',        // IMPORTANT: must be root
    })

    // Return token in body AS WELL (for client-side storage as fallback)
    return res.json({
      success: true,
      data: {
        token,
        user: {
          id:         user.id,
          email:      user.email,
          name:       user.name,
          nameAr:     user.nameAr || '',
          role:       user.role,
          clinicId:   user.clinicId,
          clinicSlug: user.clinicSlug,
        },
      },
    })

  } catch (err: any) {
    console.error('[Auth] Login error:', err)
    return res.status(500).json({ success: false, error: 'حدث خطأ أثناء تسجيل الدخول' })
  }
})

// ═══════════════════════════════════════
// POST /api/auth/logout
// ═══════════════════════════════════════

router.post('/logout', (_req: Request, res: Response) => {
  res.clearCookie('auth_token', { path: '/' })
  return res.json({ success: true })
})

// ═══════════════════════════════════════
// GET /api/auth/me — Current user (reads token directly, no auth middleware)
// ═══════════════════════════════════════

router.get('/me', (req: Request, res: Response) => {
  // Try cookie first, then Authorization header
  const token =
    req.cookies?.auth_token ||
    req.headers.authorization?.replace('Bearer ', '') ||
    (req.headers['x-auth-token'] as string)

  if (!token) {
    return res.json({ success: false, data: null })
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any

    // Fetch fresh user data from DB
    const user = dbGet<any>(
      `SELECT u.id, u.email, u.name, u.nameAr, u.role, u.phone, u.avatar, u.clinicId, u.isActive, u.lastLoginAt,
              c.id as clinic_id, c.name as clinic_name, c.nameAr as clinic_nameAr, c.slug as clinic_slug, c.logo as clinic_logo
       FROM User u
       JOIN Clinic c ON u.clinicId = c.id
       WHERE u.id = ?`,
      [decoded.id]
    )

    if (!user || !user.isActive) {
      res.clearCookie('auth_token', { path: '/' })
      return res.json({ success: false, data: null })
    }

    return res.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        name: user.name,
        nameAr: user.nameAr,
        role: user.role,
        clinicId: user.clinicId,
        clinicSlug: user.clinic_slug,
        avatar: user.avatar,
        clinic: {
          id: user.clinic_id,
          name: user.clinic_name,
          nameAr: user.clinic_nameAr,
          slug: user.clinic_slug,
          logo: user.clinic_logo,
        },
      },
    })
  } catch {
    return res.json({ success: false, data: null })
  }
})

// ═══════════════════════════════════════
// GET /api/auth/status — Check if system is initialized
// ═══════════════════════════════════════

router.get('/status', (_req: Request, res: Response) => {
  try {
    const row = dbGet<{ c: number }>('SELECT COUNT(*) as c FROM Clinic', [])
    return res.json({ initialized: (row?.c || 0) > 0 })
  } catch {
    return res.json({ initialized: false })
  }
})

export default router
