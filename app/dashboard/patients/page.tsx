'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Users, Plus, UserPlus, Shield, Droplets, Eye, Pencil, Trash2, Calendar } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { KPICard } from '@/components/shared/KPICard'
import { SearchInput } from '@/components/shared/SearchInput'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { searchPatients, getPatientStats, deletePatient } from '@/app/actions/patients'
import { cn, formatPhone, calculateAge, bloodTypeMap, formatRelativeTime } from '@/lib/utils'
import { toast } from 'sonner'

interface PatientRow {
  id: string
  name: string
  nameAr: string
  phone: string
  gender: string | null
  dob: Date | null
  bloodType: string | null
  isActive: boolean
  lastVisit: Date | null
  insuranceCount: number
  createdAt: Date
}

export default function PatientsPage() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [loading, setLoading] = useState(true)
  const [patients, setPatients] = useState<PatientRow[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1)
  const [query, setQuery] = useState(searchParams.get('q') || '')
  const [genderFilter, setGenderFilter] = useState(searchParams.get('gender') || '')
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)

  const [stats, setStats] = useState({
    total: 0,
    newThisMonth: 0,
    activeToday: 0,
    withInsurance: 0,
  })
  const [statsLoading, setStatsLoading] = useState(true)

  const fetchPatients = useCallback(async () => {
    setLoading(true)
    const result = await searchPatients({
      query: query || undefined,
      gender: genderFilter || undefined,
      page,
      pageSize: 20,
      sortBy: 'createdAt',
      sortOrder: 'desc',
    })
    if (result.success) {
      setPatients(result.data.items as PatientRow[])
      setTotal(result.data.total)
    }
    setLoading(false)
  }, [query, genderFilter, page])

  const fetchStats = useCallback(async () => {
    setStatsLoading(true)
    const result = await getPatientStats()
    if (result.success) {
      setStats(result.data)
    }
    setStatsLoading(false)
  }, [])

  useEffect(() => { fetchPatients() }, [fetchPatients])
  useEffect(() => { fetchStats() }, [fetchStats])

  const handleDelete = async () => {
    if (!deleteTarget) return
    const result = await deletePatient(deleteTarget)
    if (result.success) {
      toast.success('تم حذف المريض بنجاح')
      fetchPatients()
      fetchStats()
    } else {
      toast.error(result.error)
    }
  }

  const columns: Column<PatientRow>[] = [
    {
      key: 'patient',
      header: 'Patient',
      headerAr: 'المريض',
      cell: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[var(--primary-light)] flex items-center justify-center text-[var(--primary)] font-bold text-sm flex-shrink-0">
            {row.nameAr.charAt(0)}
          </div>
          <div>
            <p className="text-sm font-medium text-[var(--text-primary)]">{row.nameAr}</p>
            <p className="text-xs text-[var(--text-muted)]">{row.name}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'phone',
      header: 'Phone',
      headerAr: 'الهاتف',
      cell: (row) => <span className="text-sm font-mono text-[var(--text-secondary)] dir-ltr">{formatPhone(row.phone)}</span>,
    },
    {
      key: 'age',
      header: 'Age',
      headerAr: 'العمر',
      cell: (row) => (
        <span className="text-sm text-[var(--text-secondary)]">
          {row.dob ? calculateAge(row.dob).display : '-'}
        </span>
      ),
    },
    {
      key: 'gender',
      header: 'Gender',
      headerAr: 'الجنس',
      cell: (row) => (
        <span className="text-sm text-[var(--text-secondary)]">
          {row.gender === 'MALE' ? 'ذكر' : row.gender === 'FEMALE' ? 'أنثى' : '-'}
        </span>
      ),
    },
    {
      key: 'lastVisit',
      header: 'Last Visit',
      headerAr: 'آخر زيارة',
      cell: (row) => (
        <span className="text-sm text-[var(--text-secondary)]">
          {row.lastVisit ? formatRelativeTime(row.lastVisit, 'ar') : 'لا توجد زيارات'}
        </span>
      ),
    },
    {
      key: 'insurance',
      header: 'Insurance',
      headerAr: 'التأمين',
      cell: (row) => (
        row.insuranceCount > 0
          ? <StatusBadge status="ACTIVE" size="sm" locale="ar" />
          : <span className="text-xs text-[var(--text-muted)]">-</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      headerAr: 'الحالة',
      cell: (row) => <StatusBadge status={row.isActive ? 'ACTIVE' : 'INACTIVE'} size="sm" locale="ar" />,
    },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="المرضى" subtitle={`إجمالي ${total} مريض مسجل`}>
        <Link
          href="/dashboard/patients/new"
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white gradient-primary rounded-lg hover:opacity-90 transition-all shadow-md shadow-[var(--primary)]/20"
        >
          <Plus size={16} />
          مريض جديد
        </Link>
      </PageHeader>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          label="إجمالي المرضى"
          value={stats.total}
          icon={<Users size={20} />}
          iconBg="bg-blue-50 text-blue-600"
          loading={statsLoading}
        />
        <KPICard
          label="جدد هذا الشهر"
          value={stats.newThisMonth}
          icon={<UserPlus size={20} />}
          iconBg="bg-emerald-50 text-emerald-600"
          loading={statsLoading}
        />
        <KPICard
          label="نشطون اليوم"
          value={stats.activeToday}
          icon={<Calendar size={20} />}
          iconBg="bg-amber-50 text-amber-600"
          loading={statsLoading}
        />
        <KPICard
          label="لديهم تأمين"
          value={stats.withInsurance}
          icon={<Shield size={20} />}
          iconBg="bg-purple-50 text-purple-600"
          loading={statsLoading}
        />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput
          placeholder="البحث بالاسم أو الهاتف أو رقم الهوية..."
          value={query}
          onChange={(val) => { setQuery(val); setPage(1) }}
          className="flex-1"
        />
        <select
          value={genderFilter}
          onChange={e => { setGenderFilter(e.target.value); setPage(1) }}
          className="px-3 py-2 bg-white border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
        >
          <option value="">الجنس - الكل</option>
          <option value="MALE">ذكر</option>
          <option value="FEMALE">أنثى</option>
        </select>
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        data={patients}
        total={total}
        page={page}
        pageSize={20}
        onPageChange={setPage}
        loading={loading}
        emptyIcon={<Users size={24} />}
        emptyTitle="لا يوجد مرضى"
        emptyMessage="ابدأ بإضافة مريض جديد"
        locale="ar"
        rowKey={(row) => row.id}
        onRowClick={(row) => router.push(`/dashboard/patients/${row.id}`)}
        actions={(row) => (
          <div className="flex items-center gap-1">
            <Link
              href={`/dashboard/patients/${row.id}`}
              className="p-1.5 rounded-md hover:bg-[var(--bg-secondary)] transition-colors text-[var(--text-muted)] hover:text-[var(--primary)]"
              onClick={e => e.stopPropagation()}
            >
              <Eye size={15} />
            </Link>
            <Link
              href={`/dashboard/patients/${row.id}/edit`}
              className="p-1.5 rounded-md hover:bg-[var(--bg-secondary)] transition-colors text-[var(--text-muted)] hover:text-[var(--primary)]"
              onClick={e => e.stopPropagation()}
            >
              <Pencil size={15} />
            </Link>
            <button
              onClick={e => { e.stopPropagation(); setDeleteTarget(row.id) }}
              className="p-1.5 rounded-md hover:bg-red-50 transition-colors text-[var(--text-muted)] hover:text-[var(--danger)]"
            >
              <Trash2 size={15} />
            </button>
          </div>
        )}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="حذف المريض"
        message="هل أنت متأكد من حذف هذا المريض؟ لا يمكن حذف مريض لديه مواعيد نشطة."
        confirmLabel="حذف"
        cancelLabel="إلغاء"
        destructive
      />
    </div>
  )
}
