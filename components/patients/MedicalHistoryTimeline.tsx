'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  Calendar, FileText, Pill, Receipt, Activity, ChevronDown
} from 'lucide-react'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { getPatientTimeline } from '@/app/actions/patients'
import type { TimelineEvent } from '@/types'
import { cn, formatDate, formatRelativeTime } from '@/lib/utils'

// ═══════════════════════════════════════
// Types
// ═══════════════════════════════════════

interface MedicalHistoryTimelineProps {
  patientId: string
}

type FilterKey = 'all' | 'visits' | 'records' | 'prescriptions'

const filters: { key: FilterKey; label: string; icon: React.ReactNode }[] = [
  { key: 'all', label: 'الكل', icon: <Activity size={13} /> },
  { key: 'visits', label: 'الزيارات', icon: <Calendar size={13} /> },
  { key: 'records', label: 'السجلات', icon: <FileText size={13} /> },
  { key: 'prescriptions', label: 'الوصفات', icon: <Pill size={13} /> },
]

const eventTypeConfig: Record<string, { dotColor: string; bgColor: string; icon: React.ReactNode }> = {
  APPOINTMENT: { dotColor: 'bg-blue-500', bgColor: 'bg-blue-50', icon: <Calendar size={14} className="text-blue-600" /> },
  MEDICAL_RECORD: { dotColor: 'bg-purple-500', bgColor: 'bg-purple-50', icon: <FileText size={14} className="text-purple-600" /> },
  NOTE: { dotColor: 'bg-orange-500', bgColor: 'bg-orange-50', icon: <Pill size={14} className="text-orange-600" /> },
  INVOICE: { dotColor: 'bg-emerald-500', bgColor: 'bg-emerald-50', icon: <Receipt size={14} className="text-emerald-600" /> },
}

// ═══════════════════════════════════════
// Component
// ═══════════════════════════════════════

export function MedicalHistoryTimeline({ patientId }: MedicalHistoryTimelineProps) {
  const router = useRouter()
  const [events, setEvents] = useState<TimelineEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<FilterKey>('all')
  const [showCount, setShowCount] = useState(20)

  const loadEvents = useCallback(async () => {
    setLoading(true)
    const result = await getPatientTimeline(patientId, filter)
    if (result.success) {
      setEvents(result.data)
    }
    setLoading(false)
  }, [patientId, filter])

  useEffect(() => {
    loadEvents()
    setShowCount(20)
  }, [loadEvents])

  const visibleEvents = events.slice(0, showCount)

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        {filters.map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-all',
              filter === f.key
                ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                : 'bg-white border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'
            )}
          >
            {f.icon} {f.label}
          </button>
        ))}
      </div>

      {/* Timeline */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex gap-4 animate-pulse">
              <div className="skeleton w-6 h-6 rounded-full flex-shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-48" />
                <div className="skeleton h-3 w-72" />
              </div>
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="text-center py-12">
          <Activity size={40} className="mx-auto text-[var(--text-muted)] mb-3" />
          <p className="text-sm font-medium text-[var(--text-secondary)]">لا يوجد تاريخ طبي بعد</p>
          <p className="text-xs text-[var(--text-muted)] mt-1">No medical history yet</p>
        </div>
      ) : (
        <div className="relative">
          {/* Vertical line */}
          <div className="absolute start-[11px] top-3 bottom-3 w-0.5 bg-[var(--border-light)]" />

          <div className="space-y-1">
            {visibleEvents.map((event, index) => {
              const config = eventTypeConfig[event.type] || eventTypeConfig.APPOINTMENT
              return (
                <div
                  key={`${event.type}-${event.id}-${index}`}
                  onClick={() => router.push(event.link)}
                  className="relative flex items-start gap-4 p-3 rounded-xl cursor-pointer hover:bg-[var(--surface-hover)] transition-all group"
                >
                  {/* Dot */}
                  <div className={cn('w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 z-10 border-2 border-white', config.bgColor)}>
                    {config.icon}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-[var(--text-primary)] group-hover:text-[var(--primary)] transition-colors truncate">
                        {event.titleAr}
                      </p>
                      {event.status && (
                        <StatusBadge status={event.status} size="sm" locale="ar" />
                      )}
                    </div>
                    {event.description && (
                      <p className="text-xs text-[var(--text-muted)] mt-0.5 line-clamp-2">{event.description}</p>
                    )}
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-[10px] text-[var(--text-muted)]">
                        {formatDate(event.date, 'ar')}
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)]">
                        {formatRelativeTime(event.date)}
                      </span>
                      {event.doctorName && (
                        <span className="text-[10px] text-[var(--text-muted)]">
                          🩺 {event.doctorName}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Load More */}
          {events.length > showCount && (
            <div className="text-center pt-4">
              <button
                onClick={() => setShowCount(prev => prev + 20)}
                className="flex items-center gap-2 mx-auto px-4 py-2 text-xs font-medium text-[var(--primary)] border border-[var(--primary)] rounded-lg hover:bg-[var(--primary-light)] transition-all"
              >
                <ChevronDown size={14} />
                عرض المزيد ({events.length - showCount} متبقي)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
