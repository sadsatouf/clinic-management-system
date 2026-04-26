import type { UserRole, SessionUser } from '@/types'
import { PermissionError } from '@/lib/errors'

// ═══════════════════════════════════════
// Resource & Action Types
// ═══════════════════════════════════════

export type Resource =
  | 'patients'
  | 'appointments'
  | 'medical-records'
  | 'prescriptions'
  | 'invoices'
  | 'payments'
  | 'staff'
  | 'settings'
  | 'reports'
  | 'audit-logs'
  | 'clinic-profile'
  | 'system'

export type Action = 'create' | 'read' | 'update' | 'delete' | 'export'

// ═══════════════════════════════════════
// Permission Matrix — Complete RBAC
// ═══════════════════════════════════════

type PermissionMatrix = Record<UserRole, Partial<Record<Resource, Action[]>>>

const permissionMatrix: PermissionMatrix = {
  SUPER_ADMIN: {
    'patients':        ['create', 'read', 'update', 'delete', 'export'],
    'appointments':    ['create', 'read', 'update', 'delete', 'export'],
    'medical-records': ['create', 'read', 'update', 'delete', 'export'],
    'prescriptions':   ['create', 'read', 'update', 'delete'],
    'invoices':        ['create', 'read', 'update', 'delete', 'export'],
    'payments':        ['create', 'read'],
    'staff':           ['create', 'read', 'update', 'delete'],
    'settings':        ['read', 'update'],
    'reports':         ['read', 'export'],
    'audit-logs':      ['read'],
    'clinic-profile':  ['read', 'update'],
    'system':          ['read', 'update'],
  },
  ADMIN: {
    'patients':        ['create', 'read', 'update', 'delete', 'export'],
    'appointments':    ['create', 'read', 'update', 'delete', 'export'],
    'medical-records': ['create', 'read', 'update', 'delete', 'export'],
    'prescriptions':   ['create', 'read', 'update', 'delete'],
    'invoices':        ['create', 'read', 'update', 'delete', 'export'],
    'payments':        ['create', 'read'],
    'staff':           ['create', 'read', 'update', 'delete'],
    'settings':        ['read', 'update'],
    'reports':         ['read', 'export'],
    'audit-logs':      ['read'],
    'clinic-profile':  ['read', 'update'],
  },
  DOCTOR: {
    'patients':        ['read'],
    'appointments':    ['read', 'update'],
    'medical-records': ['create', 'read', 'update'],
    'prescriptions':   ['create', 'read', 'update'],
    'invoices':        ['read'],
    'reports':         ['read'],
  },
  RECEPTIONIST: {
    'patients':     ['create', 'read', 'update', 'export'],
    'appointments': ['create', 'read', 'update', 'delete'],
    'invoices':     ['create', 'read', 'update'],
    'payments':     ['create', 'read'],
  },
  NURSE: {
    'patients':        ['read', 'update'],
    'appointments':    ['read'],
    'medical-records': ['read'],
  },
}

// ═══════════════════════════════════════
// Permission Check Functions
// ═══════════════════════════════════════

export function canAccess(role: UserRole, resource: Resource, action: Action): boolean {
  const rolePermissions = permissionMatrix[role]
  if (!rolePermissions) return false
  const resourceActions = rolePermissions[resource]
  if (!resourceActions) return false
  return resourceActions.includes(action)
}

export function checkPermission(
  session: SessionUser | { role: UserRole },
  resource: Resource,
  action: Action
): void {
  const role = session.role
  if (!canAccess(role, resource, action)) {
    throw new PermissionError(resource, action)
  }
}

// ═══════════════════════════════════════
// Ownership Filter — DOCTOR sees own data only
// ═══════════════════════════════════════

export function applyOwnershipFilter(
  session: SessionUser,
  baseWhere: Record<string, unknown>
): Record<string, unknown> {
  if (session.role === 'DOCTOR') {
    return {
      ...baseWhere,
      doctor: { userId: session.id },
    }
  }
  return baseWhere
}

// ═══════════════════════════════════════
// Field Access Control
// ═══════════════════════════════════════

export function getAccessibleFields(role: UserRole, resource: Resource): string[] {
  if (role === 'NURSE' && resource === 'patients') {
    return ['id', 'name', 'nameAr', 'dob', 'gender', 'phone', 'bloodType', 'allergies', 'chronicConditions']
  }
  if (role === 'NURSE' && (resource === 'invoices' || resource === 'payments')) {
    return []
  }
  if (role === 'DOCTOR' && resource === 'invoices') {
    return ['id', 'patientId', 'status', 'referenceNumber', 'total', 'createdAt']
  }
  return ['*']
}

// ═══════════════════════════════════════
// Navigation Items
// ═══════════════════════════════════════

export interface NavItem {
  key: string
  href: string
  icon: string
  resource: Resource
}

export const navItems: NavItem[] = [
  { key: 'dashboard', href: '/dashboard', icon: 'LayoutDashboard', resource: 'patients' },
  { key: 'patients', href: '/patients', icon: 'Users', resource: 'patients' },
  { key: 'appointments', href: '/appointments', icon: 'Calendar', resource: 'appointments' },
  { key: 'medicalRecords', href: '/medical-records', icon: 'FileHeart', resource: 'medical-records' },
  { key: 'billing', href: '/billing', icon: 'Receipt', resource: 'invoices' },
  { key: 'staff', href: '/staff', icon: 'UserCog', resource: 'staff' },
  { key: 'reports', href: '/reports', icon: 'BarChart3', resource: 'reports' },
  { key: 'settings', href: '/settings', icon: 'Settings', resource: 'settings' },
]

export function getNavItemsForRole(role: UserRole): NavItem[] {
  return navItems.filter(item => {
    if (item.key === 'dashboard') return true
    return canAccess(role, item.resource, 'read')
  })
}

export function getAccessibleResources(role: UserRole): Resource[] {
  const rolePermissions = permissionMatrix[role]
  if (!rolePermissions) return []
  return Object.entries(rolePermissions)
    .filter(([, actions]) => actions && actions.length > 0)
    .map(([resource]) => resource as Resource)
}
