'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, TrendingUp, Clock, AlertCircle, DollarSign } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { KPICard } from '@/components/shared/KPICard'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { SearchInput } from '@/components/shared/SearchInput'
import { EmptyState } from '@/components/shared/EmptyState'
import { cn, formatCurrency, formatDate } from '@/lib/utils'
import { getBillingStats, getRecentInvoices } from '@/app/actions/dashboard'

interface InvoiceItem {
  id: string
  referenceNumber: string
  status: string
  total: number
  createdAt: Date
  patient: { nameAr: string }
}

export default function BillingPage() {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [activeTab, setActiveTab] = useState<'overview' | 'invoices'>('overview')
  const [loading, setLoading] = useState(true)

  const [stats, setStats] = useState({
    todayRevenue: 0,
    todayTrend: 0,
    weekRevenue: 0,
    monthRevenue: 0,
    monthTrend: 0,
    outstanding: 0,
    overdueCount: 0,
  })

  const [invoices, setInvoices] = useState<InvoiceItem[]>([])

  useEffect(() => {
    async function load() {
      setLoading(true)
      const [statsRes, invRes] = await Promise.all([
        getBillingStats(),
        getRecentInvoices({ limit: 20 }),
      ])
      if (statsRes.success) setStats(statsRes.data)
      if (invRes.success) setInvoices(invRes.data as unknown as InvoiceItem[])
      setLoading(false)
    }
    load()
  }, [])

  const filteredInvoices = invoices.filter(inv => {
    if (!search) return true
    return inv.referenceNumber.toLowerCase().includes(search.toLowerCase()) ||
           inv.patient.nameAr.includes(search)
  })

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="الفواتير والمدفوعات" subtitle="إدارة الفواتير والإيرادات">
        <button
          onClick={() => router.push('/dashboard/billing/invoices/new')}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white gradient-primary rounded-lg hover:opacity-90 transition-all shadow-md shadow-[var(--primary)]/20"
        >
          <Plus size={16} />
          فاتورة جديدة
        </button>
      </PageHeader>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          label="إيرادات اليوم"
          value={formatCurrency(stats.todayRevenue, 'SAR', 'ar')}
          trend={stats.todayTrend}
          trendLabel="مقارنة بالأمس"
          icon={<DollarSign size={20} />}
          iconBg="bg-emerald-50 text-emerald-600"
          loading={loading}
        />
        <KPICard
          label="إيرادات الشهر"
          value={formatCurrency(stats.monthRevenue, 'SAR', 'ar')}
          trend={stats.monthTrend}
          trendLabel="مقارنة بالشهر الماضي"
          icon={<TrendingUp size={20} />}
          iconBg="bg-blue-50 text-blue-600"
          loading={loading}
        />
        <KPICard
          label="مبالغ معلقة"
          value={formatCurrency(stats.outstanding, 'SAR', 'ar')}
          icon={<Clock size={20} />}
          iconBg="bg-amber-50 text-amber-600"
          loading={loading}
        />
        <KPICard
          label="فواتير متأخرة"
          value={stats.overdueCount}
          icon={<AlertCircle size={20} />}
          iconBg="bg-red-50 text-red-600"
          loading={loading}
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {[
          { key: 'overview', label: 'نظرة عامة' },
          { key: 'invoices', label: 'الفواتير' },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as 'overview' | 'invoices')}
            className={cn(
              'px-4 py-2 text-sm font-medium rounded-lg transition-all',
              activeTab === tab.key
                ? 'bg-[var(--primary)] text-white shadow-sm'
                : 'bg-white border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Revenue Summary */}
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-4">ملخص الإيرادات</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[var(--text-secondary)]">إيرادات اليوم</span>
                <span className="text-sm font-bold text-emerald-600">{formatCurrency(stats.todayRevenue, 'SAR', 'ar')}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-[var(--text-secondary)]">إيرادات الأسبوع</span>
                <span className="text-sm font-bold text-blue-600">{formatCurrency(stats.weekRevenue, 'SAR', 'ar')}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-[var(--text-secondary)]">إيرادات الشهر</span>
                <span className="text-sm font-bold text-[var(--primary)]">{formatCurrency(stats.monthRevenue, 'SAR', 'ar')}</span>
              </div>
              <div className="border-t border-[var(--border-light)] pt-3 flex items-center justify-between">
                <span className="text-sm font-medium text-[var(--text-primary)]">مبالغ معلقة</span>
                <span className="text-sm font-bold text-amber-600">{formatCurrency(stats.outstanding, 'SAR', 'ar')}</span>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-4">إجراءات سريعة</h3>
            <div className="space-y-2">
              <button
                onClick={() => router.push('/dashboard/billing/invoices/new')}
                className="w-full flex items-center gap-3 p-3 rounded-lg border border-[var(--border)] hover:bg-[var(--bg-secondary)] transition-colors text-start"
              >
                <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
                  <Plus size={16} />
                </div>
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">إنشاء فاتورة جديدة</p>
                  <p className="text-[11px] text-[var(--text-muted)]">أنشئ فاتورة لمريض</p>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invoices Table */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <h3 className="text-sm font-semibold">
            {activeTab === 'overview' ? 'آخر الفواتير' : 'جميع الفواتير'}
          </h3>
          {activeTab === 'invoices' && (
            <SearchInput value={search} onChange={setSearch} placeholder="ابحث بالمرجع أو المريض..." />
          )}
        </div>
        {loading ? (
          <div className="p-4 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="skeleton h-4 w-24" />
                <div className="skeleton h-4 w-32 flex-1" />
                <div className="skeleton h-4 w-20" />
                <div className="skeleton h-5 w-14 rounded-full" />
              </div>
            ))}
          </div>
        ) : filteredInvoices.length === 0 ? (
          <EmptyState
            icon={<DollarSign size={24} />}
            title="لا توجد فواتير"
            message="ابدأ بإنشاء أول فاتورة"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>المرجع</th>
                  <th>المريض</th>
                  <th>المبلغ</th>
                  <th>الحالة</th>
                  <th>التاريخ</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filteredInvoices.map(inv => (
                  <tr key={inv.id} className="cursor-pointer" onClick={() => router.push(`/dashboard/billing/invoices/${inv.id}`)}>
                    <td className="font-mono text-xs">{inv.referenceNumber}</td>
                    <td>{inv.patient.nameAr}</td>
                    <td className="font-semibold">{formatCurrency(inv.total, 'SAR', 'ar')}</td>
                    <td><StatusBadge status={inv.status} size="sm" locale="ar" /></td>
                    <td className="text-xs text-[var(--text-muted)]">{formatDate(inv.createdAt, 'ar')}</td>
                    <td>
                      <button className="text-xs text-[var(--primary)] font-medium hover:underline">عرض</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
