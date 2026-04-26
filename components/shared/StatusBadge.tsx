'use client'

import { cn } from '@/lib/utils'

interface StatusBadgeProps {
  status: string
  size?: 'sm' | 'md'
  locale?: 'ar' | 'en'
}

const statusConfig: Record<string, { bg: string; text: string; dot: string; labelEn: string; labelAr: string }> = {
  // Appointment statuses
  PENDING: { bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-500', labelEn: 'Pending', labelAr: 'معلق' },
  CONFIRMED: { bg: 'bg-blue-50', text: 'text-blue-700', dot: 'bg-blue-500', labelEn: 'Confirmed', labelAr: 'مؤكد' },
  IN_PROGRESS: { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500', labelEn: 'In Progress', labelAr: 'جارٍ' },
  COMPLETED: { bg: 'bg-slate-100', text: 'text-slate-600', dot: 'bg-slate-400', labelEn: 'Completed', labelAr: 'مكتمل' },
  CANCELLED: { bg: 'bg-red-50', text: 'text-red-700', dot: 'bg-red-500', labelEn: 'Cancelled', labelAr: 'ملغي' },
  NO_SHOW: { bg: 'bg-orange-50', text: 'text-orange-700', dot: 'bg-orange-500', labelEn: 'No Show', labelAr: 'لم يحضر' },
  // Invoice statuses
  DRAFT: { bg: 'bg-gray-50', text: 'text-gray-600', dot: 'bg-gray-400', labelEn: 'Draft', labelAr: 'مسودة' },
  SENT: { bg: 'bg-blue-50', text: 'text-blue-700', dot: 'bg-blue-500', labelEn: 'Sent', labelAr: 'مرسلة' },
  PAID: { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500', labelEn: 'Paid', labelAr: 'مدفوعة' },
  OVERDUE: { bg: 'bg-red-50', text: 'text-red-700', dot: 'bg-red-500', labelEn: 'Overdue', labelAr: 'متأخرة' },
  // Generic
  ACTIVE: { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500', labelEn: 'Active', labelAr: 'نشط' },
  INACTIVE: { bg: 'bg-slate-100', text: 'text-slate-600', dot: 'bg-slate-400', labelEn: 'Inactive', labelAr: 'غير نشط' },
}

export function StatusBadge({ status, size = 'md', locale = 'ar' }: StatusBadgeProps) {
  const config = statusConfig[status] || {
    bg: 'bg-gray-50',
    text: 'text-gray-600',
    dot: 'bg-gray-400',
    labelEn: status,
    labelAr: status,
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full font-semibold',
        config.bg,
        config.text,
        size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'
      )}
    >
      <span className={cn('rounded-full', config.dot, size === 'sm' ? 'w-1.5 h-1.5' : 'w-2 h-2')} />
      {locale === 'ar' ? config.labelAr : config.labelEn}
    </span>
  )
}
