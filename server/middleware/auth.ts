import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'

export interface AuthUser {
  id: string
  email: string
  name: string
  nameAr: string
  role: string
  clinicId: string
  clinicSlug: string
}

export interface AuthRequest extends Request {
  user?: AuthUser
  clinicId?: string
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  // Try cookie first, then Authorization header, then X-Auth-Token header
  const token =
    req.cookies?.auth_token ||
    req.headers.authorization?.replace('Bearer ', '') ||
    req.headers['x-auth-token'] as string

  if (!token) {
    return res.status(401).json({ success: false, error: 'Authentication required' })
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as AuthUser
    req.user = decoded
    req.clinicId = decoded.clinicId
    next()
  } catch {
    return res.status(401).json({ success: false, error: 'Invalid or expired session' })
  }
}
