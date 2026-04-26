'use client'

import { cn } from '@/lib/utils'

interface LoadingSkeletonProps {
  type?: 'table' | 'card' | 'form' | 'kpi'
  rows?: number
  cols?: number
  className?: string
}

export function LoadingSkeleton({ type = 'table', rows = 5, cols = 5, className }: LoadingSkeletonProps) {
  if (type === 'kpi') {
    return (
      <div className={cn('grid grid-cols-2 lg:grid-cols-4 gap-4', className)}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="kpi-card animate-pulse">
            <div className="flex items-start justify-between">
              <div className="space-y-3 flex-1">
                <div className="skeleton h-3 w-24" />
                <div className="skeleton h-7 w-16" />
                <div className="skeleton h-3 w-28" />
              </div>
              <div className="skeleton w-10 h-10 rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (type === 'card') {
    return (
      <div className={cn('grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4', className)}>
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="card animate-pulse p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="skeleton w-12 h-12 rounded-full" />
              <div className="space-y-2 flex-1">
                <div className="skeleton h-4 w-3/4" />
                <div className="skeleton h-3 w-1/2" />
              </div>
            </div>
            <div className="space-y-2">
              <div className="skeleton h-3 w-full" />
              <div className="skeleton h-3 w-2/3" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (type === 'form') {
    return (
      <div className={cn('card p-6 space-y-6 animate-pulse', className)}>
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="space-y-2">
            <div className="skeleton h-3 w-24" />
            <div className="skeleton h-10 w-full rounded-lg" />
          </div>
        ))}
        <div className="flex gap-3 pt-4">
          <div className="skeleton h-10 w-24 rounded-lg" />
          <div className="skeleton h-10 w-32 rounded-lg" />
        </div>
      </div>
    )
  }

  // Table skeleton
  return (
    <div className={cn('card overflow-hidden animate-pulse', className)}>
      {/* Header */}
      <div className="bg-[var(--bg-secondary)] p-3 flex gap-4">
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="skeleton h-3 flex-1" />
        ))}
      </div>
      {/* Rows */}
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div key={rowIdx} className="p-3 border-b border-[var(--border-light)] flex gap-4 items-center">
          {Array.from({ length: cols }).map((_, colIdx) => (
            <div key={colIdx} className={cn(
              'skeleton h-3 flex-1',
              colIdx === 0 && 'w-8 flex-none rounded-full h-8',
              colIdx === cols - 1 && 'max-w-[80px]'
            )} />
          ))}
        </div>
      ))}
    </div>
  )
}
