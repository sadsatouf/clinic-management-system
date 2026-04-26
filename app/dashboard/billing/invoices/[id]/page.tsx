'use client'

import { useState, useEffect, useTransition } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Receipt, CreditCard, AlertCircle, CheckCircle, Send, Printer,
  ArrowRight, DollarSign, Clock
} from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { getInvoice, recordPayment, updateInvoiceStatus } from '@/app/actions/billing'
import { cn, formatCurrency } from '@/lib/utils'

interface InvoiceData {
  id: string
  referenceNumber: string
  status: string
  subtotal: number
  total: number
  discountType: string | null
  discountValue: number | null
  discountAmount: number
  taxRate: number
  taxAmount: number
  insuranceCoverage: number | null
  insuranceAmount: number
  currency: string
  notes: string | null
  notesAr: string | null
  dueDate: string | null
  sentAt: string | null
  paidAt: string | null
  createdAt: string
  lineItems: { descriptionAr: string; qty: number; unitPrice: number; total: number; type: string }[]
  patient: { id: string; name: string; nameAr: string; phone: string }
  payments: { id: string; amount: number; method: string; reference: string | null; paidAt: string }[]
}

const methodLabels: Record<string, string> = {
  CASH: 'نقداً', CARD: 'بطاقة', INSURANCE: 'تأمين', TRANSFER: 'تحويل',
}

export default function InvoiceDetailPage() {
  const params = useParams()
  const router = useRouter()
  const [invoice, setInvoice] = useState<InvoiceData | null>(null)
  const [loading, setLoading] = useState(true)
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState('')
  const [showPayment, setShowPayment] = useState(false)
  const [paymentAmount, setPaymentAmount] = useState(0)
  const [paymentMethod, setPaymentMethod] = useState('CASH')

  useEffect(() => { loadInvoice() }, [params.id])

  const loadInvoice = async () => {
    setLoading(true)
    const result = await getInvoice(params.id as string)
    if (result.success) {
      setInvoice(result.data as unknown as InvoiceData)
      const totalPaid = (result.data as unknown as InvoiceData).payments.reduce((s, p) => s + p.amount, 0)
      setPaymentAmount((result.data as unknown as InvoiceData).total - totalPaid)
    }
    setLoading(false)
  }

  const handleRecordPayment = () => {
    startTransition(async () => {
      const result = await recordPayment({
        invoiceId: params.id as string,
        amount: paymentAmount,
        method: paymentMethod,
      })
      if (result.success) {
        setShowPayment(false)
        loadInvoice()
      } else { setError(result.error) }
    })
  }

  const handleStatusChange = (status: string) => {
    startTransition(async () => {
      const result = await updateInvoiceStatus(params.id as string, status)
      if (result.success) loadInvoice()
      else setError(result.error)
    })
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="skeleton h-8 w-48" />
        <div className="skeleton h-64 rounded-xl" />
      </div>
    )
  }

  if (!invoice) {
    return (
      <div className="text-center py-20">
        <Receipt size={48} className="mx-auto text-[var(--text-muted)] mb-4" />
        <p className="text-lg font-medium">الفاتورة غير موجودة</p>
      </div>
    )
  }

  const totalPaid = invoice.payments.reduce((s, p) => s + p.amount, 0)
  const remaining = invoice.total - totalPaid

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
      <PageHeader title={`فاتورة ${invoice.referenceNumber}`} subtitle="تفاصيل الفاتورة">
        <StatusBadge status={invoice.status} size="md" locale="ar" />
      </PageHeader>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 flex items-center gap-2">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Invoice Details */}
        <div className="lg:col-span-2 space-y-4">
          {/* Patient */}
          <Link href={`/patients/${invoice.patient.id}`} className="card p-4 flex items-center gap-3 hover:shadow-md transition-all group">
            <div className="w-11 h-11 rounded-full gradient-primary flex items-center justify-center text-white font-bold flex-shrink-0">
              {invoice.patient.nameAr.charAt(0)}
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--primary)]">{invoice.patient.nameAr}</p>
              <p className="text-xs text-[var(--text-muted)] font-mono">{invoice.patient.phone}</p>
            </div>
            <ArrowRight size={16} className="text-[var(--text-muted)] rtl:rotate-180" />
          </Link>

          {/* Line Items */}
          <div className="card">
            <div className="card-header"><h3 className="text-sm font-semibold">بنود الفاتورة</h3></div>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>الوصف</th>
                    <th className="text-center">الكمية</th>
                    <th className="text-center">السعر</th>
                    <th className="text-center">المجموع</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.lineItems.map((item, i) => (
                    <tr key={i}>
                      <td className="text-xs text-[var(--text-muted)]">{i + 1}</td>
                      <td className="text-sm font-medium">{item.descriptionAr || '—'}</td>
                      <td className="text-center text-sm">{item.qty}</td>
                      <td className="text-center text-sm">{formatCurrency(item.unitPrice, 'SAR', 'ar')}</td>
                      <td className="text-center text-sm font-medium">{formatCurrency(item.total, 'SAR', 'ar')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals */}
            <div className="p-4 border-t border-[var(--border)] space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-[var(--text-secondary)]">المجموع الفرعي</span>
                <span>{formatCurrency(invoice.subtotal, 'SAR', 'ar')}</span>
              </div>
              {invoice.discountAmount > 0 && (
                <div className="flex justify-between text-sm text-red-500">
                  <span>الخصم</span>
                  <span>- {formatCurrency(invoice.discountAmount, 'SAR', 'ar')}</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-[var(--text-secondary)]">الضريبة ({invoice.taxRate}%)</span>
                <span>{formatCurrency(invoice.taxAmount, 'SAR', 'ar')}</span>
              </div>
              {invoice.insuranceAmount > 0 && (
                <div className="flex justify-between text-sm text-blue-600">
                  <span>تغطية التأمين</span>
                  <span>- {formatCurrency(invoice.insuranceAmount, 'SAR', 'ar')}</span>
                </div>
              )}
              <div className="border-t border-[var(--border)] pt-2 flex justify-between">
                <span className="text-base font-bold">الإجمالي</span>
                <span className="text-base font-bold text-[var(--primary)]">{formatCurrency(invoice.total, 'SAR', 'ar')}</span>
              </div>
            </div>
          </div>

          {/* Payments History */}
          {invoice.payments.length > 0 && (
            <div className="card">
              <div className="card-header"><h3 className="text-sm font-semibold">سجل الدفعات</h3></div>
              <div className="divide-y divide-[var(--border-light)]">
                {invoice.payments.map(p => (
                  <div key={p.id} className="px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center">
                        <CreditCard size={14} className="text-emerald-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{methodLabels[p.method] || p.method}</p>
                        <p className="text-[10px] text-[var(--text-muted)]">{new Date(p.paidAt).toLocaleDateString('ar-SA')}</p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-emerald-600">{formatCurrency(p.amount, 'SAR', 'ar')}</span>
                  </div>
                ))}
              </div>
              {remaining > 0 && (
                <div className="px-4 py-3 bg-amber-50 flex items-center justify-between">
                  <span className="text-xs font-medium text-amber-700">المتبقي</span>
                  <span className="text-sm font-bold text-amber-700">{formatCurrency(remaining, 'SAR', 'ar')}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sidebar Actions */}
        <div className="space-y-4">
          <div className="card p-4 space-y-3">
            <h3 className="text-sm font-semibold">الإجراءات</h3>

            {invoice.status === 'DRAFT' && (
              <button
                onClick={() => handleStatusChange('SENT')}
                disabled={isPending}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                <Send size={16} /> إرسال الفاتورة
              </button>
            )}

            {['SENT', 'OVERDUE'].includes(invoice.status) && (
              <button
                onClick={() => setShowPayment(true)}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700"
              >
                <DollarSign size={16} /> تسجيل دفعة
              </button>
            )}

            {invoice.status !== 'CANCELLED' && invoice.status !== 'PAID' && (
              <button
                onClick={() => handleStatusChange('CANCELLED')}
                disabled={isPending}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50"
              >
                إلغاء الفاتورة
              </button>
            )}

            <button className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] border border-[var(--border)] rounded-lg hover:bg-[var(--bg-secondary)]">
              <Printer size={16} /> طباعة
            </button>
          </div>

          {/* Info Card */}
          <div className="card p-4 space-y-3">
            <h3 className="text-sm font-semibold">معلومات</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-muted)]">التاريخ</span>
                <span>{new Date(invoice.createdAt).toLocaleDateString('ar-SA')}</span>
              </div>
              {invoice.dueDate && (
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--text-muted)]">الاستحقاق</span>
                  <span>{new Date(invoice.dueDate).toLocaleDateString('ar-SA')}</span>
                </div>
              )}
              {invoice.paidAt && (
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--text-muted)]">تاريخ الدفع</span>
                  <span className="text-emerald-600">{new Date(invoice.paidAt).toLocaleDateString('ar-SA')}</span>
                </div>
              )}
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-muted)]">المدفوع</span>
                <span className="font-semibold text-emerald-600">{formatCurrency(totalPaid, 'SAR', 'ar')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Modal */}
      {showPayment && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowPayment(false)} />
          <div className="relative bg-white rounded-xl shadow-xl max-w-sm w-full p-6 animate-fade-in space-y-4">
            <h3 className="text-base font-semibold">تسجيل دفعة</h3>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">المبلغ</label>
              <input
                type="number" min="0.01" step="0.01"
                value={paymentAmount}
                onChange={e => setPaymentAmount(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm"
                dir="ltr"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">طريقة الدفع</label>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(methodLabels).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setPaymentMethod(key)}
                    className={cn(
                      'px-3 py-2 rounded-lg border text-sm font-medium transition-all',
                      paymentMethod === key
                        ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                        : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowPayment(false)} className="flex-1 px-4 py-2 text-sm border border-[var(--border)] rounded-lg hover:bg-[var(--bg-secondary)]">
                إلغاء
              </button>
              <button
                onClick={handleRecordPayment}
                disabled={isPending || paymentAmount <= 0}
                className="flex-1 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50"
              >
                {isPending ? 'جارٍ...' : 'تسجيل'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
