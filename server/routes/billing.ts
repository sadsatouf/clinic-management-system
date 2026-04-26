import { Router, Response } from 'express'
import { dbAll, dbGet, dbRun, cuid, now, fromJson } from '../db'
import { AuthRequest, authMiddleware } from '../middleware/auth'
import { clinicMiddleware } from '../middleware/clinic'

const router = Router()
router.use(authMiddleware)
router.use(clinicMiddleware)

// Audit log helper
function createAuditLog(params: {
  userId: string; clinicId: string; action: string; entity: string; entityId: string;
  oldData?: Record<string, unknown>; newData?: Record<string, unknown>;
}) {
  try {
    dbRun(
      `INSERT INTO AuditLog (id, userId, clinicId, action, entity, entityId, oldData, newData, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [cuid(), params.userId, params.clinicId, params.action, params.entity, params.entityId,
       params.oldData ? JSON.stringify(params.oldData) : null,
       params.newData ? JSON.stringify(params.newData) : null, now()]
    )
  } catch (err) { console.error('Audit log failed:', err) }
}

function generateInvoiceRef(count: number): string {
  return `INV-${String(count + 1).padStart(6, '0')}`
}

function calculateTotals(
  lineItems: { qty: number; unitPrice: number }[],
  discountType: string | null,
  discountValue: number,
  taxRate: number,
  insuranceCoverage: number
) {
  const subtotal = lineItems.reduce((sum, item) => sum + item.qty * item.unitPrice, 0)
  let discountAmount = 0
  if (discountType === 'PERCENTAGE') {
    discountAmount = Math.round(subtotal * (discountValue / 100) * 100) / 100
  } else if (discountType === 'FIXED') {
    discountAmount = Math.min(discountValue, subtotal)
  }
  const afterDiscount = subtotal - discountAmount
  const taxAmount = Math.round(afterDiscount * (taxRate / 100) * 100) / 100
  const insuranceAmount = Math.round(afterDiscount * (insuranceCoverage / 100) * 100) / 100
  const total = Math.round((afterDiscount + taxAmount - insuranceAmount) * 100) / 100
  return { subtotal, discountAmount, taxAmount, insuranceAmount, total }
}

// ═══════════════════════════════════════
// GET /api/billing/invoices — Search
// ═══════════════════════════════════════

router.get('/invoices', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const page = Number(req.query.page) || 1
    const pageSize = Number(req.query.pageSize) || 20
    const query = req.query.query as string | undefined
    const status = req.query.status as string | undefined
    const patientId = req.query.patientId as string | undefined
    const dateFrom = req.query.dateFrom as string | undefined
    const dateTo = req.query.dateTo as string | undefined

    let where = 'WHERE i.clinicId = ?'
    const params: any[] = [clinicId]

    if (status) { where += ' AND i.status = ?'; params.push(status) }
    if (patientId) { where += ' AND i.patientId = ?'; params.push(patientId) }
    if (dateFrom) { where += ' AND i.createdAt >= ?'; params.push(new Date(dateFrom).toISOString()) }
    if (dateTo) { where += ' AND i.createdAt <= ?'; params.push(new Date(dateTo).toISOString()) }
    if (query) {
      where += ' AND (i.referenceNumber LIKE ? OR p.name LIKE ? OR p.nameAr LIKE ?)'
      const like = `%${query}%`
      params.push(like, like, like)
    }

    const total = (dbGet<any>(
      `SELECT COUNT(*) as c FROM Invoice i LEFT JOIN Patient p ON i.patientId = p.id ${where}`, params
    ))?.c || 0

    const rows = dbAll<any>(
      `SELECT i.*, p.id as p_id, p.name as p_name, p.nameAr as p_nameAr, p.phone as p_phone
       FROM Invoice i
       LEFT JOIN Patient p ON i.patientId = p.id
       ${where}
       ORDER BY i.createdAt DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, (page - 1) * pageSize]
    )

    const items = rows.map(r => ({
      ...r,
      patient: { id: r.p_id, name: r.p_name, nameAr: r.p_nameAr, phone: r.p_phone },
      p_id: undefined, p_name: undefined, p_nameAr: undefined, p_phone: undefined,
    }))

    return res.json({
      success: true,
      data: { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) },
    })
  } catch (err: any) {
    console.error('[Billing] search error:', err)
    return res.status(500).json({ success: false, error: 'فشل البحث عن الفواتير' })
  }
})

// ═══════════════════════════════════════
// GET /api/billing/invoices/:id
// ═══════════════════════════════════════

router.get('/invoices/:id', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const { id } = req.params

    const invoice = dbGet<any>(
      `SELECT i.*, p.id as p_id, p.name as p_name, p.nameAr as p_nameAr, p.phone as p_phone
       FROM Invoice i
       LEFT JOIN Patient p ON i.patientId = p.id
       WHERE i.id=? AND i.clinicId=?`,
      [id, clinicId]
    )

    if (!invoice) return res.status(404).json({ success: false, error: 'الفاتورة غير موجودة' })

    const payments = dbAll(
      'SELECT id, amount, method, reference, paidAt FROM Payment WHERE invoiceId=? ORDER BY paidAt DESC',
      [id]
    )

    return res.json({
      success: true,
      data: {
        ...invoice,
        lineItems: fromJson(invoice.lineItems, []),
        patient: { id: invoice.p_id, name: invoice.p_name, nameAr: invoice.p_nameAr, phone: invoice.p_phone },
        payments,
      },
    })
  } catch (err: any) {
    console.error('[Billing] get error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل الفاتورة' })
  }
})

// ═══════════════════════════════════════
// GET /api/billing/stats — Revenue stats
// ═══════════════════════════════════════

router.get('/stats', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const n = new Date()
    const startOfToday = new Date(n.getFullYear(), n.getMonth(), n.getDate()).toISOString()
    const endOfToday = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1).toISOString()
    const startOfYesterday = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 1).toISOString()
    const dow = n.getDay()
    const startOfWeek = new Date(n.getFullYear(), n.getMonth(), n.getDate() - dow).toISOString()
    const startOfMonth = new Date(n.getFullYear(), n.getMonth(), 1).toISOString()
    const startOfLastMonth = new Date(n.getFullYear(), n.getMonth() - 1, 1).toISOString()
    const endOfLastMonth = new Date(n.getFullYear(), n.getMonth(), 0, 23, 59, 59).toISOString()
    const startOfYear = new Date(n.getFullYear(), 0, 1).toISOString()

    const paidBase = `clinicId=? AND status='PAID'`

    const todayInv = dbGet<any>(`SELECT COALESCE(SUM(total),0) as t, COUNT(*) as c FROM Invoice WHERE ${paidBase} AND paidAt >= ? AND paidAt < ?`, [clinicId, startOfToday, endOfToday])
    const yesterdayInv = dbGet<any>(`SELECT COALESCE(SUM(total),0) as t, COUNT(*) as c FROM Invoice WHERE ${paidBase} AND paidAt >= ? AND paidAt < ?`, [clinicId, startOfYesterday, startOfToday])
    const weekInv = dbGet<any>(`SELECT COALESCE(SUM(total),0) as t, COUNT(*) as c FROM Invoice WHERE ${paidBase} AND paidAt >= ?`, [clinicId, startOfWeek])
    const monthInv = dbGet<any>(`SELECT COALESCE(SUM(total),0) as t, COUNT(*) as c FROM Invoice WHERE ${paidBase} AND paidAt >= ?`, [clinicId, startOfMonth])
    const lastMonthInv = dbGet<any>(`SELECT COALESCE(SUM(total),0) as t, COUNT(*) as c FROM Invoice WHERE ${paidBase} AND paidAt >= ? AND paidAt <= ?`, [clinicId, startOfLastMonth, endOfLastMonth])
    const yearInv = dbGet<any>(`SELECT COALESCE(SUM(total),0) as t, COUNT(*) as c FROM Invoice WHERE ${paidBase} AND paidAt >= ?`, [clinicId, startOfYear])
    const outstandingInv = dbGet<any>(`SELECT COALESCE(SUM(total),0) as t, COUNT(*) as c FROM Invoice WHERE clinicId=? AND status IN ('SENT','OVERDUE')`, [clinicId])

    const todayTotal = todayInv?.t || 0
    const yesterdayTotal = yesterdayInv?.t || 0
    const vsYesterdayPct = yesterdayTotal > 0 ? Math.round(((todayTotal - yesterdayTotal) / yesterdayTotal) * 100) : 0
    const monthTotal = monthInv?.t || 0
    const lastMonthTotal = lastMonthInv?.t || 0
    const vsLastMonthPct = lastMonthTotal > 0 ? Math.round(((monthTotal - lastMonthTotal) / lastMonthTotal) * 100) : 0

    const paymentsByMethod = dbAll<any>('SELECT method, COALESCE(SUM(amount),0) as total FROM Payment WHERE clinicId=? GROUP BY method', [clinicId])
    const byPaymentMethod: Record<string, number> = { CASH: 0, CARD: 0, INSURANCE: 0, TRANSFER: 0 }
    paymentsByMethod.forEach(p => { byPaymentMethod[p.method] = p.total || 0 })

    // 30-day trend
    const thirtyDaysAgo = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 30).toISOString()
    const recentInvoices = dbAll<any>(
      `SELECT total, paidAt FROM Invoice WHERE clinicId=? AND status='PAID' AND paidAt >= ?`,
      [clinicId, thirtyDaysAgo]
    )

    const trendMap = new Map<string, number>()
    for (let d = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 30); d <= n; d.setDate(d.getDate() + 1)) {
      trendMap.set(d.toISOString().split('T')[0], 0)
    }
    recentInvoices.forEach(inv => {
      if (inv.paidAt) {
        const key = new Date(inv.paidAt).toISOString().split('T')[0]
        trendMap.set(key, (trendMap.get(key) || 0) + inv.total)
      }
    })
    const trend = Array.from(trendMap.entries()).map(([date, amount]) => ({ date, amount }))

    return res.json({
      success: true,
      data: {
        today: { total: todayTotal, count: todayInv?.c || 0, vsYesterdayPct },
        thisWeek: { total: weekInv?.t || 0, count: weekInv?.c || 0 },
        thisMonth: { total: monthTotal, count: monthInv?.c || 0, vsLastMonthPct },
        thisYear: { total: yearInv?.t || 0, count: yearInv?.c || 0 },
        outstanding: { total: outstandingInv?.t || 0, count: outstandingInv?.c || 0 },
        byPaymentMethod,
        trend,
        topDoctors: [],
      },
    })
  } catch (err: any) {
    console.error('[Billing] stats error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل إحصائيات الإيرادات' })
  }
})

// ═══════════════════════════════════════
// GET /api/billing/appointment/:appointmentId
// ═══════════════════════════════════════

router.get('/appointment/:appointmentId', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const { appointmentId } = req.params

    const apt = dbGet<any>(
      `SELECT a.id, a.type, a.scheduledAt,
        p.id as p_id, p.name as p_name, p.nameAr as p_nameAr, p.phone as p_phone,
        s.id as s_id, s.consultationFee, u.name as d_name, u.nameAr as d_nameAr
       FROM Appointment a
       LEFT JOIN Patient p ON a.patientId = p.id
       LEFT JOIN Staff s ON a.doctorId = s.id
       LEFT JOIN User u ON s.userId = u.id
       WHERE a.id=? AND a.clinicId=? AND a.deletedAt IS NULL`,
      [appointmentId, clinicId]
    )
    if (!apt) return res.status(404).json({ success: false, error: 'الموعد غير موجود' })

    const existingInvoice = dbGet('SELECT id FROM Invoice WHERE appointmentId=? AND clinicId=?', [appointmentId, clinicId])
    if (existingInvoice) return res.status(400).json({ success: false, error: 'يوجد فاتورة مرتبطة بهذا الموعد بالفعل' })

    const clinic = dbGet<any>('SELECT name, nameAr FROM Clinic WHERE id=?', [clinicId])

    return res.json({
      success: true,
      data: {
        patient: { id: apt.p_id, name: apt.p_name, nameAr: apt.p_nameAr, phone: apt.p_phone },
        appointment: { id: apt.id, type: apt.type, scheduledAt: apt.scheduledAt },
        doctor: { id: apt.s_id, name: apt.d_name, nameAr: apt.d_nameAr, consultationFee: apt.consultationFee },
        clinic: clinic || { name: '', nameAr: '' },
      },
    })
  } catch (err: any) {
    console.error('[Billing] appointment error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل بيانات الموعد' })
  }
})

// ═══════════════════════════════════════
// POST /api/billing/invoices — Create
// ═══════════════════════════════════════

router.post('/invoices', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const userId = req.user!.id
    const input = req.body

    const totals = calculateTotals(
      input.lineItems || [], input.discountType || null, input.discountValue || 0,
      input.taxRate || 0, input.insuranceCoverage || 0
    )

    const count = (dbGet<any>('SELECT COUNT(*) as c FROM Invoice WHERE clinicId=?', [clinicId]))?.c || 0
    const referenceNumber = generateInvoiceRef(count)
    const id = cuid()
    const timestamp = now()

    dbRun(
      `INSERT INTO Invoice (id, clinicId, patientId, appointmentId, doctorId, status, referenceNumber,
        lineItems, subtotal, discountType, discountValue, discountAmount, taxRate, taxAmount,
        insuranceCoverage, insuranceAmount, total, currency, notes, notesAr, dueDate, createdById, createdAt, updatedAt)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [id, clinicId, input.patientId, input.appointmentId || null, input.doctorId || null,
       'DRAFT', referenceNumber, JSON.stringify(input.lineItems || []),
       totals.subtotal, input.discountType || null, input.discountValue || 0, totals.discountAmount,
       input.taxRate || 0, totals.taxAmount, input.insuranceCoverage || 0, totals.insuranceAmount,
       totals.total, input.currency || 'SAR', input.notes || null, input.notesAr || null,
       input.dueDate ? new Date(input.dueDate).toISOString() : null, userId, timestamp, timestamp]
    )

    createAuditLog({ userId, clinicId, action: 'CREATED_INVOICE', entity: 'Invoice', entityId: id,
      newData: { referenceNumber, total: totals.total, patientId: input.patientId } })

    return res.json({ success: true, data: { id, referenceNumber }, message: 'تم إنشاء الفاتورة بنجاح' })
  } catch (err: any) {
    console.error('[Billing] create error:', err)
    return res.status(500).json({ success: false, error: 'فشل إنشاء الفاتورة' })
  }
})

// ═══════════════════════════════════════
// POST /api/billing/invoices/:id/payments — Record payment
// ═══════════════════════════════════════

router.post('/invoices/:id/payments', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const userId = req.user!.id
    const { id: invoiceId } = req.params
    const input = req.body

    const invoice = dbGet<any>('SELECT id, status, total FROM Invoice WHERE id=? AND clinicId=?', [invoiceId, clinicId])
    if (!invoice) return res.status(404).json({ success: false, error: 'الفاتورة غير موجودة' })
    if (['PAID', 'CANCELLED'].includes(invoice.status)) {
      return res.status(400).json({ success: false, error: 'لا يمكن تسجيل دفع لفاتورة مدفوعة أو ملغاة' })
    }

    const paymentId = cuid()
    const timestamp = now()

    dbRun(
      `INSERT INTO Payment (id, invoiceId, clinicId, amount, currency, method, reference, notes, collectedById, paidAt, createdAt, updatedAt)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      [paymentId, invoiceId, clinicId, input.amount, input.currency || 'SAR', input.method,
       input.reference || null, input.notes || null, userId, timestamp, timestamp, timestamp]
    )

    const totalPaid = (dbGet<any>('SELECT COALESCE(SUM(amount),0) as t FROM Payment WHERE invoiceId=?', [invoiceId]))?.t || 0
    if (totalPaid >= invoice.total) {
      dbRun("UPDATE Invoice SET status='PAID', paidAt=?, updatedAt=? WHERE id=?", [timestamp, timestamp, invoiceId])
    }

    createAuditLog({ userId, clinicId, action: 'RECORDED_PAYMENT', entity: 'Payment', entityId: paymentId,
      newData: { invoiceId, amount: input.amount, method: input.method } })

    return res.json({ success: true, data: { id: paymentId }, message: 'تم تسجيل الدفع بنجاح' })
  } catch (err: any) {
    console.error('[Billing] payment error:', err)
    return res.status(500).json({ success: false, error: 'فشل تسجيل الدفع' })
  }
})

// ═══════════════════════════════════════
// PATCH /api/billing/invoices/:id/status
// ═══════════════════════════════════════

router.patch('/invoices/:id/status', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const userId = req.user!.id
    const { id } = req.params
    const { status } = req.body

    const invoice = dbGet<any>('SELECT id, status FROM Invoice WHERE id=? AND clinicId=?', [id, clinicId])
    if (!invoice) return res.status(404).json({ success: false, error: 'الفاتورة غير موجودة' })

    const fields: string[] = ['status = ?', 'updatedAt = ?']
    const vals: any[] = [status, now()]

    if (status === 'SENT') { fields.push('sentAt = ?'); vals.push(now()) }
    if (status === 'PAID') { fields.push('paidAt = ?'); vals.push(now()) }

    vals.push(id)
    dbRun(`UPDATE Invoice SET ${fields.join(', ')} WHERE id=?`, vals)

    createAuditLog({ userId, clinicId, action: 'UPDATED_INVOICE_STATUS', entity: 'Invoice', entityId: id,
      oldData: { status: invoice.status }, newData: { status } })

    return res.json({ success: true, data: { id }, message: 'تم تحديث حالة الفاتورة' })
  } catch (err: any) {
    console.error('[Billing] status error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحديث حالة الفاتورة' })
  }
})

export default router
