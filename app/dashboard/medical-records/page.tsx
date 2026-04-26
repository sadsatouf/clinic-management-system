'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { FileHeart, Plus, Eye, Calendar } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { SearchInput } from '@/components/shared/SearchInput'
import { EmptyState } from '@/components/shared/EmptyState'
import { cn, formatDate } from '@/lib/utils'
import { searchMedicalRecords } from '@/app/actions/medical-records'

interface RecordItem {
  id: string
  chiefComplaint: string | null
  createdAt: Date
  patient: { id: string; name: string; nameAr: string }
  doctor: { id: string; user: { name: string; nameAr: string } }
  prescription: { id: string } | null
}

export default function MedicalRecordsPage() {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [records, setRecords] = useState<RecordItem[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)

  const loadRecords = useCallback(async () => {
    setLoading(true)
    const result = await searchMedicalRecords({
      query: search || undefined,
      page,
      pageSize: 20,
    })
    if (result.success) {
      setRecords(result.data.items as unknown as RecordItem[])
      setTotal(result.data.total)
    }
    setLoading(false)
  }, [search, page])

  useEffect(() => {
    const timer = setTimeout(() => loadRecords(), search ? 300 : 0)
    return () => clearTimeout(timer)
  }, [loadRecords, search])

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="السجلات الطبية" subtitle={`إجمالي ${total} سجل طبي`}>
        <button
          onClick={() => router.push('/dashboard/medical-records/new')}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white gradient-primary rounded-lg hover:opacity-90 transition-all shadow-md shadow-[var(--primary)]/20"
        >
          <Plus size={16} />
          سجل طبي جديد
        </button>
      </PageHeader>

      {/* Search */}
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <SearchInput
            value={search}
            onChange={v => { setSearch(v); setPage(1) }}
            placeholder="ابحث بالمريض أو الطبيب أو التشخيص..."
          />
        </div>
      </div>

      {/* Records List */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="card p-4 flex items-center gap-4">
              <div className="skeleton w-11 h-11 rounded-xl" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-32" />
                <div className="skeleton h-3 w-48" />
              </div>
            </div>
          ))}
        </div>
      ) : records.length === 0 ? (
        <EmptyState
          icon={<FileHeart size={24} />}
          title="لا توجد سجلات طبية"
          message={search ? 'لم يتم العثور على نتائج مطابقة' : 'ابدأ بإنشاء أول سجل طبي'}
          action={
            !search ? (
              <button
                onClick={() => router.push('/dashboard/medical-records/new')}
                className="px-4 py-2 text-sm font-semibold text-white gradient-primary rounded-lg hover:opacity-90 transition-all"
              >
                سجل طبي جديد
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {records.map(record => (
            <div
              key={record.id}
              className="card p-4 flex items-center gap-4 hover:shadow-md transition-all cursor-pointer group"
              onClick={() => router.push(`/dashboard/medical-records/${record.id}`)}
            >
              <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 flex-shrink-0">
                <FileHeart size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">{record.patient.nameAr}</p>
                  {record.prescription && (
                    <span className="px-1.5 py-0.5 bg-purple-50 text-purple-600 text-[10px] font-semibold rounded">وصفة</span>
                  )}
                </div>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">{record.chiefComplaint || '—'}</p>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
                    <Calendar size={11} />
                    {formatDate(record.createdAt, 'ar')}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">•</span>
                  <span className="text-[11px] text-[var(--text-muted)]">{record.doctor.user.nameAr}</span>
                </div>
              </div>
              <button className="opacity-0 group-hover:opacity-100 transition-opacity p-2 rounded-lg hover:bg-[var(--bg-secondary)]">
                <Eye size={16} className="text-[var(--text-muted)]" />
              </button>
            </div>
          ))}
        </div>
      )}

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
