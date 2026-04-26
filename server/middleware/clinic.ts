import { Response, NextFunction } from 'express'
import { AuthRequest } from './auth'

export function clinicMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  // Inject clinicId from authenticated user into all requests
  if (req.user?.clinicId) {
    req.clinicId = req.user.clinicId
    next()
  } else {
    res.status(403).json({ success: false, error: 'Clinic access required' })
  }
}

// Extend Express Request with clinicId
declare global {
  namespace Express {
    interface Request {
      clinicId?: string
    }
  }
}
