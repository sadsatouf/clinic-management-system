'use client'

import { useEffect } from 'react'
import { AlertTriangle, RefreshCw, ArrowRight } from 'lucide-react'
import { logError } from '@/lib/logger'

export default function StaffDetailError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    logError(error)
  }, [error])

  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] gap-4 p-8" dir="rtl">
      <div className="w-16 h-16 rounded-2xl bg-red-100 flex items-center justify-center">
        <AlertTriangle className="w-8 h-8 text-red-500" />
      </div>
      <h2 className="text-xl font-semibold text-[var(--text-primary)]">فشل تحميل الملف الشخصي</h2>
      <p className="text-sm text-[var(--text-muted)] text-center max-w-md">
        لم نتمكن من تحميل بيانات الموظف. يمكنك المحاولة مرة أخرى أو العودة لقائمة الموظفين.
      </p>
      {process.env.NODE_ENV === 'development' && error.message && (
        <pre className="text-xs text-red-600 bg-red-50 p-3 rounded-lg max-w-lg overflow-auto">
          {error.message}
        </pre>
      )}
      <div className="flex gap-3 mt-2">
        <button
          onClick={reset}
          className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white gradient-primary rounded-lg hover:opacity-90 transition-all"
        >
          <RefreshCw size={16} />
          حاول مرة أخرى
        </button>
        <button
          onClick={() => window.location.href = '/dashboard/staff'}
          className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[var(--text-secondary)] border border-[var(--border)] rounded-lg hover:bg-[var(--bg-secondary)] transition-all"
        >
          <ArrowRight size={16} />
          قائمة الموظفين
        </button>
      </div>
    </div>
  )
}
