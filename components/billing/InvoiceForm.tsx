'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Trash2, ArrowRight, AlertCircle, FileText, Save } from 'lucide-react'
import { createInvoice } from '@/app/actions/billing'
import { cn, formatCurrency } from '@/lib/utils'

// ═══════════════════════════════════════
// Types
// ═══════════════════════════════════════

interface InvoiceFormProps {
  patientId: string
  patientName: string
  patientNameAr: string
  appointmentId?: string
  doctorId?: string
  doctorNameAr?: string
  initialConsultationFee?: number | null
  onSuccess?: (invoiceId: string) => void
  redirectOnSuccess?: string
}

interface LineItem {
  description: string
  descriptionAr: string
  qty: number
  unitPrice: number
  total: number
  type: 'SERVICE' | 'PROCEDURE' | 'MEDICATION' | 'TEST' | 'OTHER'
}

// ═══════════════════════════════════════
// Constants
// ═══════════════════════════════════════

const itemTypes = [
  { value: 'SERVICE', label: 'خدمة', icon: '🏥' },
  { value: 'PROCEDURE', label: 'إجراء', icon: '💉' },
  { value: 'MEDICATION', label: 'دواء', icon: '💊' },
  { value: 'TEST', label: 'فحص', icon: '🔬' },
  { value: 'OTHER', label: 'أخرى', icon: '📋' },
]

const quickAddItems = [
  { descriptionAr: 'كشف طبي', description: 'Medical Consultation', type: 'SERVICE' as const, unitPrice: 200 },
  { descriptionAr: 'متابعة', description: 'Follow-up Visit', type: 'SERVICE' as const, unitPrice: 150 },
  { descriptionAr: 'فحص مخبري', description: 'Laboratory Test', type: 'TEST' as const, unitPrice: 100 },
  { descriptionAr: 'أشعة', description: 'Radiology', type: 'TEST' as const, unitPrice: 250 },
  { descriptionAr: 'إجراء جراحي بسيط', description: 'Minor Procedure', type: 'PROCEDURE' as const, unitPrice: 300 },
]

// ═══════════════════════════════════════
// Component
// ═══════════════════════════════════════

export function InvoiceForm({
  patientId,
  patientName,
  patientNameAr,
  appointmentId,
  doctorId,
  doctorNameAr,
  initialConsultationFee,
  onSuccess,
  redirectOnSuccess,
}: InvoiceFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState('')

  // Line Items
  const initialLineItems: LineItem[] = initialConsultationFee
    ? [{ description: 'Medical Consultation', descriptionAr: 'كشف طبي', qty: 1, unitPrice: initialConsultationFee, total: initialConsultationFee, type: 'SERVICE' }]
    : [{ description: '', descriptionAr: '', qty: 1, unitPrice: 0, total: 0, type: 'SERVICE' }]

  const [lineItems, setLineItems] = useState<LineItem[]>(initialLineItems)

  // Totals
  const [discountType, setDiscountType] = useState<'PERCENTAGE' | 'FIXED' | ''>('')
  const [discountValue, setDiscountValue] = useState(0)
  const [taxRate, setTaxRate] = useState(15)
  const [insuranceCoverage, setInsuranceCoverage] = useState(0)
  const [notes, setNotes] = useState('')
  const [dueDate, setDueDate] = useState('')

  // ── Line Item Handlers ──

  const updateLineItem = (index: number, field: keyof LineItem, value: string | number) => {
    setLineItems(prev => {
      const items = [...prev]
      const item = { ...items[index], [field]: value }
      item.total = item.qty * item.unitPrice
      items[index] = item
      return items
    })
  }

  const addLineItem = () => {
    setLineItems(prev => [...prev, { description: '', descriptionAr: '', qty: 1, unitPrice: 0, total: 0, type: 'SERVICE' }])
  }

  const removeLineItem = (index: number) => {
    if (lineItems.length === 1) return
    setLineItems(prev => prev.filter((_, i) => i !== index))
  }

  const quickAdd = (item: typeof quickAddItems[0]) => {
    setLineItems(prev => [...prev, {
      description: item.description,
      descriptionAr: item.descriptionAr,
      qty: 1,
      unitPrice: item.unitPrice,
      total: item.unitPrice,
      type: item.type,
    }])
  }

  // ── Calculate Totals ──

  const subtotal = lineItems.reduce((s, i) => s + i.qty * i.unitPrice, 0)
  const discountAmount = discountType === 'PERCENTAGE'
    ? (subtotal * discountValue) / 100
    : discountType === 'FIXED' ? discountValue : 0
  const afterDiscount = subtotal - discountAmount
  const taxAmount = (afterDiscount * taxRate) / 100
  const insAmount = (afterDiscount * insuranceCoverage) / 100
  const total = afterDiscount + taxAmount - insAmount

  // ── Submit ──

  const handleSubmit = (asSent = false) => {
    setError('')

    if (lineItems.some(i => !i.descriptionAr || i.unitPrice <= 0)) {
      setError('يرجى ملء جميع بنود الفاتورة')
      return
    }

    startTransition(async () => {
      const result = await createInvoice({
        patientId,
        appointmentId: appointmentId || undefined,
        doctorId: doctorId || undefined,
        lineItems: lineItems.map(i => ({ ...i, description: i.description || i.descriptionAr, total: i.qty * i.unitPrice })),
        discountType: discountType || undefined,
        discountValue,
        taxRate,
        insuranceCoverage,
        notes: notes || undefined,
        dueDate: dueDate || undefined,
        status: asSent ? 'SENT' : 'DRAFT',
      })

      if (result.success) {
        if (onSuccess) {
          onSuccess(result.data.id)
        } else if (redirectOnSuccess) {
          router.push(redirectOnSuccess)
        } else {
          router.push('/dashboard/billing')
        }
      } else {
        setError(result.error)
      }
    })
  }

  // ═══════════════════════════════════════
  // Render
  // ═══════════════════════════════════════

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 flex items-center gap-2">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {/* ── Patient & Context ── */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <FileText size={14} className="text-[var(--primary)]" /> معلومات الفاتورة
          </h3>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Patient Info */}
            <div className="flex items-center gap-3 p-3 bg-[var(--bg-secondary)] rounded-lg">
              <div className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                {patientNameAr.charAt(0)}
              </div>
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">{patientNameAr}</p>
                <p className="text-xs text-[var(--text-muted)]">{patientName}</p>
              </div>
            </div>

            {/* Doctor */}
            {doctorNameAr && (
              <div className="p-3 bg-[var(--bg-secondary)] rounded-lg">
                <p className="text-xs text-[var(--text-muted)]">الطبيب</p>
                <p className="text-sm font-medium">{doctorNameAr}</p>
              </div>
            )}

            {/* Due Date */}
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">تاريخ الاستحقاق <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
              <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)}
                className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" dir="ltr" />
            </div>
          </div>

          {appointmentId && (
            <div className="mt-3">
              <span className="text-xs text-[var(--primary)] bg-[var(--primary-light)] px-2 py-1 rounded-full">
                مرتبطة بموعد
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ── Quick Add ── */}
      <div className="flex flex-wrap gap-2">
        <span className="text-xs text-[var(--text-muted)] self-center">إضافة سريعة:</span>
        {quickAddItems.map((item, i) => (
          <button key={i} type="button" onClick={() => quickAdd(item)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[var(--border)] rounded-full hover:bg-[var(--bg-secondary)] hover:border-[var(--primary-light)] transition-all">
            <Plus size={12} /> {item.descriptionAr}
          </button>
        ))}
      </div>

      {/* ── Line Items Table ── */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <h3 className="text-sm font-semibold">البنود</h3>
          <button onClick={addLineItem} className="flex items-center gap-1 text-xs font-medium text-[var(--primary)] hover:underline">
            <Plus size={14} /> إضافة بند
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th className="w-8">#</th>
                <th>الوصف</th>
                <th className="w-20">النوع</th>
                <th className="w-16">الكمية</th>
                <th className="w-24">السعر</th>
                <th className="w-24">المجموع</th>
                <th className="w-10"></th>
              </tr>
            </thead>
            <tbody>
              {lineItems.map((item, i) => (
                <tr key={i}>
                  <td className="text-center text-xs text-[var(--text-muted)]">{i + 1}</td>
                  <td>
                    <input value={item.descriptionAr} onChange={e => updateLineItem(i, 'descriptionAr', e.target.value)}
                      placeholder="وصف البند..." className="w-full px-2 py-1.5 border border-[var(--border)] rounded text-sm focus:outline-none focus:ring-1 focus:ring-[var(--primary)]" />
                  </td>
                  <td>
                    <select value={item.type} onChange={e => updateLineItem(i, 'type', e.target.value)}
                      className="w-full px-1 py-1.5 border border-[var(--border)] rounded text-xs">
                      {itemTypes.map(t => <option key={t.value} value={t.value}>{t.icon} {t.label}</option>)}
                    </select>
                  </td>
                  <td>
                    <input type="number" min="1" value={item.qty} onChange={e => updateLineItem(i, 'qty', parseInt(e.target.value) || 1)}
                      className="w-full px-2 py-1.5 border border-[var(--border)] rounded text-sm text-center" dir="ltr" />
                  </td>
                  <td>
                    <input type="number" min="0" step="0.01" value={item.unitPrice}
                      onChange={e => updateLineItem(i, 'unitPrice', parseFloat(e.target.value) || 0)}
                      className="w-full px-2 py-1.5 border border-[var(--border)] rounded text-sm text-center" dir="ltr" />
                  </td>
                  <td className="text-sm font-medium text-center">{formatCurrency(item.qty * item.unitPrice, 'SAR', 'ar')}</td>
                  <td>
                    <button onClick={() => removeLineItem(i)} disabled={lineItems.length === 1}
                      className="p-1 rounded hover:bg-red-50 text-[var(--text-muted)] hover:text-red-500 disabled:opacity-30 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Totals & Discounts ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5 space-y-4">
          <h3 className="text-sm font-semibold">الخصم والضريبة</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">نوع الخصم <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
              <select value={discountType} onChange={e => setDiscountType(e.target.value as '' | 'PERCENTAGE' | 'FIXED')}
                className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm">
                <option value="">بدون خصم</option>
                <option value="PERCENTAGE">نسبة مئوية</option>
                <option value="FIXED">مبلغ ثابت</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">قيمة الخصم <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
              <input type="number" min="0" value={discountValue}
                onChange={e => setDiscountValue(parseFloat(e.target.value) || 0)}
                disabled={!discountType}
                className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm disabled:opacity-50" dir="ltr" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">الضريبة (%)</label>
              <input type="number" min="0" max="100" value={taxRate}
                onChange={e => setTaxRate(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm" dir="ltr" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">تغطية التأمين (%) <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
              <input type="number" min="0" max="100" value={insuranceCoverage}
                onChange={e => setInsuranceCoverage(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm" dir="ltr" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">ملاحظات <span className="text-gray-400 text-xs font-normal">(اختياري)</span></label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)}
              rows={2} className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm resize-none" placeholder="ملاحظات إضافية..." />
          </div>
        </div>

        {/* Summary */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold mb-4">ملخص الفاتورة</h3>
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-[var(--text-secondary)]">المجموع الفرعي ({lineItems.length} بنود)</span>
              <span className="font-medium">{formatCurrency(subtotal, 'SAR', 'ar')}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-red-500">الخصم {discountType === 'PERCENTAGE' ? `(${discountValue}%)` : ''}</span>
                <span className="text-red-500">- {formatCurrency(discountAmount, 'SAR', 'ar')}</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-[var(--text-secondary)]">الضريبة ({taxRate}%)</span>
              <span className="font-medium">{formatCurrency(taxAmount, 'SAR', 'ar')}</span>
            </div>
            {insAmount > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-blue-600">تغطية التأمين ({insuranceCoverage}%)</span>
                <span className="text-blue-600">- {formatCurrency(insAmount, 'SAR', 'ar')}</span>
              </div>
            )}
            <div className="border-t border-[var(--border)] pt-3">
              <div className="flex justify-between">
                <span className="text-base font-bold text-[var(--text-primary)]">الإجمالي</span>
                <span className="text-xl font-bold text-[var(--primary)]">{formatCurrency(total, 'SAR', 'ar')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Footer Actions ── */}
      <div className="flex items-center justify-between pb-6">
        <button type="button" onClick={() => router.back()}
          className="px-6 py-2.5 text-sm font-medium text-[var(--text-secondary)] border border-[var(--border)] rounded-lg hover:bg-[var(--bg-secondary)] transition-all">
          إلغاء
        </button>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => handleSubmit(false)} disabled={isPending}
            className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[var(--primary)] border border-[var(--primary)] rounded-lg hover:bg-[var(--primary-light)] disabled:opacity-50 disabled:cursor-not-allowed transition-all">
            <Save size={14} /> حفظ كمسودة
          </button>
          <button type="button" onClick={() => handleSubmit(true)} disabled={isPending}
            className="flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white gradient-primary rounded-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md shadow-[var(--primary)]/20">
            {isPending ? (
              <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> جارٍ الإنشاء...</>
            ) : (
              <>إنشاء وإرسال <ArrowRight size={16} className="rtl:rotate-180" /></>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
