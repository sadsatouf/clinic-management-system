// Desktop Edition — Auth Guards
// These are kept for backward compatibility with Next.js API routes
// that still exist in app/api/. In desktop mode, they fetch the user
// from the Express server via the auth cookie.

import { getCurrentUser } from '@/lib/auth'
import { AuthError, PermissionError } from '@/lib/errors'
import { checkPermission } from '@/lib/permissions'
import type { Resource, Action } from '@/lib/permissions'
import type { SessionUser, UserRole } from '@/types'

export async function requireAuth(): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) {
    throw new AuthError('Session required')
  }
  return user as unknown as SessionUser
}

export async function requireRole(
  session: SessionUser,
  roles: UserRole[]
): Promise<void> {
  if (!roles.includes(session.role)) {
    throw new PermissionError('role', session.role)
  }
}

export async function requireClinicAccess(
  session: SessionUser,
  resourceClinicId: string
): Promise<void> {
  if (session.clinicId !== resourceClinicId) {
    throw new PermissionError('clinic', 'cross-tenant access')
  }
}

export async function requirePermission(
  resource: Resource,
  action: Action
): Promise<SessionUser> {
  const session = await requireAuth()
  checkPermission(session, resource, action)
  return session
}
