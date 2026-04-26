'use client'

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, MoreHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'
import { EmptyState } from './EmptyState'

export interface Column<T> {
  key: string
  header: string
  headerAr?: string
  cell: (row: T) => React.ReactNode
  sortable?: boolean
  className?: string
}

interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  total?: number
  page?: number
  pageSize?: number
  onPageChange?: (page: number) => void
  loading?: boolean
  emptyIcon?: React.ReactNode
  emptyTitle?: string
  emptyMessage?: string
  locale?: 'ar' | 'en'
  onRowClick?: (row: T) => void
  rowKey: (row: T) => string
  actions?: (row: T) => React.ReactNode
}

export function DataTable<T>({
  columns,
  data,
  total = 0,
  page = 1,
  pageSize = 20,
  onPageChange,
  loading = false,
  emptyIcon,
  emptyTitle = 'لا توجد بيانات',
  emptyMessage,
  locale = 'ar',
  onRowClick,
  rowKey,
  actions,
}: DataTableProps<T>) {
  const totalPages = Math.ceil(total / pageSize)
  const allColumns = actions
    ? [...columns, { key: '_actions', header: locale === 'ar' ? 'إجراءات' : 'Actions', cell: actions, className: 'w-12' }]
    : columns

  if (!loading && data.length === 0) {
    return (
      <div className="card">
        <EmptyState
          icon={emptyIcon || <MoreHorizontal size={24} />}
          title={emptyTitle}
          message={emptyMessage}
        />
      </div>
    )
  }

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              {allColumns.map(col => (
                <th key={col.key} className={col.className}>
                  {locale === 'ar' && col.headerAr ? col.headerAr : col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <tr key={`skeleton-${i}`}>
                    {allColumns.map(col => (
                      <td key={col.key}>
                        <div className="skeleton h-4 w-full max-w-[150px]" />
                      </td>
                    ))}
                  </tr>
                ))
              : data.map(row => (
                  <tr
                    key={rowKey(row)}
                    onClick={() => onRowClick?.(row)}
                    className={cn(onRowClick && 'cursor-pointer')}
                  >
                    {allColumns.map(col => (
                      <td key={col.key} className={col.className}>
                        {col.cell(row)}
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && onPageChange && (
        <div className="flex items-center justify-between px-4 py-3 border-t border-[var(--border)]">
          <p className="text-xs text-[var(--text-secondary)]">
            {locale === 'ar' ? (
              <>عرض {((page - 1) * pageSize) + 1} - {Math.min(page * pageSize, total)} من {total}</>
            ) : (
              <>Showing {((page - 1) * pageSize) + 1} - {Math.min(page * pageSize, total)} of {total}</>
            )}
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => onPageChange(1)}
              disabled={page === 1}
              className="p-1.5 rounded-md hover:bg-[var(--bg-secondary)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              {locale === 'ar' ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
            </button>
            <button
              onClick={() => onPageChange(page - 1)}
              disabled={page === 1}
              className="p-1.5 rounded-md hover:bg-[var(--bg-secondary)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              {locale === 'ar' ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>

            {Array.from({ length: Math.min(5, totalPages) }).map((_, i) => {
              let pageNum: number
              if (totalPages <= 5) {
                pageNum = i + 1
              } else if (page <= 3) {
                pageNum = i + 1
              } else if (page >= totalPages - 2) {
                pageNum = totalPages - 4 + i
              } else {
                pageNum = page - 2 + i
              }

              return (
                <button
                  key={pageNum}
                  onClick={() => onPageChange(pageNum)}
                  className={cn(
                    'w-8 h-8 rounded-md text-xs font-medium transition-all',
                    page === pageNum
                      ? 'bg-[var(--primary)] text-white shadow-sm'
                      : 'hover:bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                  )}
                >
                  {pageNum}
                </button>
              )
            })}

            <button
              onClick={() => onPageChange(page + 1)}
              disabled={page === totalPages}
              className="p-1.5 rounded-md hover:bg-[var(--bg-secondary)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              {locale === 'ar' ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
            </button>
            <button
              onClick={() => onPageChange(totalPages)}
              disabled={page === totalPages}
              className="p-1.5 rounded-md hover:bg-[var(--bg-secondary)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              {locale === 'ar' ? <ChevronsLeft size={16} /> : <ChevronsRight size={16} />}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
