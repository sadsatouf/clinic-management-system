import { Router, Response } from 'express'
import { dbAll, dbGet } from '../db'
import { AuthRequest, authMiddleware } from '../middleware/auth'
import { clinicMiddleware } from '../middleware/clinic'

const router = Router()
router.use(authMiddleware)
router.use(clinicMiddleware)

// ═══════════════════════════════════════
// GET /api/dashboard/stats
// ═══════════════════════════════════════

router.get('/stats', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const n = new Date()
    const startOfDay = new Date(n.getFullYear(), n.getMonth(), n.getDate()).toISOString()
    const endOfDay = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1).toISOString()
    const yesterday = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 1).toISOString()
    const startOfMonth = new Date(n.getFullYear(), n.getMonth(), 1).toISOString()

    const todayAppointments = (dbGet<any>(
      'SELECT COUNT(*) as c FROM Appointment WHERE clinicId=? AND deletedAt IS NULL AND scheduledAt >= ? AND scheduledAt < ?',
      [clinicId, startOfDay, endOfDay]
    ))?.c || 0

    const yesterdayAppointments = (dbGet<any>(
      'SELECT COUNT(*) as c FROM Appointment WHERE clinicId=? AND deletedAt IS NULL AND scheduledAt >= ? AND scheduledAt < ?',
      [clinicId, yesterday, startOfDay]
    ))?.c || 0

    const patientsSeen = (dbGet<any>(
      "SELECT COUNT(*) as c FROM Appointment WHERE clinicId=? AND deletedAt IS NULL AND scheduledAt >= ? AND scheduledAt < ? AND status IN ('COMPLETED','IN_PROGRESS')",
      [clinicId, startOfDay, endOfDay]
    ))?.c || 0

    const todayRev = (dbGet<any>(
      "SELECT COALESCE(SUM(total),0) as t FROM Invoice WHERE clinicId=? AND status='PAID' AND paidAt >= ? AND paidAt < ?",
      [clinicId, startOfDay, endOfDay]
    ))?.t || 0

    const yesterdayRev = (dbGet<any>(
      "SELECT COALESCE(SUM(total),0) as t FROM Invoice WHERE clinicId=? AND status='PAID' AND paidAt >= ? AND paidAt < ?",
      [clinicId, yesterday, startOfDay]
    ))?.t || 0

    const pendingData = dbGet<any>(
      "SELECT COUNT(*) as c, COALESCE(SUM(total),0) as t FROM Invoice WHERE clinicId=? AND status IN ('SENT','DRAFT')",
      [clinicId]
    )

    const newPatientsMonth = (dbGet<any>(
      'SELECT COUNT(*) as c FROM Patient WHERE clinicId=? AND deletedAt IS NULL AND createdAt >= ?',
      [clinicId, startOfMonth]
    ))?.c || 0

    const totalDoctors = (dbGet<any>(
      "SELECT COUNT(*) as c FROM Staff s JOIN User u ON s.userId = u.id WHERE s.clinicId=? AND u.role='DOCTOR' AND u.isActive=1",
      [clinicId]
    ))?.c || 0

    const busyDoctors = (dbGet<any>(
      `SELECT COUNT(DISTINCT s.id) as c FROM Staff s
       JOIN User u ON s.userId = u.id
       JOIN Appointment a ON a.doctorId = s.id
       WHERE s.clinicId=? AND u.role='DOCTOR' AND u.isActive=1 AND a.scheduledAt >= ? AND a.scheduledAt < ? AND a.deletedAt IS NULL`,
      [clinicId, startOfDay, endOfDay]
    ))?.c || 0

    const revTrend = yesterdayRev > 0 ? Math.round(((todayRev - yesterdayRev) / yesterdayRev) * 100) : 0
    const aptTrend = yesterdayAppointments > 0 ? Math.round(((todayAppointments - yesterdayAppointments) / yesterdayAppointments) * 100) : 0
    const utilization = totalDoctors > 0 ? Math.round((busyDoctors / totalDoctors) * 100) : 0

    return res.json({
      success: true,
      data: {
        todayAppointments,
        todayAppointmentsTrend: aptTrend,
        patientsSeen,
        todayRevenue: todayRev,
        todayRevenueTrend: revTrend,
        pendingInvoices: pendingData?.c || 0,
        pendingInvoicesAmount: pendingData?.t || 0,
        newPatientsMonth,
        doctorUtilization: utilization,
      },
    })
  } catch (err) {
    console.error('[Dashboard] stats error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل الإحصائيات' })
  }
})

// ═══════════════════════════════════════
// GET /api/dashboard/queue
// ═══════════════════════════════════════

router.get('/queue', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const n = new Date()
    const startOfDay = new Date(n.getFullYear(), n.getMonth(), n.getDate()).toISOString()
    const endOfDay = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1).toISOString()

    const rows = dbAll<any>(
      `SELECT a.id, a.scheduledAt, a.status, a.type,
        p.name as p_name, p.nameAr as p_nameAr,
        u.name as d_name, u.nameAr as d_nameAr
       FROM Appointment a
       LEFT JOIN Patient p ON a.patientId = p.id
       LEFT JOIN Staff s ON a.doctorId = s.id
       LEFT JOIN User u ON s.userId = u.id
       WHERE a.clinicId=? AND a.deletedAt IS NULL AND a.scheduledAt >= ? AND a.scheduledAt < ?
         AND a.status IN ('PENDING','CONFIRMED','IN_PROGRESS')
       ORDER BY a.scheduledAt ASC LIMIT 10`,
      [clinicId, startOfDay, endOfDay]
    )

    const queue = rows.map(apt => {
      const scheduled = new Date(apt.scheduledAt)
      const waitMinutes = (apt.status === 'PENDING' || apt.status === 'CONFIRMED')
        ? Math.max(0, Math.round((n.getTime() - scheduled.getTime()) / 60000))
        : 0

      return {
        id: apt.id,
        patientName: apt.p_name,
        patientNameAr: apt.p_nameAr,
        doctorName: apt.d_name,
        doctorNameAr: apt.d_nameAr,
        scheduledAt: scheduled.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }),
        status: apt.status,
        type: apt.type,
        waitMinutes,
      }
    })

    return res.json({ success: true, data: queue })
  } catch (err) {
    console.error('[Dashboard] queue error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل قائمة الانتظار' })
  }
})

// ═══════════════════════════════════════
// GET /api/dashboard/schedule
// ═══════════════════════════════════════

router.get('/schedule', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const n = new Date()
    const startOfDay = new Date(n.getFullYear(), n.getMonth(), n.getDate()).toISOString()
    const endOfDay = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1).toISOString()

    const doctors = dbAll<any>(
      `SELECT s.id, u.nameAr
       FROM Staff s JOIN User u ON s.userId = u.id
       WHERE s.clinicId=? AND u.role='DOCTOR' AND u.isActive=1`,
      [clinicId]
    )

    const items = doctors.map(doc => {
      const apts = dbAll<any>(
        `SELECT a.id, a.status, a.scheduledAt, p.nameAr as p_nameAr
         FROM Appointment a LEFT JOIN Patient p ON a.patientId = p.id
         WHERE a.doctorId=? AND a.scheduledAt >= ? AND a.scheduledAt < ? AND a.deletedAt IS NULL
         ORDER BY a.scheduledAt ASC`,
        [doc.id, startOfDay, endOfDay]
      )
      return {
        id: doc.id,
        nameAr: doc.nameAr,
        appointments: apts.map(a => ({
          id: a.id, status: a.status, scheduledAt: a.scheduledAt, patientNameAr: a.p_nameAr,
        })),
      }
    })

    return res.json({ success: true, data: items })
  } catch (err) {
    console.error('[Dashboard] schedule error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل الجدول' })
  }
})

// ═══════════════════════════════════════
// GET /api/dashboard/billing-stats
// ═══════════════════════════════════════

router.get('/billing-stats', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const n = new Date()
    const startOfDay = new Date(n.getFullYear(), n.getMonth(), n.getDate()).toISOString()
    const endOfDay = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1).toISOString()
    const yesterday = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 1).toISOString()
    const startOfWeek = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 7).toISOString()
    const startOfMonth = new Date(n.getFullYear(), n.getMonth(), 1).toISOString()
    const lastMonthStart = new Date(n.getFullYear(), n.getMonth() - 1, 1).toISOString()
    const lastMonthEnd = new Date(n.getFullYear(), n.getMonth(), 0, 23, 59, 59).toISOString()

    const paid = `clinicId=? AND status='PAID'`
    const todayVal = (dbGet<any>(`SELECT COALESCE(SUM(total),0) as t FROM Invoice WHERE ${paid} AND paidAt >= ? AND paidAt < ?`, [clinicId, startOfDay, endOfDay]))?.t || 0
    const yesterdayVal = (dbGet<any>(`SELECT COALESCE(SUM(total),0) as t FROM Invoice WHERE ${paid} AND paidAt >= ? AND paidAt < ?`, [clinicId, yesterday, startOfDay]))?.t || 0
    const weekVal = (dbGet<any>(`SELECT COALESCE(SUM(total),0) as t FROM Invoice WHERE ${paid} AND paidAt >= ? AND paidAt < ?`, [clinicId, startOfWeek, endOfDay]))?.t || 0
    const monthVal = (dbGet<any>(`SELECT COALESCE(SUM(total),0) as t FROM Invoice WHERE ${paid} AND paidAt >= ? AND paidAt < ?`, [clinicId, startOfMonth, endOfDay]))?.t || 0
    const lastMonthVal = (dbGet<any>(`SELECT COALESCE(SUM(total),0) as t FROM Invoice WHERE ${paid} AND paidAt >= ? AND paidAt < ?`, [clinicId, lastMonthStart, lastMonthEnd]))?.t || 0
    const outstandingVal = (dbGet<any>("SELECT COALESCE(SUM(total),0) as t FROM Invoice WHERE clinicId=? AND status IN ('SENT','DRAFT')", [clinicId]))?.t || 0
    const overdueCount = (dbGet<any>("SELECT COUNT(*) as c FROM Invoice WHERE clinicId=? AND status='OVERDUE'", [clinicId]))?.c || 0

    const todayTrend = yesterdayVal > 0 ? Math.round(((todayVal - yesterdayVal) / yesterdayVal) * 100) : 0
    const monthTrend = lastMonthVal > 0 ? Math.round(((monthVal - lastMonthVal) / lastMonthVal) * 100) : 0

    return res.json({
      success: true,
      data: { todayRevenue: todayVal, todayTrend, weekRevenue: weekVal, monthRevenue: monthVal, monthTrend, outstanding: outstandingVal, overdueCount },
    })
  } catch (err) {
    console.error('[Dashboard] billing-stats error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل إحصائيات الفوترة' })
  }
})

// ═══════════════════════════════════════
// GET /api/dashboard/recent-invoices
// ═══════════════════════════════════════

router.get('/recent-invoices', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const limit = Number(req.query.limit) || 10

    const rows = dbAll<any>(
      `SELECT i.id, i.referenceNumber, i.status, i.total, i.createdAt, p.nameAr as p_nameAr
       FROM Invoice i LEFT JOIN Patient p ON i.patientId = p.id
       WHERE i.clinicId=?
       ORDER BY i.createdAt DESC LIMIT ?`,
      [clinicId, limit]
    )

    const data = rows.map(r => ({
      id: r.id, referenceNumber: r.referenceNumber, status: r.status, total: r.total, createdAt: r.createdAt,
      patient: { nameAr: r.p_nameAr },
    }))

    return res.json({ success: true, data })
  } catch (err) {
    console.error('[Dashboard] recent-invoices error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل الفواتير الأخيرة' })
  }
})

// ═══════════════════════════════════════
// GET /api/dashboard/reports
// ═══════════════════════════════════════

router.get('/reports', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const n = new Date()
    const startOfMonth = new Date(n.getFullYear(), n.getMonth(), 1).toISOString()
    const lastMonthStart = new Date(n.getFullYear(), n.getMonth() - 1, 1).toISOString()
    const lastMonthEnd = new Date(n.getFullYear(), n.getMonth(), 0, 23, 59, 59).toISOString()
    const startOfYear = new Date(n.getFullYear(), 0, 1).toISOString()

    // Financial
    const monthPaid = dbGet<any>(`SELECT COALESCE(SUM(total),0) as t, COUNT(*) as c FROM Invoice WHERE clinicId=? AND status='PAID' AND paidAt >= ?`, [clinicId, startOfMonth])
    const lastMonthPaid = dbGet<any>(`SELECT COALESCE(SUM(total),0) as t FROM Invoice WHERE clinicId=? AND status='PAID' AND paidAt >= ? AND paidAt <= ?`, [clinicId, lastMonthStart, lastMonthEnd])
    const totalPaid = dbGet<any>(`SELECT COALESCE(SUM(total),0) as t, COUNT(*) as c FROM Invoice WHERE clinicId=? AND status='PAID'`, [clinicId])
    const totalSent = dbGet<any>(`SELECT COALESCE(SUM(total),0) as t, COUNT(*) as c FROM Invoice WHERE clinicId=? AND status IN ('SENT','PAID','OVERDUE')`, [clinicId])
    const overdueCount = (dbGet<any>(`SELECT COUNT(*) as c FROM Invoice WHERE clinicId=? AND status='OVERDUE'`, [clinicId]))?.c || 0

    const paymentsByMethod = dbAll<any>('SELECT method, COALESCE(SUM(amount),0) as total FROM Payment WHERE clinicId=? AND paidAt >= ? GROUP BY method', [clinicId, startOfMonth])

    const monthRev = monthPaid?.t || 0
    const lastMonthRev = lastMonthPaid?.t || 0
    const monthTrend = lastMonthRev > 0 ? Math.round(((monthRev - lastMonthRev) / lastMonthRev) * 100) : 0
    const avgInvoice = totalPaid?.c > 0 ? Math.round((totalPaid?.t || 0) / totalPaid.c) : 0
    const totalBilled = totalSent?.t || 1
    const totalCollected = totalPaid?.t || 0
    const collectionRate = Math.round((totalCollected / totalBilled) * 100)

    const methodLabels: Record<string, string> = { CASH: 'نقداً', CARD: 'بطاقة ائتمان', INSURANCE: 'تأمين', TRANSFER: 'تحويل بنكي' }
    const totalMethodAmount = paymentsByMethod.reduce((s: number, p: any) => s + (p.total || 0), 0) || 1
    const byPaymentMethod = paymentsByMethod.map((p: any) => ({
      label: methodLabels[p.method] || p.method,
      amount: p.total || 0,
      pct: Math.round(((p.total || 0) / totalMethodAmount) * 100),
    }))

    // Monthly revenue trend
    const yearInvoices = dbAll<any>(`SELECT total, paidAt FROM Invoice WHERE clinicId=? AND status='PAID' AND paidAt >= ?`, [clinicId, startOfYear])
    const monthlyMap = new Map<number, number>()
    for (let m = 0; m < 12; m++) monthlyMap.set(m, 0)
    yearInvoices.forEach(inv => {
      if (inv.paidAt) {
        const m = new Date(inv.paidAt).getMonth()
        monthlyMap.set(m, (monthlyMap.get(m) || 0) + inv.total)
      }
    })
    const monthlyRevenue = Array.from(monthlyMap.entries()).map(([month, amount]) => ({ month, amount }))

    // Clinical
    const totalPatients = (dbGet<any>('SELECT COUNT(*) as c FROM Patient WHERE clinicId=? AND deletedAt IS NULL', [clinicId]))?.c || 0
    const newPatientsMonth = (dbGet<any>('SELECT COUNT(*) as c FROM Patient WHERE clinicId=? AND deletedAt IS NULL AND createdAt >= ?', [clinicId, startOfMonth]))?.c || 0
    const totalRecords = (dbGet<any>('SELECT COUNT(*) as c FROM MedicalRecord WHERE clinicId=? AND deletedAt IS NULL', [clinicId]))?.c || 0
    const totalPrescriptions = (dbGet<any>('SELECT COUNT(*) as c FROM Prescription WHERE clinicId=?', [clinicId]))?.c || 0
    const avgVisitsPerPatient = totalPatients > 0 ? Math.round((totalRecords / totalPatients) * 10) / 10 : 0

    // Operational
    const monthAppts = (dbGet<any>('SELECT COUNT(*) as c FROM Appointment WHERE clinicId=? AND deletedAt IS NULL AND scheduledAt >= ?', [clinicId, startOfMonth]))?.c || 0
    const lastMonthAppts = (dbGet<any>('SELECT COUNT(*) as c FROM Appointment WHERE clinicId=? AND deletedAt IS NULL AND scheduledAt >= ? AND scheduledAt <= ?', [clinicId, lastMonthStart, lastMonthEnd]))?.c || 0
    const noShowAppts = (dbGet<any>("SELECT COUNT(*) as c FROM Appointment WHERE clinicId=? AND deletedAt IS NULL AND scheduledAt >= ? AND status='NO_SHOW'", [clinicId, startOfMonth]))?.c || 0

    const completedAppts = dbAll<any>("SELECT duration FROM Appointment WHERE clinicId=? AND deletedAt IS NULL AND scheduledAt >= ? AND status='COMPLETED'", [clinicId, startOfMonth])
    const monthApptsTrend = lastMonthAppts > 0 ? Math.round(((monthAppts - lastMonthAppts) / lastMonthAppts) * 100) : 0
    const noShowRate = monthAppts > 0 ? Math.round((noShowAppts / monthAppts) * 100) : 0
    const avgDuration = completedAppts.length > 0 ? Math.round(completedAppts.reduce((s: number, a: any) => s + a.duration, 0) / completedAppts.length) : 30

    const apptsByStatus = dbAll<any>('SELECT status, COUNT(*) as c FROM Appointment WHERE clinicId=? AND deletedAt IS NULL AND scheduledAt >= ? GROUP BY status', [clinicId, startOfMonth])
    const statusLabels: Record<string, string> = { COMPLETED: 'مكتمل', CONFIRMED: 'مؤكد', PENDING: 'معلق', CANCELLED: 'ملغي', NO_SHOW: 'عدم حضور', IN_PROGRESS: 'قيد التنفيذ' }
    const appointmentsByStatus = apptsByStatus.map((s: any) => ({
      status: s.status, label: statusLabels[s.status] || s.status, count: s.c,
      pct: monthAppts > 0 ? Math.round((s.c / monthAppts) * 100 * 10) / 10 : 0,
    }))

    // Peak hours
    const monthAppointments = dbAll<any>('SELECT scheduledAt FROM Appointment WHERE clinicId=? AND deletedAt IS NULL AND scheduledAt >= ?', [clinicId, startOfMonth])
    const hourMap = new Map<number, number>()
    for (let h = 8; h <= 17; h++) hourMap.set(h, 0)
    monthAppointments.forEach((a: any) => {
      const h = new Date(a.scheduledAt).getHours()
      if (h >= 8 && h <= 17) hourMap.set(h, (hourMap.get(h) || 0) + 1)
    })
    const peakHours = Array.from(hourMap.entries()).map(([hour, count]) => ({ hour, count }))

    return res.json({
      success: true,
      data: {
        financial: { monthRevenue: monthRev, monthTrend, avgInvoice, collectionRate, collectionTrend: 0, overdueCount, byPaymentMethod, monthlyRevenue },
        clinical: { totalPatients, newPatientsThisMonth: newPatientsMonth, totalRecords, totalPrescriptions, avgVisitsPerPatient },
        operational: { monthAppointments: monthAppts, monthAppointmentsTrend: monthApptsTrend, noShowRate, avgDuration, appointmentsByStatus, peakHours },
      },
    })
  } catch (err) {
    console.error('[Dashboard] reports error:', err)
    return res.status(500).json({ success: false, error: 'فشل تحميل بيانات التقارير' })
  }
})

export default router
