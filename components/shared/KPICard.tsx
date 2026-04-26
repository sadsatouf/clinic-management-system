'use client'

import { cn } from '@/lib/utils'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface KPICardProps {
  label: string
  value: string | number
  unit?: string
  trend?: number
  trendLabel?: string
  icon: React.ReactNode
  iconBg?: string
  loading?: boolean
  onClick?: () => void
  invertTrend?: boolean
}

export function KPICard({
  label,
  value,
  unit,
  trend,
  trendLabel,
  icon,
  iconBg = 'bg-[var(--primary-light)] text-[var(--primary)]',
  loading = false,
  onClick,
  invertTrend = false,
}: KPICardProps) {
  if (loading) {
    return (
      <div className="kpi-card animate-pulse">
        <div className="flex items-start justify-between">
          <div className="space-y-3 flex-1">
            <div className="skeleton h-3 w-24" />
            <div className="skeleton h-7 w-20" />
            <div className="skeleton h-3 w-32" />
          </div>
          <div className="skeleton w-10 h-10 rounded-xl" />
        </div>
      </div>
    )
  }

  const isPositive = trend !== undefined ? (invertTrend ? trend < 0 : trend > 0) : null
  const isNegative = trend !== undefined ? (invertTrend ? trend > 0 : trend < 0) : null

  return (
    <div
      className={cn('kpi-card', onClick && 'cursor-pointer')}
      onClick={onClick}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[var(--text-secondary)] uppercase tracking-wide">
            {label}
          </p>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-[var(--text-primary)]">
              {value}
            </span>
            {unit && (
              <span className="text-sm text-[var(--text-muted)]">{unit}</span>
            )}
          </div>
          {trend !== undefined && (
            <div className="flex items-center gap-1 mt-1">
              {isPositive && <TrendingUp size={14} className="text-[var(--success)]" />}
              {isNegative && <TrendingDown size={14} className="text-[var(--danger)]" />}
              {trend === 0 && <Minus size={14} className="text-[var(--text-muted)]" />}
              <span
                className={cn(
                  'text-xs font-semibold',
                  isPositive && 'text-[var(--success)]',
                  isNegative && 'text-[var(--danger)]',
                  trend === 0 && 'text-[var(--text-muted)]'
                )}
              >
                {trend > 0 ? '+' : ''}{trend}%
              </span>
              {trendLabel && (
                <span className="text-xs text-[var(--text-muted)]">{trendLabel}</span>
              )}
            </div>
          )}
        </div>
        <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', iconBg)}>
          {icon}
        </div>
      </div>
    </div>
  )
}
