'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
  User, Calendar, Clock, Star, Mail, Phone, ArrowRight, Briefcase, Award,
  Edit3, MoreVertical, UserX, UserCheck, Trash2, CalendarOff, ChevronLeft,
  ChevronRight, Activity, FileText, DollarSign, TrendingUp, BarChart3, PieChart as PieChartIcon,
  List, CalendarDays,
} from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { PageHeader } from '@/components/shared/PageHeader'
import { KPICard } from '@/components/shared/KPICard'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EditStaffModal } from '@/components/staff/EditStaffModal'
import { WorkingHoursEditor } from '@/components/staff/WorkingHoursEditor'
import {
  getStaffProfile, getStaffAppointments, getStaffPerformance,
  toggleStaffStatus, toggleStaffLeave, deleteStaffMember,
} from '@/app/actions/staff'
import type { StaffProfile, StaffPerformance } from '@/app/actions/staff'
import { cn, formatDate, formatTime, formatRelativeTime, formatCurrency } from '@/lib/utils'
import type { WorkingHours, DaySchedule } from '@/types'
import { toast } from 'sonner'

// ═══════════════════════════════════════
// Constants
// ═══════════════════════════════════════

const roleLabels: Record<string, { ar: string; en: string; color: string }> = {
  DOCTOR:       { ar: 'طبيب',     en: 'Doctor',       color: 'bg-blue-100 text-blue-700' },
  RECEPTIONIST: { ar: 'استقبال',  en: 'Receptionist', color: 'bg-emerald-100 text-emerald-700' },
  NURSE:        { ar: 'ممرض/ة',   en: 'Nurse',        color: 'bg-purple-100 text-purple-700' },
  ADMIN:        { ar: 'مدير',     en: 'Admin',        color: 'bg-orange-100 text-orange-700' },
  SUPER_ADMIN:  { ar: 'مدير عام', en: 'Super Admin',  color: 'bg-red-100 text-red-700' },
}

const dayNames: Record<string, string> = {
  sun: 'الأحد', mon: 'الاثنين', tue: 'الثلاثاء', wed: 'الأربعاء',
  thu: 'الخميس', fri: 'الجمعة', sat: 'السبت',
}

const dayNamesEn: Record<string, string> = {
  sun: 'Sun', mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat',
}

const appointmentTypes: Record<string, { ar: string; color: string }> = {
  CONSULTATION: { ar: 'استشارة', color: '#3B82F6' },
  FOLLOW_UP:    { ar: 'متابعة', color: '#8B5CF6' },
  PROCEDURE:    { ar: 'إجراء', color: '#F59E0B' },
  EMERGENCY:    { ar: 'طوارئ', color: '#EF4444' },
  CHECKUP:      { ar: 'فحص عام', color: '#14B8A6' },
}

const PIE_COLORS = ['#3B82F6', '#8B5CF6', '#F59E0B', '#EF4444', '#14B8A6', '#EC4899']

const auditActionLabels: Record<string, string> = {
  CREATED_PATIENT: 'إنشاء ملف مريض',
  UPDATED_PATIENT: 'تحديث بيانات مريض',
  CREATED_STAFF: 'إضافة موظف',
  UPDATED_STAFF: 'تحديث بيانات موظف',
  UPDATED_WORKING_HOURS: 'تحديث ساعات العمل',
  CREATED_APPOINTMENT: 'إنشاء موعد',
  UPDATED_APPOINTMENT: 'تحديث موعد',
  CANCELLED_APPOINTMENT: 'إلغاء موعد',
  CREATED_MEDICAL_RECORD: 'إنشاء سجل طبي',
  UPDATED_MEDICAL_RECORD: 'تحديث سجل طبي',
  CREATED_INVOICE: 'إنشاء فاتورة',
  UPDATED_INVOICE: 'تحديث فاتورة',
  STAFF_ON_LEAVE: 'تسجيل إجازة',
  STAFF_RETURNED: 'إنهاء إجازة',
  ACTIVATED_STAFF: 'تفعيل حساب',
  DEACTIVATED_STAFF: 'تعطيل حساب',
}

type TabKey = 'info' | 'hours' | 'schedule' | 'performance'

interface WeekRange {
  start: Date
  end: Date
}

// ═══════════════════════════════════════
// Helper Functions
// ═══════════════════════════════════════

function getWeekRange(date: Date): WeekRange {
  const d = new Date(date)
  const day = d.getDay()
  const start = new Date(d)
  start.setDate(d.getDate() - day)
  start.setHours(0, 0, 0, 0)
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  end.setHours(23, 59, 59, 999)
  return { start, end }
}

function formatWeekLabel(range: WeekRange): string {
  const s = range.start
  const e = range.end
  const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
  return `${s.getDate()} ${months[s.getMonth()]} — ${e.getDate()} ${months[e.getMonth()]} ${e.getFullYear()}`
}

interface ScheduleAppointment {
  id: string
  scheduledAt: Date
  duration: number
  status: string
  type: string
  patient: { id: string; name: string; nameAr: string; phone: string; avatar: string | null }
}

// ═══════════════════════════════════════
// Main Component
// ═══════════════════════════════════════

export default function StaffDetailPage() {
  const params = useParams()
  const router = useRouter()
  const staffId = params.id as string

  const [staff, setStaff] = useState<StaffProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<TabKey>('info')

  // Modals
  const [editOpen, setEditOpen] = useState(false)
  const [hoursEditorOpen, setHoursEditorOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmDeactivate, setConfirmDeactivate] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false)
  const [leaveDate, setLeaveDate] = useState('')

  // Schedule tab
  const [weekRange, setWeekRange] = useState<WeekRange>(getWeekRange(new Date()))
  const [scheduleView, setScheduleView] = useState<'week' | 'list'>('list')
  const [scheduleAppointments, setScheduleAppointments] = useState<ScheduleAppointment[]>([])
  const [scheduleLoading, setScheduleLoading] = useState(false)

  // Performance tab
  const [perfData, setPerfData] = useState<StaffPerformance | null>(null)
  const [perfLoading, setPerfLoading] = useState(false)

  // ── Load Staff ──
  const loadStaff = useCallback(async () => {
    setLoading(true)
    const result = await getStaffProfile(staffId)
    if (result.success) {
      setStaff(result.data as unknown as StaffProfile)
    }
    setLoading(false)
  }, [staffId])

  useEffect(() => {
    loadStaff()
  }, [loadStaff])

  // ── Load Schedule ──
  const loadSchedule = useCallback(async () => {
    if (!staffId) return
    setScheduleLoading(true)
    const result = await getStaffAppointments(
      staffId,
      weekRange.start.toISOString(),
      weekRange.end.toISOString()
    )
    if (result.success) {
      setScheduleAppointments(result.data as unknown as ScheduleAppointment[])
    }
    setScheduleLoading(false)
  }, [staffId, weekRange])

  useEffect(() => {
    if (activeTab === 'schedule') loadSchedule()
  }, [activeTab, loadSchedule])

  // ── Load Performance ──
  const loadPerformance = useCallback(async () => {
    if (!staffId) return
    setPerfLoading(true)
    const result = await getStaffPerformance(staffId)
    if (result.success) {
      setPerfData(result.data as unknown as StaffPerformance)
    }
    setPerfLoading(false)
  }, [staffId])

  useEffect(() => {
    if (activeTab === 'performance') loadPerformance()
  }, [activeTab, loadPerformance])

  // ── Actions ──
  const handleToggleStatus = async () => {
    if (!staff) return
    const result = await toggleStaffStatus(staff.id, !staff.user.isActive)
    if (result.success) {
      toast.success(result.message || 'تم التحديث')
      loadStaff()
    } else {
      toast.error(result.error)
    }
  }

  const handleToggleLeave = async () => {
    if (!staff) return
    const { toggleStaffLeave: setLeave } = await import('@/app/actions/staff')
    const result = await setLeave(staff.id, !staff.isOnLeave, leaveDate || undefined)
    if (result.success) {
      toast.success(result.message || 'تم التحديث')
      setLeaveDialogOpen(false)
      setLeaveDate('')
      loadStaff()
    } else {
      toast.error(result.error)
    }
  }

  const handleDelete = async () => {
    if (!staff) return
    const result = await deleteStaffMember(staff.id)
    if (result.success) {
      toast.success('تم حذف الموظف')
      router.push('/dashboard/staff')
    } else {
      toast.error(result.error)
    }
  }

  const navigateWeek = (dir: number) => {
    const newStart = new Date(weekRange.start)
    newStart.setDate(newStart.getDate() + dir * 7)
    setWeekRange(getWeekRange(newStart))
  }

  // ── Loading / Empty ──
  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="skeleton h-8 w-48" />
        <div className="skeleton h-48 rounded-xl" />
        <div className="skeleton h-64 rounded-xl" />
      </div>
    )
  }

  if (!staff) {
    return (
      <div className="text-center py-20">
        <User size={48} className="mx-auto text-[var(--text-muted)] mb-4" />
        <p className="text-lg font-medium">الموظف غير موجود</p>
        <button onClick={() => router.push('/dashboard/staff')} className="mt-4 px-4 py-2 text-sm font-medium text-[var(--primary)] hover:underline">
          العودة لقائمة الموظفين
        </button>
      </div>
    )
  }

  const isDoctor = staff.user.role === 'DOCTOR'
  const noShowRate = staff.stats.appointmentsTotal > 0
    ? (staff.stats.noShowCount / staff.stats.appointmentsTotal * 100)
    : 0
  const noShowColor = noShowRate < 5 ? 'text-emerald-600' : noShowRate <= 15 ? 'text-amber-600' : 'text-red-600'

  const statusLabel = !staff.user.isActive ? 'غير نشط' : staff.isOnLeave ? 'في إجازة' : 'نشط'
  const statusColor = !staff.user.isActive ? 'bg-red-100 text-red-700' : staff.isOnLeave ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
  const statusDot = !staff.user.isActive ? 'bg-red-500' : staff.isOnLeave ? 'bg-amber-500' : 'bg-emerald-500'

  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: 'info', label: 'المعلومات الشخصية', icon: <User size={14} /> },
    { key: 'hours', label: 'ساعات العمل', icon: <Clock size={14} /> },
    { key: 'schedule', label: 'الجدول', icon: <Calendar size={14} /> },
    { key: 'performance', label: 'الأداء', icon: <TrendingUp size={14} /> },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Back */}
      <button
        onClick={() => router.push('/dashboard/staff')}
        className="flex items-center gap-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--primary)] transition-colors"
      >
        <ArrowRight size={16} className="rtl:rotate-180" />
        العودة لقائمة الموظفين
      </button>

      {/* ═══════════════════════════════════ */}
      {/* Header Card                        */}
      {/* ═══════════════════════════════════ */}
      <div className="card p-6">
        <div className="flex flex-col sm:flex-row items-start gap-5">
          {/* Avatar */}
          <div className="w-20 h-20 rounded-2xl gradient-primary flex items-center justify-center text-white text-2xl font-bold flex-shrink-0 relative">
            {staff.user.avatar ? (
              <img src={staff.user.avatar} alt="" className="w-full h-full rounded-2xl object-cover" />
            ) : (
              staff.user.nameAr.charAt(0)
            )}
            <span className={cn('absolute -bottom-1 -end-1 w-5 h-5 border-3 border-white rounded-full', statusDot)} />
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-xl font-bold text-[var(--text-primary)]">{staff.user.nameAr}</h2>
              <span className={cn('px-2.5 py-0.5 rounded-full text-xs font-semibold', roleLabels[staff.user.role]?.color)}>
                {roleLabels[staff.user.role]?.ar}
              </span>
              <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold', statusColor)}>
                <span className={cn('w-1.5 h-1.5 rounded-full', statusDot)} />
                {statusLabel}
              </span>
            </div>
            <p className="text-sm text-[var(--text-secondary)] mt-0.5">{staff.user.name}</p>
            {staff.specializationAr && (
              <p className="text-sm text-[var(--accent)] font-medium mt-1">🩺 {staff.specializationAr} · {staff.specialization}</p>
            )}
            <div className="flex items-center gap-4 mt-3 flex-wrap">
              <span className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <Mail size={13} /> {staff.user.email}
              </span>
              {staff.user.phone && (
                <span className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                  <Phone size={13} /> {staff.user.phone}
                </span>
              )}
              {isDoctor && staff.totalRatings > 0 && (
                <span className="flex items-center gap-1 text-xs text-amber-600">
                  <Star size={13} fill="currentColor" />
                  {staff.rating.toFixed(1)} ({staff.totalRatings} تقييم)
                </span>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => setEditOpen(true)}
              className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white gradient-primary rounded-lg hover:opacity-90 transition-all shadow-md shadow-[var(--primary)]/20"
            >
              <Edit3 size={14} />
              تعديل
            </button>

            {/* Dropdown Menu */}
            <div className="relative">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="p-2 rounded-lg border border-[var(--border)] hover:bg-[var(--bg-secondary)] transition-colors text-[var(--text-secondary)]"
              >
                <MoreVertical size={16} />
              </button>

              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                  <div className="absolute start-0 top-full mt-1 w-56 bg-white rounded-xl shadow-xl border border-[var(--border)] z-50 py-1 animate-fade-in">
                    <button
                      onClick={() => { setMenuOpen(false); setConfirmDeactivate(true) }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-[var(--bg-secondary)] transition-colors text-start"
                    >
                      {staff.user.isActive ? <UserX size={15} className="text-amber-600" /> : <UserCheck size={15} className="text-emerald-600" />}
                      <span>{staff.user.isActive ? 'تعطيل الحساب' : 'تفعيل الحساب'}</span>
                    </button>
                    <button
                      onClick={() => {
                        setMenuOpen(false)
                        if (staff.isOnLeave) {
                          handleToggleLeave()
                        } else {
                          setLeaveDialogOpen(true)
                        }
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-[var(--bg-secondary)] transition-colors text-start"
                    >
                      <CalendarOff size={15} className="text-blue-600" />
                      <span>{staff.isOnLeave ? 'إنهاء الإجازة' : 'تسجيل إجازة'}</span>
                    </button>
                    <div className="border-t border-[var(--border-light)] my-1" />
                    <button
                      onClick={() => { setMenuOpen(false); setConfirmDelete(true) }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-red-50 text-red-600 transition-colors text-start"
                    >
                      <Trash2 size={15} />
                      <span>حذف الموظف نهائياً</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════ */}
      {/* Stats Row                           */}
      {/* ═══════════════════════════════════ */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 overflow-x-auto">
        <KPICard
          label="مواعيد الشهر"
          value={staff.stats.appointmentsThisMonth}
          icon={<Calendar size={20} />}
          iconBg="bg-blue-50 text-blue-600"
        />
        <KPICard
          label="المكتملة"
          value={staff.stats.completedTotal}
          icon={<Award size={20} />}
          iconBg="bg-emerald-50 text-emerald-600"
        />
        <KPICard
          label="نسبة عدم الحضور"
          value={`${noShowRate.toFixed(1)}%`}
          icon={<Activity size={20} />}
          iconBg={cn(
            noShowRate < 5 ? 'bg-emerald-50 text-emerald-600' :
            noShowRate <= 15 ? 'bg-amber-50 text-amber-600' :
            'bg-red-50 text-red-600'
          )}
        />
        {isDoctor && (
          <KPICard
            label="السجلات الطبية"
            value={staff.stats.medicalRecordsTotal}
            icon={<FileText size={20} />}
            iconBg="bg-purple-50 text-purple-600"
          />
        )}
        {isDoctor && (
          <KPICard
            label="رسوم الاستشارة"
            value={staff.consultationFee ? formatCurrency(staff.consultationFee, staff.currency) : '—'}
            icon={<DollarSign size={20} />}
            iconBg="bg-amber-50 text-amber-600"
          />
        )}
        <KPICard
          label="سنوات الخبرة"
          value={staff.yearsOfExperience ? `${staff.yearsOfExperience} سنة` : '—'}
          icon={<Briefcase size={20} />}
          iconBg="bg-slate-100 text-slate-600"
        />
      </div>

      {/* ═══════════════════════════════════ */}
      {/* Tabs                                */}
      {/* ═══════════════════════════════════ */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all whitespace-nowrap',
              activeTab === tab.key
                ? 'bg-[var(--primary)] text-white shadow-sm'
                : 'bg-white border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'
            )}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* ═══════════════════════════════════ */}
      {/* Tab Content                         */}
      {/* ═══════════════════════════════════ */}

      {/* Tab 1 — Personal Info */}
      {activeTab === 'info' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Personal Details */}
          <div className="card">
            <div className="card-header flex items-center justify-between">
              <h3 className="text-sm font-semibold">المعلومات الشخصية</h3>
            </div>
            <div className="card-body space-y-4">
              <InfoRow label="الاسم الكامل (EN)" value={staff.user.name} />
              <InfoRow label="الاسم الكامل (عربي)" value={staff.user.nameAr} />
              <InfoRow label="البريد الإلكتروني" value={staff.user.email} dir="ltr" />
              <InfoRow label="رقم الهاتف" value={staff.user.phone || '—'} dir="ltr" />
              <InfoRow label="الدور" value={roleLabels[staff.user.role]?.ar || staff.user.role} />
              <InfoRow label="حالة الحساب">
                <span className={cn('inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold', statusColor)}>
                  <span className={cn('w-1.5 h-1.5 rounded-full', statusDot)} />
                  {statusLabel}
                </span>
              </InfoRow>
              <InfoRow
                label="آخر تسجيل دخول"
                value={staff.user.lastLoginAt ? formatRelativeTime(staff.user.lastLoginAt) : '—'}
              />
              <InfoRow
                label="تاريخ الانضمام"
                value={formatDate(staff.user.createdAt, 'ar')}
              />
            </div>
          </div>

          {/* Professional Details (DOCTOR only) */}
          {isDoctor && (
            <div className="card">
              <div className="card-header flex items-center justify-between">
                <h3 className="text-sm font-semibold">المعلومات المهنية</h3>
              </div>
              <div className="card-body space-y-4">
                <InfoRow label="التخصص (EN)" value={staff.specialization || '—'} dir="ltr" />
                <InfoRow label="التخصص (عربي)" value={staff.specializationAr || '—'} />
                <InfoRow label="سنوات الخبرة" value={staff.yearsOfExperience ? `${staff.yearsOfExperience} سنة` : '—'} />
                <InfoRow label="رسوم الاستشارة" value={staff.consultationFee ? formatCurrency(staff.consultationFee, staff.currency) : 'غير محدد'} />
                {staff.bio && (
                  <div>
                    <p className="text-[11px] text-[var(--text-muted)] mb-1">Bio (EN)</p>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed" dir="ltr">{staff.bio}</p>
                  </div>
                )}
                {staff.bioAr && (
                  <div>
                    <p className="text-[11px] text-[var(--text-muted)] mb-1">نبذة تعريفية</p>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{staff.bioAr}</p>
                  </div>
                )}
                {!staff.bio && !staff.bioAr && (
                  <p className="text-sm text-[var(--text-muted)]">لا توجد نبذة تعريفية</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2 — Working Hours */}
      {activeTab === 'hours' && (
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h3 className="text-sm font-semibold">ساعات العمل</h3>
            <button
              onClick={() => setHoursEditorOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-[var(--primary)] border border-[var(--primary)] rounded-lg hover:bg-[var(--primary-light)] transition-all"
            >
              <Edit3 size={12} />
              {staff.workingHours ? 'تعديل' : 'إعداد ساعات العمل'}
            </button>
          </div>
          <div className="card-body">
            {staff.workingHours ? (
              <div className="overflow-x-auto">
                <table className="data-table w-full">
                  <thead>
                    <tr>
                      <th>اليوم</th>
                      <th>الحالة</th>
                      <th>من</th>
                      <th>إلى</th>
                      <th>الاستراحات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(Object.entries(dayNames) as [string, string][]).map(([key, label]) => {
                      const day = (staff.workingHours as unknown as Record<string, DaySchedule>)?.[key]
                      return (
                        <tr key={key}>
                          <td className="font-medium">{label}</td>
                          <td>
                            {day?.isOpen ? (
                              <span className="inline-flex items-center gap-1 text-emerald-600">
                                <span className="w-2 h-2 rounded-full bg-emerald-500" /> مفتوح
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-red-500">
                                <span className="w-2 h-2 rounded-full bg-red-400" /> مغلق
                              </span>
                            )}
                          </td>
                          <td>
                            {day?.isOpen ? (
                              <span className="font-mono text-xs px-2 py-1 bg-emerald-50 text-emerald-700 rounded">{day.start}</span>
                            ) : '—'}
                          </td>
                          <td>
                            {day?.isOpen ? (
                              <span className="font-mono text-xs px-2 py-1 bg-emerald-50 text-emerald-700 rounded">{day.end}</span>
                            ) : '—'}
                          </td>
                          <td>
                            {day?.isOpen && day.breaks?.length > 0
                              ? day.breaks.map((b, i) => (
                                  <span key={i} className="text-xs text-[var(--text-muted)]">
                                    {b.start}–{b.end}{i < day.breaks.length - 1 ? '، ' : ''}
                                  </span>
                                ))
                              : <span className="text-xs text-[var(--text-muted)]">—</span>
                            }
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-10">
                <Clock size={40} className="mx-auto text-[var(--text-muted)] mb-3" />
                <p className="text-sm font-medium text-[var(--text-secondary)] mb-1">لم يتم تكوين ساعات العمل</p>
                <p className="text-xs text-[var(--text-muted)] mb-4">Working hours not configured</p>
                <button
                  onClick={() => setHoursEditorOpen(true)}
                  className="px-4 py-2 text-sm font-semibold text-white gradient-primary rounded-lg hover:opacity-90 transition-all"
                >
                  إعداد ساعات العمل
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3 — Schedule */}
      {activeTab === 'schedule' && (
        <div className="card">
          <div className="card-header flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">جدول المواعيد</h3>
            <div className="flex items-center gap-3">
              {/* View toggle */}
              <div className="flex border border-[var(--border)] rounded-lg overflow-hidden">
                <button
                  onClick={() => setScheduleView('list')}
                  className={cn('px-3 py-1.5 text-xs font-medium transition-colors', scheduleView === 'list' ? 'bg-[var(--primary)] text-white' : 'bg-white text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]')}
                >
                  <List size={14} />
                </button>
                <button
                  onClick={() => setScheduleView('week')}
                  className={cn('px-3 py-1.5 text-xs font-medium transition-colors', scheduleView === 'week' ? 'bg-[var(--primary)] text-white' : 'bg-white text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]')}
                >
                  <CalendarDays size={14} />
                </button>
              </div>

              {/* Week navigation */}
              <div className="flex items-center gap-2">
                <button onClick={() => navigateWeek(-1)} className="p-1.5 rounded-md hover:bg-[var(--bg-secondary)] text-[var(--text-muted)]">
                  <ChevronRight size={16} />
                </button>
                <span className="text-xs font-medium text-[var(--text-secondary)] min-w-[180px] text-center">
                  {formatWeekLabel(weekRange)}
                </span>
                <button onClick={() => navigateWeek(1)} className="p-1.5 rounded-md hover:bg-[var(--bg-secondary)] text-[var(--text-muted)]">
                  <ChevronLeft size={16} />
                </button>
              </div>
              <button
                onClick={() => setWeekRange(getWeekRange(new Date()))}
                className="px-3 py-1.5 text-xs font-medium border border-[var(--border)] rounded-lg hover:bg-[var(--bg-secondary)] transition-colors"
              >
                اليوم
              </button>
            </div>
          </div>
          <div className="card-body">
            {scheduleLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-4 p-3">
                    <div className="skeleton w-10 h-10 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <div className="skeleton h-4 w-36" />
                      <div className="skeleton h-3 w-48" />
                    </div>
                    <div className="skeleton h-5 w-16 rounded-full" />
                  </div>
                ))}
              </div>
            ) : scheduleAppointments.length === 0 ? (
              <div className="text-center py-10">
                <Calendar size={40} className="mx-auto text-[var(--text-muted)] mb-3" />
                <p className="text-sm font-medium text-[var(--text-secondary)]">لا توجد مواعيد هذا الأسبوع</p>
                <p className="text-xs text-[var(--text-muted)] mt-1">No appointments this week</p>
              </div>
            ) : scheduleView === 'list' ? (
              /* List View */
              <div className="overflow-x-auto">
                <table className="data-table w-full">
                  <thead>
                    <tr>
                      <th>التاريخ</th>
                      <th>الوقت</th>
                      <th>المريض</th>
                      <th>النوع</th>
                      <th>الحالة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scheduleAppointments.map(apt => (
                      <tr
                        key={apt.id}
                        className="cursor-pointer"
                        onClick={() => router.push(`/dashboard/appointments/${apt.id}`)}
                      >
                        <td className="text-xs">{formatDate(apt.scheduledAt, 'ar')}</td>
                        <td className="text-xs font-mono">{formatTime(apt.scheduledAt, 'ar')}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-[var(--primary-light)] flex items-center justify-center text-[var(--primary)] text-[10px] font-bold">
                              {apt.patient.nameAr.charAt(0)}
                            </div>
                            <span className="text-sm">{apt.patient.nameAr}</span>
                          </div>
                        </td>
                        <td>
                          <span className="text-xs">{appointmentTypes[apt.type]?.ar || apt.type}</span>
                        </td>
                        <td><StatusBadge status={apt.status} size="sm" locale="ar" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              /* Week View */
              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: 7 }).map((_, dayIndex) => {
                  const dayDate = new Date(weekRange.start)
                  dayDate.setDate(dayDate.getDate() + dayIndex)
                  const dayKey = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][dayDate.getDay()]
                  const isToday = new Date().toDateString() === dayDate.toDateString()
                  const dayAppts = scheduleAppointments.filter(a => {
                    const aDate = new Date(a.scheduledAt)
                    return aDate.toDateString() === dayDate.toDateString()
                  })

                  return (
                    <div key={dayIndex} className={cn('border rounded-lg p-2 min-h-[140px]', isToday ? 'border-[var(--primary)] bg-[var(--primary-light)]/30' : 'border-[var(--border-light)]')}>
                      <div className="text-center mb-2">
                        <p className="text-[10px] text-[var(--text-muted)]">{dayNamesEn[dayKey]}</p>
                        <p className={cn('text-sm font-bold', isToday ? 'text-[var(--primary)]' : 'text-[var(--text-primary)]')}>
                          {dayDate.getDate()}
                        </p>
                      </div>
                      <div className="space-y-1">
                        {dayAppts.map(apt => (
                          <div
                            key={apt.id}
                            className="px-1.5 py-1 rounded text-[9px] truncate cursor-pointer hover:opacity-80 transition-opacity"
                            style={{ backgroundColor: `${appointmentTypes[apt.type]?.color || '#94A3B8'}20`, color: appointmentTypes[apt.type]?.color || '#94A3B8' }}
                            onClick={() => router.push(`/dashboard/appointments/${apt.id}`)}
                            title={`${apt.patient.nameAr} — ${formatTime(apt.scheduledAt, 'ar')}`}
                          >
                            <span className="font-medium">{formatTime(apt.scheduledAt, 'ar')}</span>
                            <span className="block truncate">{apt.patient.nameAr}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 4 — Performance */}
      {activeTab === 'performance' && (
        <div className="space-y-6">
          {perfLoading ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card p-6"><div className="skeleton h-64 rounded-lg" /></div>
              <div className="card p-6"><div className="skeleton h-64 rounded-lg" /></div>
            </div>
          ) : perfData && (perfData.monthlyData.length > 0 || perfData.typeBreakdown.length > 0) ? (
            <>
              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Monthly Bar Chart */}
                <div className="card p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <BarChart3 size={16} className="text-[var(--primary)]" />
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">المواعيد الشهرية</h3>
                  </div>
                  {perfData.monthlyData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={perfData.monthlyData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-light)" />
                        <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                        <Legend wrapperStyle={{ fontSize: 10, paddingTop: 8 }} />
                        <Bar dataKey="completed" name="مكتمل" fill="#16A34A" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="cancelled" name="ملغي" fill="#DC2626" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="noShow" name="لم يحضر" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <EmptyChart />
                  )}
                </div>

                {/* Pie Chart - Appointment Types */}
                <div className="card p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <PieChartIcon size={16} className="text-[var(--primary)]" />
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">أنواع المواعيد</h3>
                  </div>
                  {perfData.typeBreakdown.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie
                          data={perfData.typeBreakdown.map(t => ({ ...t, name: appointmentTypes[t.type]?.ar || t.type }))}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={3}
                          dataKey="count"
                          nameKey="name"
                        >
                          {perfData.typeBreakdown.map((_, i) => (
                            <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                        <Legend wrapperStyle={{ fontSize: 10, paddingTop: 8 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <EmptyChart />
                  )}
                </div>
              </div>

              {/* Recent Activity */}
              {perfData.recentActivity.length > 0 && (
                <div className="card">
                  <div className="card-header">
                    <h3 className="text-sm font-semibold flex items-center gap-2">
                      <Activity size={14} className="text-[var(--primary)]" />
                      النشاط الأخير
                    </h3>
                  </div>
                  <div className="card-body">
                    <div className="space-y-3">
                      {perfData.recentActivity.map(entry => (
                        <div key={entry.id} className="flex items-start gap-3 py-2 border-b border-[var(--border-light)] last:border-0">
                          <div className="w-8 h-8 rounded-full bg-[var(--primary-light)] flex items-center justify-center text-[var(--primary)] flex-shrink-0 mt-0.5">
                            <Activity size={14} />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm text-[var(--text-primary)]">
                              {auditActionLabels[entry.action] || entry.action}
                            </p>
                            <p className="text-[10px] text-[var(--text-muted)] mt-0.5">
                              {entry.entity} · {formatRelativeTime(entry.createdAt)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="card">
              <div className="text-center py-16">
                <BarChart3 size={48} className="mx-auto text-[var(--text-muted)] mb-4" />
                <p className="text-lg font-medium text-[var(--text-secondary)]">لا توجد بيانات بعد</p>
                <p className="text-sm text-[var(--text-muted)] mt-1">No performance data yet</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════ */}
      {/* Modals & Dialogs                    */}
      {/* ═══════════════════════════════════ */}

      {/* Edit Modal */}
      {staff && (
        <EditStaffModal
          staff={staff}
          open={editOpen}
          onOpenChange={setEditOpen}
          onSuccess={loadStaff}
        />
      )}

      {/* Working Hours Editor */}
      <WorkingHoursEditor
        staffId={staff.id}
        initialHours={staff.workingHours}
        open={hoursEditorOpen}
        onOpenChange={setHoursEditorOpen}
        onSuccess={loadStaff}
      />

      {/* Confirm Deactivate */}
      <ConfirmDialog
        open={confirmDeactivate}
        onClose={() => setConfirmDeactivate(false)}
        onConfirm={handleToggleStatus}
        title={staff.user.isActive ? 'تعطيل الحساب' : 'تفعيل الحساب'}
        message={staff.user.isActive
          ? 'هل أنت متأكد من تعطيل هذا الحساب؟ لن يتمكن الموظف من تسجيل الدخول.'
          : 'هل تريد إعادة تفعيل هذا الحساب؟'
        }
        confirmLabel={staff.user.isActive ? 'تعطيل' : 'تفعيل'}
        destructive={staff.user.isActive}
      />

      {/* Confirm Delete */}
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        title="حذف الموظف نهائياً"
        message="هل أنت متأكد من حذف هذا الموظف؟ هذا الإجراء لا يمكن التراجع عنه."
        confirmLabel="حذف نهائياً"
        destructive
      />

      {/* Leave Dialog */}
      {leaveDialogOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setLeaveDialogOpen(false)} />
          <div className="relative bg-white rounded-xl shadow-xl max-w-sm w-full p-6 animate-fade-in" dir="rtl">
            <h3 className="text-base font-semibold text-[var(--text-primary)] mb-3">تسجيل إجازة</h3>
            <p className="text-sm text-[var(--text-secondary)] mb-4">حدد تاريخ العودة من الإجازة (اختياري)</p>
            <input
              type="date"
              value={leaveDate}
              onChange={e => setLeaveDate(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
              className="w-full px-3 py-2.5 border border-[var(--border)] rounded-lg text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              dir="ltr"
            />
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setLeaveDialogOpen(false)}
                className="px-4 py-2 text-sm font-medium text-[var(--text-secondary)] border border-[var(--border)] rounded-lg hover:bg-[var(--bg-secondary)]"
              >
                إلغاء
              </button>
              <button
                onClick={handleToggleLeave}
                className="px-4 py-2 text-sm font-semibold text-white bg-[var(--primary)] rounded-lg hover:bg-[var(--primary-hover)]"
              >
                تسجيل الإجازة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ═══════════════════════════════════════
// Sub-Components
// ═══════════════════════════════════════

function InfoRow({ label, value, dir, children }: { label: string; value?: string; dir?: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-4 py-1.5 border-b border-[var(--border-light)] last:border-0">
      <span className="text-xs text-[var(--text-muted)] w-36 flex-shrink-0 pt-0.5">{label}</span>
      {children || (
        <span className="text-sm text-[var(--text-primary)] font-medium" dir={dir}>{value}</span>
      )}
    </div>
  )
}

function EmptyChart() {
  return (
    <div className="flex items-center justify-center h-[280px]">
      <div className="text-center">
        <BarChart3 size={32} className="mx-auto text-[var(--text-muted)] mb-2" />
        <p className="text-xs text-[var(--text-muted)]">لا توجد بيانات</p>
      </div>
    </div>
  )
}
