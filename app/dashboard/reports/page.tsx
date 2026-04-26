'use client'

import { useState, useRef } from 'react'
import { BarChart3, ShieldAlert } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { ReportFilters } from '@/components/reports/ReportFilters'
import { MonthlyOverviewReport } from '@/components/reports/MonthlyOverviewReport'
import { generateMonthlyReport, exportMonthlyReportPDF } from '@/app/actions/reports'
import type { MonthlyReportData } from '@/app/actions/reports'
import { toast } from 'sonner'

export default function ReportsPage() {
  const now = new Date()
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1)
  const [selectedYear, setSelectedYear] = useState(now.getFullYear())
  const [reportData, setReportData] = useState<MonthlyReportData | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [accessDenied, setAccessDenied] = useState(false)
  const reportRef = useRef<HTMLDivElement>(null)

  const handleGenerate = async () => {
    setIsLoading(true)
    setAccessDenied(false)
    const result = await generateMonthlyReport(selectedMonth, selectedYear)
    if (result.success) {
      setReportData(result.data as unknown as MonthlyReportData)
      // Smooth scroll to report
      setTimeout(() => {
        reportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 100)
    } else {
      if (result.error.includes('صلاحية') || result.error.includes('Permission')) {
        setAccessDenied(true)
      } else {
        toast.error(result.error)
      }
    }
    setIsLoading(false)
  }

  const handleDownload = async () => {
    setIsDownloading(true)
    const result = await exportMonthlyReportPDF(selectedMonth, selectedYear)
    if (result.success) {
      const data = result.data as { buffer: number[]; filename: string }
      const uint8 = new Uint8Array(data.buffer)
      const blob = new Blob([uint8], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = data.filename
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast.success('تم تحميل التقرير بنجاح')
    } else {
      toast.error(result.error)
    }
    setIsDownloading(false)
  }

  if (accessDenied) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4 animate-fade-in">
        <div className="w-16 h-16 rounded-2xl bg-red-100 flex items-center justify-center">
          <ShieldAlert size={32} className="text-red-500" />
        </div>
        <h2 className="text-lg font-bold text-[var(--text-primary)]">ليس لديك صلاحية الوصول</h2>
        <p className="text-sm text-[var(--text-muted)]">Access Denied — Admin only</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="التقارير"
        subtitle="تقارير شهرية شاملة لجميع أقسام العيادة"
      />

      {/* Filters */}
      <ReportFilters
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        onMonthChange={setSelectedMonth}
        onYearChange={setSelectedYear}
        onGenerate={handleGenerate}
        onDownload={handleDownload}
        isGenerating={isLoading}
        isDownloading={isDownloading}
        hasData={reportData !== null}
      />

      {/* Loading State */}
      {isLoading && (
        <div className="text-center py-16">
          <div className="w-12 h-12 border-4 border-[var(--primary)] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-[var(--text-secondary)]">جارٍ إنشاء التقرير...</p>
          <p className="text-xs text-[var(--text-muted)] mt-1">Generating report data...</p>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !reportData && (
        <div className="card p-16 text-center">
          <BarChart3 size={48} className="mx-auto text-[var(--text-muted)] mb-4" />
          <h3 className="text-lg font-semibold text-[var(--text-primary)]">اختر الفترة لإنشاء التقرير</h3>
          <p className="text-sm text-[var(--text-muted)] mt-2">
            حدد الشهر والسنة ثم اضغط &quot;عرض التقرير&quot; لإنشاء تقرير شامل
          </p>
        </div>
      )}

      {/* Report Content */}
      {!isLoading && reportData && (
        <div ref={reportRef}>
          <MonthlyOverviewReport data={reportData} />
        </div>
      )}
    </div>
  )
}
