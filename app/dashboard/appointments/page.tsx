'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Calendar, Plus, Eye, Clock } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { SearchInput } from '@/components/shared/SearchInput'
import { EmptyState } from '@/components/shared/EmptyState'
import { cn, formatDate, formatTime } from '@/lib/utils'
import { getAppointments } from '@/app/actions/appointments'

interface AppointmentItem {
  id: string
  scheduledAt: Date
  duration: number
  type: string
  status: string
  chiefComplaintAr: string | null
  patient: { id: string; name: string; nameAr: string; phone: string }
  doctor: { id: string; user: { name: string; nameAr: string } }
}

const appointmentTypes: Record<string, { labelAr: string; color: string }> = {
  CONSULTATION: { labelAr: 'استشارة', color: 'bg-blue-100 text-blue-700' },
  FOLLOW_UP: { labelAr: 'متابعة', color: 'bg-purple-100 text-purple-700' },
  PROCEDURE: { labelAr: 'إجراء', color: 'bg-amber-100 text-amber-700' },
  EMERGENCY: { labelAr: 'طوارئ', color: 'bg-red-100 text-red-700' },
  CHECKUP: { labelAr: 'فحص عام', color: 'bg-teal-100 text-teal-700' },
}

export default function AppointmentsPage() {
  const router = useRouter()
  const [view, setView] = useState<'list' | 'queue'>('list')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [appointments, setAppointments] = useState<AppointmentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)

  const loadAppointments = useCallback(async () => {
    setLoading(true)
    const result = await getAppointments({
      search: search || undefined,
      status: statusFilter || undefined,
      page,
      pageSize: 20,
    })
    if (result.success) {
      setAppointments(result.data.items as unknown as AppointmentItem[])
      setTotal(result.data.total)
    }
    setLoading(false)
  }, [search, statusFilter, page])

  useEffect(() => {
    const timer = setTimeout(() => loadAppointments(), search ? 300 : 0)
    return () => clearTimeout(timer)
  }, [loadAppointments, search])

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="المواعيد" subtitle={`إجمالي ${total} موعد`}>
        <a
          href="/dashboard/appointments/new"
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white gradient-primary rounded-lg hover:opacity-90 transition-all shadow-md shadow-[var(--primary)]/20"
        >
          <Plus size={16} />
          موعد جديد
        </a>
      </PageHeader>

      {/* View Toggle + Filters */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="flex gap-2">
          {[
            { key: 'list', label: 'القائمة' },
            { key: 'queue', label: 'طابور اليوم' },
          ].map(v => (
            <button
              key={v.key}
              onClick={() => setView(v.key as 'list' | 'queue')}
              className={cn(
                'px-4 py-2 text-sm font-medium rounded-lg transition-all',
                view === v.key
                  ? 'bg-[var(--primary)] text-white shadow-sm'
                  : 'bg-white border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'
              )}
            >
              {v.label}
            </button>
          ))}
        </div>

        <div className="flex-1 min-w-[200px]">
          <SearchInput
            value={search}
            onChange={v => { setSearch(v); setPage(1) }}
            placeholder="ابحث بالمريض أو الطبيب..."
          />
        </div>

        <div className="flex gap-2 flex-wrap">
          {[
            { key: '', label: 'الكل' },
            { key: 'PENDING', label: 'معلق' },
            { key: 'CONFIRMED', label: 'مؤكد' },
            { key: 'IN_PROGRESS', label: 'جارٍ' },
            { key: 'COMPLETED', label: 'مكتمل' },
          ].map(f => (
            <button
              key={f.key}
              onClick={() => { setStatusFilter(f.key); setPage(1) }}
              className={cn(
                'px-3 py-1.5 text-xs font-medium rounded-lg border transition-all',
                statusFilter === f.key
                  ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                  : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Appointments List */}
      <div className="card">
        {loading ? (
          <div className="p-4 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 p-3">
                <div className="skeleton w-10 h-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton h-4 w-32" />
                  <div className="skeleton h-3 w-48" />
                </div>
                <div className="skeleton h-5 w-16 rounded-full" />
              </div>
            ))}
          </div>
        ) : appointments.length === 0 ? (
          <EmptyState
            icon={<Calendar size={24} />}
            title="لا توجد مواعيد"
            message={search || statusFilter ? 'لم يتم العثور على نتائج مطابقة' : 'ابدأ بإنشاء أول موعد'}
            action={
              !search && !statusFilter ? (
                <a
                  href="/dashboard/appointments/new"
                  className="px-4 py-2 text-sm font-semibold text-white gradient-primary rounded-lg hover:opacity-90 transition-all"
                >
                  موعد جديد
                </a>
              ) : undefined
            }
          />
        ) : (
          <div className="divide-y divide-[var(--border-light)]">
            {appointments.map(apt => (
              <div
                key={apt.id}
                className="flex items-center gap-4 px-4 py-3 hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                onClick={() => router.push(`/dashboard/appointments/${apt.id}`)}
              >
                {/* Avatar */}
                <div className="w-10 h-10 rounded-full bg-[var(--primary-light)] flex items-center justify-center text-[var(--primary)] text-sm font-bold flex-shrink-0">
                  {apt.patient.nameAr.charAt(0)}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">{apt.patient.nameAr}</p>
                    <span className={cn(
                      'px-1.5 py-0.5 rounded text-[10px] font-semibold',
                      appointmentTypes[apt.type]?.color
                    )}>
                      {appointmentTypes[apt.type]?.labelAr}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
                      <Calendar size={11} />
                      {formatDate(apt.scheduledAt, 'ar')}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">•</span>
                    <span className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
                      <Clock size={11} />
                      {formatTime(apt.scheduledAt, 'ar')}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">•</span>
                    <span className="text-[11px] text-[var(--text-muted)]">{apt.doctor.user.nameAr}</span>
                    <span className="text-[11px] text-[var(--text-muted)]">•</span>
                    <span className="text-[11px] text-[var(--text-muted)]">{apt.duration} دقيقة</span>
                  </div>
                </div>

                {/* Status */}
                <StatusBadge status={apt.status} size="sm" locale="ar" />

                {/* View */}
                <button
                  onClick={e => { e.stopPropagation(); router.push(`/dashboard/appointments/${apt.id}`) }}
                  className="p-1.5 rounded-md hover:bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--primary)] transition-colors"
                >
                  <Eye size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {total > 20 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1.5 text-sm border border-[var(--border)] rounded-lg disabled:opacity-30 hover:bg-[var(--bg-secondary)]"
          >
            السابق
          </button>
          <span className="text-sm text-[var(--text-muted)]">
            صفحة {page} من {Math.ceil(total / 20)}
          </span>
          <button
            onClick={() => setPage(p => p + 1)}
            disabled={page >= Math.ceil(total / 20)}
            className="px-3 py-1.5 text-sm border border-[var(--border)] rounded-lg disabled:opacity-30 hover:bg-[var(--bg-secondary)]"
          >
            التالي
          </button>
        </div>
      )}
    </div>
  )
}
