'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Calendar, Star, Clock } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { SearchInput } from '@/components/shared/SearchInput'
import { EmptyState } from '@/components/shared/EmptyState'
import { AddStaffModal } from '@/components/staff/AddStaffModal'
import { cn } from '@/lib/utils'
import { getStaffList } from '@/app/actions/staff'
import { Users } from 'lucide-react'

const roleLabels: Record<string, { ar: string; color: string }> = {
  DOCTOR: { ar: 'طبيب', color: 'bg-emerald-100 text-emerald-700' },
  RECEPTIONIST: { ar: 'استقبال', color: 'bg-amber-100 text-amber-700' },
  NURSE: { ar: 'ممرض/ة', color: 'bg-pink-100 text-pink-700' },
  ADMIN: { ar: 'مدير', color: 'bg-blue-100 text-blue-700' },
  SUPER_ADMIN: { ar: 'مدير عام', color: 'bg-purple-100 text-purple-700' },
}

interface StaffMember {
  id: string
  specialization: string | null
  specializationAr: string | null
  consultationFee: number | null
  rating: number
  isOnLeave: boolean
  user: {
    id: string
    name: string
    nameAr: string
    email: string
    role: string
    avatar: string | null
    isActive: boolean
  }
  appointmentCountThisMonth?: number
}

export default function StaffPage() {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)

  useEffect(() => {
    loadStaff()
  }, [roleFilter])

  const loadStaff = async () => {
    setLoading(true)
    const result = await getStaffList({
      role: roleFilter || undefined,
      page: 1,
      pageSize: 50,
    })
    if (result.success) {
      setStaff(result.data.items as unknown as StaffMember[])
    }
    setLoading(false)
  }

  const filteredStaff = staff.filter(s => {
    if (!search) return true
    return s.user.nameAr.includes(search) || s.user.name.toLowerCase().includes(search.toLowerCase())
  })

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="الطاقم الطبي" subtitle="إدارة الأطباء والموظفين">
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white gradient-primary rounded-lg hover:opacity-90 transition-all shadow-md shadow-[var(--primary)]/20"
        >
          <Plus size={16} />
          إضافة موظف
        </button>
      </PageHeader>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex-1 min-w-[200px]">
          <SearchInput value={search} onChange={setSearch} placeholder="ابحث بالاسم..." />
        </div>
        <div className="flex gap-2">
          {[
            { key: '', label: 'الكل' },
            { key: 'DOCTOR', label: 'أطباء' },
            { key: 'RECEPTIONIST', label: 'استقبال' },
            { key: 'NURSE', label: 'تمريض' },
          ].map(f => (
            <button
              key={f.key}
              onClick={() => setRoleFilter(f.key)}
              className={cn(
                'px-3 py-1.5 text-xs font-medium rounded-lg border transition-all',
                roleFilter === f.key
                  ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                  : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Staff Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="skeleton w-14 h-14 rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton h-4 w-32" />
                  <div className="skeleton h-3 w-24" />
                </div>
              </div>
              <div className="skeleton h-3 w-full mb-2" />
              <div className="skeleton h-3 w-20" />
            </div>
          ))}
        </div>
      ) : filteredStaff.length === 0 ? (
        <EmptyState
          icon={<Users size={24} />}
          title="لا يوجد موظفون"
          message="ابدأ بإضافة أول عضو في فريقك"
          action={
            <button
              onClick={() => setModalOpen(true)}
              className="px-4 py-2 text-sm font-semibold text-white gradient-primary rounded-lg hover:opacity-90 transition-all"
            >
              إضافة موظف
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredStaff.map(member => (
            <div
              key={member.id}
              className="card p-5 hover:shadow-md transition-all cursor-pointer group"
              onClick={() => router.push(`/dashboard/staff/${member.id}`)}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-full gradient-primary flex items-center justify-center text-white text-lg font-bold flex-shrink-0 relative">
                    {member.user.nameAr.charAt(0)}
                    {member.user.isActive && (
                      <span className="absolute -bottom-0.5 -end-0.5 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--primary)] transition-colors">
                      {member.user.nameAr}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">{member.user.name}</p>
                  </div>
                </div>
                <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-semibold', roleLabels[member.user.role]?.color)}>
                  {roleLabels[member.user.role]?.ar}
                </span>
              </div>

              {member.specializationAr && (
                <p className="text-xs text-[var(--text-secondary)] mb-3">{member.specializationAr}</p>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-[var(--border-light)]">
                <div className="flex items-center gap-3">
                  {member.rating > 0 && (
                    <span className="flex items-center gap-1 text-xs text-amber-600">
                      <Star size={12} fill="currentColor" />
                      {member.rating.toFixed(1)}
                    </span>
                  )}
                  <span className="flex items-center gap-1 text-xs text-[var(--text-muted)]">
                    <Calendar size={12} />
                    {member.appointmentCountThisMonth || 0} موعد
                  </span>
                </div>
                {member.isOnLeave && (
                  <span className="flex items-center gap-1 text-[10px] font-medium text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                    <Clock size={10} />
                    إجازة
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Staff Modal */}
      <AddStaffModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        onSuccess={loadStaff}
      />
    </div>
  )
}
