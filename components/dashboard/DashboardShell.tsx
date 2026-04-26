'use client'

import { useState } from 'react'
import { useAuth } from '@/lib/auth-context'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Users,
  Calendar,
  FileHeart,
  Receipt,
  UserCog,
  BarChart3,
  Settings,
  ChevronRight,
  ChevronLeft,
  Menu,
  X,
  Bell,
  LogOut,
  Globe,
  Shield,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { canAccess, type Resource } from '@/lib/permissions'
import type { UserRole } from '@/types'

interface DashboardShellProps {
  user: {
    id: string
    email: string
    name: string
    nameAr: string
    role: UserRole
    clinicId: string
    clinicSlug: string
    avatar?: string
  }
  children: React.ReactNode
}

interface NavItemDef {
  key: string
  href: string
  icon: React.ReactNode
  resource: Resource
  labelEn: string
  labelAr: string
}

const navItemDefs: NavItemDef[] = [
  { key: 'dashboard', href: '/dashboard', icon: <LayoutDashboard size={20} />, resource: 'patients', labelEn: 'Dashboard', labelAr: 'لوحة التحكم' },
  { key: 'patients', href: '/dashboard/patients', icon: <Users size={20} />, resource: 'patients', labelEn: 'Patients', labelAr: 'المرضى' },
  { key: 'appointments', href: '/dashboard/appointments', icon: <Calendar size={20} />, resource: 'appointments', labelEn: 'Appointments', labelAr: 'المواعيد' },
  { key: 'medicalRecords', href: '/dashboard/medical-records', icon: <FileHeart size={20} />, resource: 'medical-records', labelEn: 'Medical Records', labelAr: 'السجلات الطبية' },
  { key: 'billing', href: '/dashboard/billing', icon: <Receipt size={20} />, resource: 'invoices', labelEn: 'Billing', labelAr: 'الفواتير' },
  { key: 'staff', href: '/dashboard/staff', icon: <UserCog size={20} />, resource: 'staff', labelEn: 'Staff', labelAr: 'الطاقم الطبي' },
  { key: 'reports', href: '/dashboard/reports', icon: <BarChart3 size={20} />, resource: 'reports', labelEn: 'Reports', labelAr: 'التقارير' },
  { key: 'settings', href: '/dashboard/settings', icon: <Settings size={20} />, resource: 'settings', labelEn: 'Settings', labelAr: 'الإعدادات' },
]

const roleLabels: Record<UserRole, { en: string; ar: string }> = {
  SUPER_ADMIN: { en: 'Super Admin', ar: 'مدير عام' },
  ADMIN: { en: 'Admin', ar: 'مدير' },
  DOCTOR: { en: 'Doctor', ar: 'طبيب' },
  RECEPTIONIST: { en: 'Receptionist', ar: 'استقبال' },
  NURSE: { en: 'Nurse', ar: 'ممرض/ة' },
}

const roleBadgeColors: Record<UserRole, string> = {
  SUPER_ADMIN: 'bg-purple-100 text-purple-800',
  ADMIN: 'bg-blue-100 text-blue-800',
  DOCTOR: 'bg-emerald-100 text-emerald-800',
  RECEPTIONIST: 'bg-amber-100 text-amber-800',
  NURSE: 'bg-pink-100 text-pink-800',
}

export function DashboardShell({ user, children }: DashboardShellProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [locale, setLocale] = useState<'ar' | 'en'>('ar')
  const pathname = usePathname()
  const { logout } = useAuth()

  const filteredNavItems = navItemDefs.filter(item => {
    if (item.key === 'dashboard') return true
    return canAccess(user.role, item.resource, 'read')
  })

  const toggleLocale = () => {
    const newLocale = locale === 'ar' ? 'en' : 'ar'
    setLocale(newLocale)
    document.documentElement.lang = newLocale
    document.documentElement.dir = newLocale === 'ar' ? 'rtl' : 'ltr'
  }

  const isActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard'
    return pathname.startsWith(href)
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--bg)]">
      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed lg:static inset-y-0 z-50 flex flex-col bg-white border-e border-[var(--border)] transition-all duration-300 ease-in-out',
          collapsed ? 'w-[68px]' : 'w-[260px]',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
          locale === 'ar' && !mobileOpen && 'translate-x-full lg:translate-x-0',
          locale === 'ar' && mobileOpen && 'translate-x-0'
        )}
      >
        {/* Logo */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-[var(--border)]">
          {!collapsed && (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
                <Shield size={18} className="text-white" />
              </div>
              <span className="font-bold text-[var(--primary)] text-sm truncate">
                {locale === 'ar' ? 'إدارة العيادة' : 'Clinic CMS'}
              </span>
            </div>
          )}
          {collapsed && (
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center mx-auto">
              <Shield size={18} className="text-white" />
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex items-center justify-center w-7 h-7 rounded-md hover:bg-[var(--bg-secondary)] transition-colors"
          >
            {collapsed ? (
              locale === 'ar' ? <ChevronLeft size={16} /> : <ChevronRight size={16} />
            ) : (
              locale === 'ar' ? <ChevronRight size={16} /> : <ChevronLeft size={16} />
            )}
          </button>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden flex items-center justify-center w-7 h-7 rounded-md hover:bg-[var(--bg-secondary)]"
          >
            <X size={16} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 px-3">
          <ul className="space-y-1">
            {filteredNavItems.map(item => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
                    isActive(item.href)
                      ? 'bg-[var(--primary)] text-white shadow-md shadow-[var(--primary)]/20'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]',
                    collapsed && 'justify-center px-2'
                  )}
                  title={collapsed ? (locale === 'ar' ? item.labelAr : item.labelEn) : undefined}
                >
                  <span className="flex-shrink-0">{item.icon}</span>
                  {!collapsed && (
                    <span className="truncate">
                      {locale === 'ar' ? item.labelAr : item.labelEn}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* User Section */}
        <div className="border-t border-[var(--border)] p-3">
          <div className={cn(
            'flex items-center gap-3 p-2 rounded-lg',
            collapsed && 'justify-center'
          )}>
            <div className="w-9 h-9 rounded-full gradient-primary flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
              {user.nameAr?.charAt(0) || user.name?.charAt(0) || 'U'}
            </div>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {locale === 'ar' ? user.nameAr : user.name}
                </p>
                <span className={cn(
                  'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold',
                  roleBadgeColors[user.role]
                )}>
                  {locale === 'ar' ? roleLabels[user.role].ar : roleLabels[user.role].en}
                </span>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              onClick={() => logout()}
              className="flex items-center gap-2 w-full mt-2 px-3 py-2 text-sm text-[var(--danger)] hover:bg-red-50 rounded-lg transition-colors"
            >
              <LogOut size={16} />
              <span>{locale === 'ar' ? 'تسجيل الخروج' : 'Logout'}</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-b border-[var(--border)] flex items-center justify-between px-4 lg:px-6 flex-shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden flex items-center justify-center w-9 h-9 rounded-lg hover:bg-[var(--bg-secondary)] transition-colors"
            >
              <Menu size={20} />
            </button>
            {/* Breadcrumb */}
            <div className="hidden sm:flex items-center gap-1 text-sm text-[var(--text-secondary)]">
              <Link href="/dashboard" className="hover:text-[var(--primary)] transition-colors">
                {locale === 'ar' ? 'الرئيسية' : 'Home'}
              </Link>
              {pathname !== '/dashboard' && (
                <>
                  <ChevronRight size={14} className={cn(locale === 'ar' && 'rotate-180')} />
                  <span className="text-[var(--text-primary)] font-medium capitalize">
                    {pathname.split('/').pop()?.replace(/-/g, ' ')}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Language Toggle */}
            <button
              onClick={toggleLocale}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full border border-[var(--border)] hover:bg-[var(--bg-secondary)] transition-all"
            >
              <Globe size={14} />
              {locale === 'ar' ? 'EN' : 'عربي'}
            </button>

            {/* Notifications */}
            <button className="relative flex items-center justify-center w-9 h-9 rounded-lg hover:bg-[var(--bg-secondary)] transition-colors">
              <Bell size={20} className="text-[var(--text-secondary)]" />
              <span className="absolute top-1 end-1 w-2 h-2 bg-[var(--danger)] rounded-full" />
            </button>

            {/* User Avatar (mobile) */}
            <div className="w-8 h-8 rounded-full gradient-primary flex items-center justify-center text-white font-semibold text-xs lg:hidden">
              {user.nameAr?.charAt(0) || user.name?.charAt(0)}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
