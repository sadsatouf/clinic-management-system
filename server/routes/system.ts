import { Router } from 'express'
import { dbGet } from '../db'

const router = Router()

// GET /api/system/status
router.get('/status', (_req, res) => {
  try {
    const row = dbGet<{ c: number }>('SELECT COUNT(*) as c FROM Clinic', [])
    res.json({ initialized: (row?.c || 0) > 0, ok: true, version: '1.0.0' })
  } catch {
    // DB not ready yet — return uninitialized
    res.json({ initialized: false, ok: false, version: '1.0.0' })
  }
})

export default router
