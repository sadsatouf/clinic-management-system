'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Receipt, DollarSign, CreditCard, AlertCircle, Plus, ExternalLink
} from 'lucide-react'
import { StatusBadge } from '@/components/shared/StatusBadge'
import type { PatientProfile } from '@/app/actions/patients'
import { cn, formatCurrency, formatDate } from '@/lib/utils'

// ═══════════════════════════════════════
// Types
// ═══════════════════════════════════════

interface PatientBillingTabProps {
  patient: PatientProfile
}

type StatusFilter = 'all' | 'DRAFT' | 'SENT' | 'PAID' | 'OVERDUE' | 'CANCELLED'

const statusFilters: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: 'الكل' },
  { key: 'DRAFT', label: 'مسودة' },
  { key: 'SENT', label: 'مرسلة' },
  { key: 'PAID', label: 'مدفوعة' },
  { key: 'OVERDUE', label: 'متأخرة' },
  { key: 'CANCELLED', label: 'ملغاة' },
]

const paymentMethodLabels: Record<string, string> = {
  CASH: 'نقداً',
  CARD: 'بطاقة',
  INSURANCE: 'تأمين',
  TRANSFER: 'تحويل',
}

// ═══════════════════════════════════════
// Component
// ═══════════════════════════════════════

export function PatientBillingTab({ patient }: PatientBillingTabProps) {
  const router = useRouter()
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')

  const invoices = patient.invoices
  const currency = invoices.length > 0 ? invoices[0].currency : 'SAR'

  // Compute totals
  let totalInvoiced = 0
  let totalPaid = 0
  for (const inv of invoices) {
    totalInvoiced += inv.total
    for (const pay of inv.payments) {
      totalPaid += pay.amount
    }
  }
  const balanceDue = patient.stats.totalDue

  // Outstanding invoices
  const outstanding = invoices.filter(inv => ['SENT', 'OVERDUE'].includes(inv.status))

  // Filtered invoices
  const filtered = statusFilter === 'all' ? invoices : invoices.filter(inv => inv.status === statusFilter)

  return (
    <div className="space-y-6">
      {/* Balance Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
              <Receipt size={18} />
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">إجمالي الفواتير</p>
              <p className="text-lg font-bold text-[var(--text-primary)]">{formatCurrency(totalInvoiced, currency)}</p>
            </div>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <DollarSign size={18} />
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">إجمالي المدفوع</p>
              <p className="text-lg font-bold text-emerald-600">{formatCurrency(totalPaid, currency)}</p>
            </div>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', balanceDue > 0 ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600')}>
              <CreditCard size={18} />
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">الرصيد المستحق</p>
              <p className={cn('text-lg font-bold', balanceDue > 0 ? 'text-red-600' : 'text-emerald-600')}>
                {balanceDue > 0 ? formatCurrency(balanceDue, currency) : 'مُسوَّى ✓'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Outstanding Invoices */}
      {outstanding.length > 0 && (
        <div className="card border-red-200/50">
          <div className="card-header bg-red-50/50 flex items-center gap-2">
            <AlertCircle size={14} className="text-red-600" />
            <h3 className="text-sm font-semibold text-red-700">فواتير مستحقة</h3>
          </div>
          <div className="card-body p-0">
            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead>
                  <tr>
                    <th>رقم الفاتورة</th>
                    <th>التاريخ</th>
                    <th>المبلغ</th>
                    <th>تاريخ الاستحقاق</th>
                    <th>الحالة</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {outstanding.map(inv => {
                    const paidAmount = inv.payments.reduce((s, p) => s + p.amount, 0)
                    const remaining = inv.total - paidAmount
                    return (
                      <tr key={inv.id} className="cursor-pointer" onClick={() => router.push(`/dashboard/billing/invoices/${inv.id}`)}>
                        <td className="font-mono text-xs">{inv.referenceNumber}</td>
                        <td className="text-xs">{formatDate(inv.createdAt, 'ar')}</td>
                        <td className="text-xs font-semibold text-red-600">{formatCurrency(remaining > 0 ? remaining : inv.total, currency)}</td>
                        <td className="text-xs">{inv.dueDate ? formatDate(inv.dueDate, 'ar') : '—'}</td>
                        <td><StatusBadge status={inv.status} size="sm" locale="ar" /></td>
                        <td><ExternalLink size={13} className="text-[var(--text-muted)]" /></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* All Invoices */}
      <div className="card">
        <div className="card-header flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <h3 className="text-sm font-semibold">جميع الفواتير</h3>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex border border-[var(--border)] rounded-lg overflow-hidden">
              {statusFilters.map(f => (
                <button
                  key={f.key}
                  onClick={() => setStatusFilter(f.key)}
                  className={cn(
                    'px-3 py-1 text-[10px] font-medium transition-colors',
                    statusFilter === f.key
                      ? 'bg-[var(--primary)] text-white'
                      : 'bg-white text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'
                  )}
                >{f.label}</button>
              ))}
            </div>
            <button
              onClick={() => router.push(`/dashboard/billing/invoices/new?patientId=${patient.id}`)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white gradient-primary rounded-lg hover:opacity-90 transition-all"
            >
              <Plus size={12} /> فاتورة جديدة
            </button>
          </div>
        </div>
        <div className="card-body p-0">
          {filtered.length === 0 ? (
            <div className="text-center py-10">
              <Receipt size={36} className="mx-auto text-[var(--text-muted)] mb-2" />
              <p className="text-sm text-[var(--text-muted)]">لا توجد فواتير</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead>
                  <tr>
                    <th>رقم الفاتورة</th>
                    <th>التاريخ</th>
                    <th>المبلغ</th>
                    <th>المدفوع</th>
                    <th>الحالة</th>
                    <th>طريقة الدفع</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(inv => {
                    const paidAmount = inv.payments.reduce((s, p) => s + p.amount, 0)
                    const lastPayment = inv.payments.length > 0 ? inv.payments[inv.payments.length - 1] : null
                    return (
                      <tr key={inv.id} className="cursor-pointer" onClick={() => router.push(`/dashboard/billing/invoices/${inv.id}`)}>
                        <td className="font-mono text-xs">{inv.referenceNumber}</td>
                        <td className="text-xs">{formatDate(inv.createdAt, 'ar')}</td>
                        <td className="text-xs font-semibold">{formatCurrency(inv.total, currency)}</td>
                        <td className="text-xs text-emerald-600">{paidAmount > 0 ? formatCurrency(paidAmount, currency) : '—'}</td>
                        <td><StatusBadge status={inv.status} size="sm" locale="ar" /></td>
                        <td className="text-xs">{lastPayment ? paymentMethodLabels[lastPayment.method] || lastPayment.method : '—'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
