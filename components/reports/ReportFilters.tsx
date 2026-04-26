'use client'

import { Loader2, BarChart3, Download } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ReportFiltersProps {
  selectedMonth: number
  selectedYear: number
  onMonthChange: (month: number) => void
  onYearChange: (year: number) => void
  onGenerate: () => void
  onDownload: () => void
  isGenerating: boolean
  isDownloading: boolean
  hasData: boolean
}

const months = [
  { value: 1, en: 'January', ar: 'يناير' },
  { value: 2, en: 'February', ar: 'فبراير' },
  { value: 3, en: 'March', ar: 'مارس' },
  { value: 4, en: 'April', ar: 'أبريل' },
  { value: 5, en: 'May', ar: 'مايو' },
  { value: 6, en: 'June', ar: 'يونيو' },
  { value: 7, en: 'July', ar: 'يوليو' },
  { value: 8, en: 'August', ar: 'أغسطس' },
  { value: 9, en: 'September', ar: 'سبتمبر' },
  { value: 10, en: 'October', ar: 'أكتوبر' },
  { value: 11, en: 'November', ar: 'نوفمبر' },
  { value: 12, en: 'December', ar: 'ديسمبر' },
]

export function ReportFilters({
  selectedMonth, selectedYear, onMonthChange, onYearChange,
  onGenerate, onDownload, isGenerating, isDownloading, hasData,
}: ReportFiltersProps) {
  const currentYear = new Date().getFullYear()
  const years = Array.from({ length: 5 }, (_, i) => currentYear - i)

  return (
    <div className="card p-5">
      <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4">
        <div className="flex-1 flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">الشهر / Month</label>
            <select
              value={selectedMonth}
              onChange={e => onMonthChange(Number(e.target.value))}
              className="px-4 py-2.5 border border-[var(--border)] rounded-lg bg-white text-sm font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] min-w-[180px]"
            >
              {months.map(m => (
                <option key={m.value} value={m.value}>{m.ar} / {m.en}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">السنة / Year</label>
            <select
              value={selectedYear}
              onChange={e => onYearChange(Number(e.target.value))}
              className="px-4 py-2.5 border border-[var(--border)] rounded-lg bg-white text-sm font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] min-w-[120px]"
            >
              {years.map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onGenerate}
            disabled={isGenerating || isDownloading}
            className={cn(
              'flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg transition-all shadow-sm',
              'text-white gradient-primary hover:opacity-90 disabled:opacity-50'
            )}
          >
            {isGenerating ? (
              <><Loader2 size={16} className="animate-spin" /> جارٍ الإنشاء...</>
            ) : (
              <><BarChart3 size={16} /> عرض التقرير</>
            )}
          </button>

          <button
            onClick={onDownload}
            disabled={!hasData || isDownloading || isGenerating}
            className={cn(
              'flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg transition-all border',
              hasData
                ? 'border-[var(--primary)] text-[var(--primary)] hover:bg-[var(--primary-light)] disabled:opacity-50'
                : 'border-[var(--border)] text-[var(--text-muted)] cursor-not-allowed'
            )}
          >
            {isDownloading ? (
              <><Loader2 size={16} className="animate-spin" /> جارٍ التحضير...</>
            ) : (
              <><Download size={16} /> تحميل PDF</>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
