'use client'

import { useState, useEffect } from 'react'
import {
  Calendar,
  Users,
  Receipt,
  Clock,
  UserPlus,
  Activity,
} from 'lucide-react'
import { KPICard } from '@/components/shared/KPICard'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { EmptyState } from '@/components/shared/EmptyState'
import { cn, formatCurrency } from '@/lib/utils'
import { getDashboardStats, getTodayQueue, getDoctorScheduleToday } from '@/app/actions/dashboard'
import type { UserRole } from '@/types'

interface DashboardContentProps {
  user: {
    id: string
    name: string
    nameAr: string
    role: UserRole
    clinicId: string
    clinicSlug: string
  }
}

interface DashboardStats {
  todayAppointments: number
  todayAppointmentsTrend: number
  patientsSeen: number
  todayRevenue: number
  todayRevenueTrend: number
  pendingInvoices: number
  pendingInvoicesAmount: number
  newPatientsMonth: number
  doctorUtilization: number
}

interface QueueItem {
  id: string
  patientName: string
  patientNameAr: string
  doctorName: string
  doctorNameAr: string
  scheduledAt: string
  status: string
  type: string
  waitMinutes: number
}

interface DoctorScheduleItem {
  id: string
  nameAr: string
  appointments: {
    id: string
    status: string
    scheduledAt: Date
    patientNameAr: string
  }[]
}

export function DashboardContent({ user }: DashboardContentProps) {
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<DashboardStats>({
    todayAppointments: 0,
    todayAppointmentsTrend: 0,
    patientsSeen: 0,
    todayRevenue: 0,
    todayRevenueTrend: 0,
    pendingInvoices: 0,
    pendingInvoicesAmount: 0,
    newPatientsMonth: 0,
    doctorUtilization: 0,
  })
  const [queue, setQueue] = useState<QueueItem[]>([])
  const [doctorSchedules, setDoctorSchedules] = useState<DoctorScheduleItem[]>([])

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true)
      const [statsRes, queueRes, scheduleRes] = await Promise.all([
        getDashboardStats(),
        getTodayQueue(),
        getDoctorScheduleToday(),
      ])
      if (statsRes.success) setStats(statsRes.data)
      if (queueRes.success) setQueue(queueRes.data)
      if (scheduleRes.success) setDoctorSchedules(scheduleRes.data)
      setLoading(false)
    }
    loadDashboard()
  }, [])

  const appointmentTypes: Record<string, { labelAr: string; color: string }> = {
    CONSULTATION: { labelAr: 'استشارة', color: 'bg-blue-100 text-blue-700' },
    FOLLOW_UP: { labelAr: 'متابعة', color: 'bg-purple-100 text-purple-700' },
    PROCEDURE: { labelAr: 'إجراء', color: 'bg-amber-100 text-amber-700' },
    EMERGENCY: { labelAr: 'طوارئ', color: 'bg-red-100 text-red-700' },
    CHECKUP: { labelAr: 'فحص عام', color: 'bg-teal-100 text-teal-700' },
  }

  // Build time slot grid for doctor schedule
  const timeSlots = ['08', '09', '10', '11', '12', '13', '14', '15']

  function getSlotStatus(appointments: DoctorScheduleItem['appointments'], hour: string): string {
    const apt = appointments.find(a => {
      const h = new Date(a.scheduledAt).getHours().toString().padStart(2, '0')
      return h === hour
    })
    if (!apt) return 'empty'
    if (apt.status === 'IN_PROGRESS') return 'inProgress'
    if (apt.status === 'CONFIRMED') return 'confirmed'
    if (apt.status === 'COMPLETED') return 'completed'
    return 'pending'
  }

  const slotColors: Record<string, string> = {
    confirmed: 'bg-blue-400',
    inProgress: 'bg-emerald-400',
    pending: 'bg-amber-400',
    completed: 'bg-slate-300',
    empty: 'bg-[var(--bg-secondary)]',
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome */}
      <div>
        <h1 className="text-xl font-bold text-[var(--text-primary)]">
          مرحباً بعودتك، {user.nameAr} 👋
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-0.5">
          إليك ملخص يومك
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <KPICard
          label="مواعيد اليوم"
          value={stats.todayAppointments}
          trend={stats.todayAppointmentsTrend}
          trendLabel="مقارنة بالأمس"
          icon={<Calendar size={20} />}
          iconBg="bg-blue-50 text-blue-600"
          loading={loading}
        />
        <KPICard
          label="المرضى اليوم"
          value={stats.patientsSeen}
          icon={<Users size={20} />}
          iconBg="bg-emerald-50 text-emerald-600"
          loading={loading}
        />
        <KPICard
          label="إيرادات اليوم"
          value={formatCurrency(stats.todayRevenue, 'SAR', 'ar')}
          trend={stats.todayRevenueTrend}
          trendLabel="مقارنة بالأمس"
          icon={<Receipt size={20} />}
          iconBg="bg-teal-50 text-teal-600"
          loading={loading}
        />
        <KPICard
          label="فواتير معلقة"
          value={stats.pendingInvoices}
          unit={formatCurrency(stats.pendingInvoicesAmount, 'SAR', 'ar')}
          icon={<Clock size={20} />}
          iconBg="bg-amber-50 text-amber-600"
          loading={loading}
        />
        <KPICard
          label="مرضى جدد هذا الشهر"
          value={stats.newPatientsMonth}
          icon={<UserPlus size={20} />}
          iconBg="bg-purple-50 text-purple-600"
          loading={loading}
        />
        <KPICard
          label="استخدام الأطباء"
          value={`${stats.doctorUtilization}%`}
          icon={<Activity size={20} />}
          iconBg="bg-pink-50 text-pink-600"
          loading={loading}
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Doctor Schedule — 3 cols */}
        <div className="lg:col-span-3">
          <div className="card">
            <div className="card-header flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                جدول الأطباء اليوم
              </h2>
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" /> جارٍ
                </span>
                <span className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                  <span className="w-2 h-2 rounded-full bg-blue-500" /> مؤكد
                </span>
                <span className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                  <span className="w-2 h-2 rounded-full bg-amber-500" /> معلق
                </span>
              </div>
            </div>
            <div className="p-4">
              {loading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="flex items-center gap-4">
                      <div className="skeleton w-10 h-10 rounded-full" />
                      <div className="skeleton h-8 flex-1 rounded-lg" />
                    </div>
                  ))}
                </div>
              ) : doctorSchedules.length === 0 ? (
                <div className="text-center py-8 text-sm text-[var(--text-muted)]">
                  لا يوجد أطباء نشطون اليوم
                </div>
              ) : (
                <div className="space-y-3">
                  {doctorSchedules.map(doctor => (
                    <div key={doctor.id} className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                        {doctor.nameAr.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-[var(--text-primary)] mb-1">{doctor.nameAr}</p>
                        <div className="flex gap-1">
                          {timeSlots.map(hour => {
                            const status = getSlotStatus(doctor.appointments, hour)
                            return (
                              <div
                                key={hour}
                                className={cn(
                                  'h-6 flex-1 rounded-sm transition-all hover:opacity-80 cursor-pointer',
                                  slotColors[status]
                                )}
                                title={`${hour}:00 - ${status === 'empty' ? 'متاح' : status}`}
                              />
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  ))}
                  <div className="flex justify-between text-[10px] text-[var(--text-muted)] mt-1 px-[52px]">
                    <span>٨ص</span><span>٩ص</span><span>١٠ص</span><span>١١ص</span>
                    <span>١٢م</span><span>١م</span><span>٢م</span><span>٣م</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Live Queue — 2 cols */}
        <div className="lg:col-span-2">
          <div className="card h-full">
            <div className="card-header flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                الطابور المباشر
              </h2>
              <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-600">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                مباشر
              </span>
            </div>
            <div className="divide-y divide-[var(--border-light)]">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="px-4 py-3 flex items-center gap-3">
                    <div className="skeleton w-9 h-9 rounded-full" />
                    <div className="flex-1 space-y-1.5">
                      <div className="skeleton h-3 w-28" />
                      <div className="skeleton h-2.5 w-20" />
                    </div>
                    <div className="skeleton h-5 w-14 rounded-full" />
                  </div>
                ))
              ) : queue.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-[var(--text-muted)]">
                  لا توجد مواعيد نشطة اليوم
                </div>
              ) : (
                queue.map(item => (
                  <div
                    key={item.id}
                    className="px-4 py-3 flex items-center gap-3 hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-full bg-[var(--bg-secondary)] flex items-center justify-center text-xs font-bold text-[var(--text-secondary)] flex-shrink-0">
                      {item.patientNameAr.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                          {item.patientNameAr}
                        </p>
                        <span className={cn(
                          'px-1.5 py-0.5 rounded text-[9px] font-semibold',
                          appointmentTypes[item.type]?.color
                        )}>
                          {appointmentTypes[item.type]?.labelAr}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] text-[var(--text-muted)]">{item.scheduledAt}</span>
                        <span className="text-[11px] text-[var(--text-muted)]">•</span>
                        <span className="text-[11px] text-[var(--text-muted)]">{item.doctorNameAr}</span>
                        {item.waitMinutes > 0 && (
                          <>
                            <span className="text-[11px] text-[var(--text-muted)]">•</span>
                            <span className={cn(
                              'text-[11px] font-medium',
                              item.waitMinutes > 30 ? 'text-red-500' : item.waitMinutes > 15 ? 'text-amber-500' : 'text-emerald-500'
                            )}>
                              {item.waitMinutes} د انتظار
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <StatusBadge status={item.status} size="sm" locale="ar" />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row - Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Today Summary */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">ملخص اليوم</h3>
          <div className="space-y-2.5">
            {[
              { label: 'مواعيد', value: stats.todayAppointments, color: 'bg-blue-500' },
              { label: 'مرضى', value: stats.patientsSeen, color: 'bg-emerald-500' },
              { label: 'فواتير معلقة', value: stats.pendingInvoices, color: 'bg-amber-500' },
              { label: 'جدد الشهر', value: stats.newPatientsMonth, color: 'bg-purple-500' },
            ].map(s => (
              <div key={s.label} className="flex items-center gap-3">
                <span className={cn('w-2 h-2 rounded-full', s.color)} />
                <span className="text-xs text-[var(--text-secondary)] flex-1">{s.label}</span>
                <span className="text-xs font-semibold text-[var(--text-primary)]">{s.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Revenue */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">الإيرادات</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--text-secondary)]">إيرادات اليوم</span>
              <span className="text-sm font-bold text-[var(--accent)]">{formatCurrency(stats.todayRevenue, 'SAR', 'ar')}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--text-secondary)]">فواتير معلقة</span>
              <span className="text-sm font-medium text-amber-600">{formatCurrency(stats.pendingInvoicesAmount, 'SAR', 'ar')}</span>
            </div>
          </div>
        </div>

        {/* Doctor Utilization */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">استخدام الأطباء</h3>
          <div className="flex items-center justify-center py-4">
            <div className="relative w-24 h-24">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="40" fill="none" stroke="var(--bg-secondary)" strokeWidth="8" />
                <circle
                  cx="50" cy="50" r="40" fill="none"
                  stroke="var(--primary)" strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={`${stats.doctorUtilization * 2.51} 251`}
                  className="transition-all duration-1000"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-lg font-bold text-[var(--text-primary)]">{stats.doctorUtilization}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
