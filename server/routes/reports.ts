import { Router, Response } from 'express'
import { dbAll, dbGet, fromJson } from '../db'
import { AuthRequest, authMiddleware } from '../middleware/auth'
import { clinicMiddleware } from '../middleware/clinic'

const router = Router()
router.use(authMiddleware)
router.use(clinicMiddleware)

const monthNamesEn = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const monthNamesAr = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
const dayNamesEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const dayNamesAr = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']

interface DiagnosisEntry { icd10Code?: string; description?: string; descriptionAr?: string; isPrimary?: boolean; severity?: string }
interface VitalsEntry { bp_systolic?: number | null; bp_diastolic?: number | null; heartRate?: number | null; temp?: number | null; weight?: number | null; height?: number | null; bmi?: number | null; o2sat?: number | null }
interface LineItemEntry { type?: string; description?: string; descriptionAr?: string; qty?: number; unitPrice?: number; total?: number }

// ═══════════════════════════════════════
// GET /api/reports/monthly
// ═══════════════════════════════════════

router.get('/monthly', (req: AuthRequest, res: Response) => {
  try {
    const clinicId = req.clinicId!
    const month = Number(req.query.month) || (new Date().getMonth() + 1)
    const year = Number(req.query.year) || new Date().getFullYear()

    if (month < 1 || month > 12) {
      return res.status(400).json({ success: false, error: 'Invalid month (1-12)' })
    }
    if (year < 2000 || year > 2100) {
      return res.status(400).json({ success: false, error: 'Invalid year' })
    }

    const startDate = new Date(year, month - 1, 1, 0, 0, 0)
    const endDate = new Date(year, month, 0, 23, 59, 59)
    const daysInMonth = endDate.getDate()
    const startISO = startDate.toISOString()
    const endISO = endDate.toISOString()

    // ── FETCH ALL DATA ──
    const appointments = dbAll<any>(
      `SELECT a.*, u.name as d_name, u.nameAr as d_nameAr
       FROM Appointment a
       LEFT JOIN Staff s ON a.doctorId = s.id
       LEFT JOIN User u ON s.userId = u.id
       WHERE a.clinicId=? AND a.scheduledAt >= ? AND a.scheduledAt <= ? AND a.deletedAt IS NULL`,
      [clinicId, startISO, endISO]
    )

    const allActivePatients = (dbGet<any>('SELECT COUNT(*) as c FROM Patient WHERE clinicId=? AND deletedAt IS NULL AND isActive=1', [clinicId]))?.c || 0
    const newPatientsCount = (dbGet<any>('SELECT COUNT(*) as c FROM Patient WHERE clinicId=? AND registeredAt >= ? AND registeredAt <= ? AND deletedAt IS NULL', [clinicId, startISO, endISO]))?.c || 0
    const newPatientIds = dbAll<any>('SELECT id FROM Patient WHERE clinicId=? AND registeredAt >= ? AND registeredAt <= ? AND deletedAt IS NULL', [clinicId, startISO, endISO])
    const withInsurance = (dbGet<any>('SELECT COUNT(*) as c FROM InsuranceInfo WHERE clinicId=? AND isActive=1', [clinicId]))?.c || 0
    const patientDetails = dbAll<any>('SELECT gender, bloodType FROM Patient WHERE clinicId=? AND deletedAt IS NULL AND isActive=1', [clinicId])

    const records = dbAll<any>(
      `SELECT mr.*, u.name as d_name, u.nameAr as d_nameAr,
        rx.id as rx_id, rx.medications as rx_meds
       FROM MedicalRecord mr
       LEFT JOIN Staff s ON mr.doctorId = s.id
       LEFT JOIN User u ON s.userId = u.id
       LEFT JOIN Prescription rx ON rx.medicalRecordId = mr.id
       WHERE mr.clinicId=? AND mr.createdAt >= ? AND mr.createdAt <= ? AND mr.deletedAt IS NULL`,
      [clinicId, startISO, endISO]
    )

    const invoices = dbAll<any>(
      `SELECT i.*, p.name as p_name, p.nameAr as p_nameAr
       FROM Invoice i LEFT JOIN Patient p ON i.patientId = p.id
       WHERE i.clinicId=? AND i.createdAt >= ? AND i.createdAt <= ?`,
      [clinicId, startISO, endISO]
    )

    const payments = dbAll<any>('SELECT * FROM Payment WHERE clinicId=? AND paidAt >= ? AND paidAt <= ?', [clinicId, startISO, endISO])

    const staffList = dbAll<any>(
      `SELECT s.*, u.name as u_name, u.nameAr as u_nameAr, u.role as u_role, u.isActive as u_isActive
       FROM Staff s JOIN User u ON s.userId = u.id WHERE s.clinicId=?`,
      [clinicId]
    )

    const clinic = dbGet<any>('SELECT * FROM Clinic WHERE id=?', [clinicId])

    // ── APPOINTMENTS ──
    const aptByStatus = { completed: 0, cancelled: 0, noShow: 0, pending: 0, confirmed: 0, inProgress: 0 }
    const aptByType = { consultation: 0, followUp: 0, procedure: 0, emergency: 0, checkup: 0 }
    const typeMap: Record<string, keyof typeof aptByType> = { CONSULTATION: 'consultation', FOLLOW_UP: 'followUp', PROCEDURE: 'procedure', EMERGENCY: 'emergency', CHECKUP: 'checkup' }
    const statusMap: Record<string, keyof typeof aptByStatus> = { COMPLETED: 'completed', CANCELLED: 'cancelled', NO_SHOW: 'noShow', PENDING: 'pending', CONFIRMED: 'confirmed', IN_PROGRESS: 'inProgress' }
    const aptByDayMap: Record<number, number> = {}
    const aptByDoctorMap: Record<string, { name: string; nameAr: string; total: number; completed: number; cancelled: number; noShow: number }> = {}
    const dayOfWeekCounts: Record<number, number> = {}
    const hourCounts: Record<number, number> = {}
    let totalDuration = 0

    for (const apt of appointments) {
      const sKey = statusMap[apt.status]; if (sKey) aptByStatus[sKey]++
      const tKey = typeMap[apt.type]; if (tKey) aptByType[tKey]++
      const day = new Date(apt.scheduledAt).getDate(); aptByDayMap[day] = (aptByDayMap[day] || 0) + 1
      const dow = new Date(apt.scheduledAt).getDay(); dayOfWeekCounts[dow] = (dayOfWeekCounts[dow] || 0) + 1
      const hour = new Date(apt.scheduledAt).getHours(); hourCounts[hour] = (hourCounts[hour] || 0) + 1
      totalDuration += apt.duration
      const did = apt.doctorId
      if (!aptByDoctorMap[did]) aptByDoctorMap[did] = { name: apt.d_name, nameAr: apt.d_nameAr, total: 0, completed: 0, cancelled: 0, noShow: 0 }
      aptByDoctorMap[did].total++
      if (apt.status === 'COMPLETED') aptByDoctorMap[did].completed++
      if (apt.status === 'CANCELLED') aptByDoctorMap[did].cancelled++
      if (apt.status === 'NO_SHOW') aptByDoctorMap[did].noShow++
    }

    const aptTotal = appointments.length
    const byDay = Array.from({ length: daysInMonth }, (_, i) => ({ day: i + 1, count: aptByDayMap[i + 1] || 0 }))
    const byDoctor = Object.entries(aptByDoctorMap).map(([doctorId, d]) => ({
      doctorId, doctorName: d.name, doctorNameAr: d.nameAr,
      total: d.total, completed: d.completed, cancelled: d.cancelled, noShow: d.noShow,
      noShowRate: d.total > 0 ? Math.round((d.noShow / d.total) * 100 * 10) / 10 : 0,
    })).sort((a, b) => b.total - a.total)

    let peakDow = 0, peakDowCount = 0
    for (const [dowStr, count] of Object.entries(dayOfWeekCounts)) { if (count > peakDowCount) { peakDow = Number(dowStr); peakDowCount = count } }
    let peakHourVal = 0, peakHourCount = 0
    for (const [hourStr, count] of Object.entries(hourCounts)) { if (count > peakHourCount) { peakHourVal = Number(hourStr); peakHourCount = count } }

    // ── PATIENTS ──
    const newPatIdSet = new Set(newPatientIds.map((p: any) => p.id))
    const patientsWithAppts = new Set(appointments.map((a: any) => a.patientId))
    const returningPatients = [...patientsWithAppts].filter(id => !newPatIdSet.has(id))
    const totalSeen = patientsWithAppts.size
    let maleCount = 0, femaleCount = 0, unknownGender = 0
    const btMap: Record<string, number> = {}
    for (const p of patientDetails) {
      if (p.gender === 'MALE') maleCount++; else if (p.gender === 'FEMALE') femaleCount++; else unknownGender++
      if (p.bloodType) btMap[p.bloodType] = (btMap[p.bloodType] || 0) + 1
    }

    // ── MEDICAL RECORDS ──
    let withPrescriptions = 0, withSickLeave = 0
    const vitalsAccum: Record<string, number[]> = { bp_systolic: [], bp_diastolic: [], heartRate: [], temp: [], bmi: [], o2sat: [] }
    const diagCounts: Record<string, { icd10Code: string; description: string; descriptionAr: string; count: number }> = {}
    const procCounts: Record<string, number> = {}
    const recByDoctorMap: Record<string, { name: string; nameAr: string; count: number }> = {}

    for (const rec of records) {
      if (rec.rx_id) withPrescriptions++
      if (typeof rec.sickLeaveDays === 'number' && rec.sickLeaveDays > 0) withSickLeave++

      const vitals = fromJson<VitalsEntry | null>(rec.vitals, null)
      if (vitals) {
        if (typeof vitals.bp_systolic === 'number') vitalsAccum.bp_systolic.push(vitals.bp_systolic)
        if (typeof vitals.bp_diastolic === 'number') vitalsAccum.bp_diastolic.push(vitals.bp_diastolic)
        if (typeof vitals.heartRate === 'number') vitalsAccum.heartRate.push(vitals.heartRate)
        if (typeof vitals.temp === 'number') vitalsAccum.temp.push(vitals.temp)
        if (typeof vitals.bmi === 'number') vitalsAccum.bmi.push(vitals.bmi)
        if (typeof vitals.o2sat === 'number') vitalsAccum.o2sat.push(vitals.o2sat)
      }

      const diags: DiagnosisEntry[] = fromJson(rec.diagnoses, [])
      for (const d of diags) {
        const code = d.icd10Code || 'UNKNOWN'
        if (!diagCounts[code]) diagCounts[code] = { icd10Code: code, description: d.description || '', descriptionAr: d.descriptionAr || '', count: 0 }
        diagCounts[code].count++
      }

      const procedures: string[] = fromJson(rec.proceduresJson, [])
      for (const proc of procedures) procCounts[proc] = (procCounts[proc] || 0) + 1

      const dId = rec.doctorId
      if (!recByDoctorMap[dId]) recByDoctorMap[dId] = { name: rec.d_name, nameAr: rec.d_nameAr, count: 0 }
      recByDoctorMap[dId].count++
    }

    const avg = (arr: number[]) => arr.length > 0 ? Math.round((arr.reduce((s, v) => s + v, 0) / arr.length) * 10) / 10 : null
    const topDiagnoses = Object.values(diagCounts).sort((a, b) => b.count - a.count).slice(0, 10)
    const topProcedures = Object.entries(procCounts).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 5)

    // ── FINANCIAL ──
    let totalRevenue = 0
    const methodAmounts: Record<string, number> = { CASH: 0, CARD: 0, INSURANCE: 0, TRANSFER: 0 }
    const dailyRevMap: Record<number, number> = {}
    for (const pay of payments) {
      totalRevenue += pay.amount
      if (pay.method in methodAmounts) methodAmounts[pay.method] += pay.amount
      const payDay = new Date(pay.paidAt).getDate()
      dailyRevMap[payDay] = (dailyRevMap[payDay] || 0) + pay.amount
    }

    let totalInvoiced = 0, totalOutstanding = 0, totalOverdue = 0, totalTax = 0, totalDiscount = 0, totalInsurance = 0
    const invByStatus = { draft: 0, sent: 0, paid: 0, overdue: 0, cancelled: 0 }
    const invStatusMap: Record<string, keyof typeof invByStatus> = { DRAFT: 'draft', SENT: 'sent', PAID: 'paid', OVERDUE: 'overdue', CANCELLED: 'cancelled' }
    const invByDoctorMap: Record<string, { name: string; nameAr: string; count: number; revenue: number }> = {}
    const svcTypeMap: Record<string, { count: number; total: number }> = {}
    const patientRevMap: Record<string, { name: string; nameAr: string; paid: number; visits: number }> = {}

    for (const inv of invoices) {
      totalInvoiced += inv.total; totalTax += inv.taxAmount; totalDiscount += inv.discountAmount; totalInsurance += inv.insuranceAmount
      const sKey = invStatusMap[inv.status]; if (sKey) invByStatus[sKey]++
      if (['SENT', 'OVERDUE'].includes(inv.status)) totalOutstanding += inv.total
      if (inv.status === 'OVERDUE') totalOverdue += inv.total

      const dId = inv.doctorId
      if (dId) {
        if (!invByDoctorMap[dId]) {
          const staffDoc = staffList.find((st: any) => st.id === dId)
          invByDoctorMap[dId] = { name: staffDoc?.u_name || 'Unknown', nameAr: staffDoc?.u_nameAr || 'غير معروف', count: 0, revenue: 0 }
        }
        invByDoctorMap[dId].count++; invByDoctorMap[dId].revenue += inv.total
      }

      const items: LineItemEntry[] = fromJson(inv.lineItems, [])
      for (const item of items) {
        const t = item.type || 'OTHER'
        if (!svcTypeMap[t]) svcTypeMap[t] = { count: 0, total: 0 }
        svcTypeMap[t].count++; svcTypeMap[t].total += item.total || 0
      }

      // Get payments for this invoice
      const invPayments = payments.filter(p => p.invoiceId === inv.id)
      const pId = inv.patientId
      if (!patientRevMap[pId]) patientRevMap[pId] = { name: inv.p_name, nameAr: inv.p_nameAr, paid: 0, visits: 0 }
      patientRevMap[pId].visits++
      for (const pay of invPayments) patientRevMap[pId].paid += pay.amount
    }

    const finByDoctor = Object.entries(invByDoctorMap).map(([, d]) => ({
      doctorName: d.name, doctorNameAr: d.nameAr, invoiceCount: d.count, totalRevenue: d.revenue,
      avgPerAppointment: d.count > 0 ? Math.round(d.revenue / d.count) : 0,
    })).sort((a, b) => b.totalRevenue - a.totalRevenue)

    const finByService = Object.entries(svcTypeMap).map(([type, v]) => ({ type, count: v.count, total: v.total })).sort((a, b) => b.total - a.total)
    const dailyRevenue = Array.from({ length: daysInMonth }, (_, i) => ({ day: i + 1, amount: dailyRevMap[i + 1] || 0 }))
    const topPatients = Object.values(patientRevMap).sort((a, b) => b.paid - a.paid).slice(0, 5).map(p => ({ patientName: p.name, patientNameAr: p.nameAr, totalPaid: p.paid, visitCount: p.visits }))

    // ── STAFF ──
    const activeStaff = staffList.filter((s: any) => s.u_isActive === 1)
    const roleCountMap: Record<string, number> = {}
    for (const s of activeStaff) roleCountMap[s.u_role] = (roleCountMap[s.u_role] || 0) + 1

    const doctorStaff = activeStaff.filter((s: any) => s.u_role === 'DOCTOR')
    const doctorPerformance = doctorStaff.map((doc: any) => {
      const docApts = appointments.filter((a: any) => a.doctorId === doc.id)
      const docCompleted = docApts.filter((a: any) => a.status === 'COMPLETED')
      const docNoShows = docApts.filter((a: any) => a.status === 'NO_SHOW')
      const docRecords = records.filter((r: any) => r.doctorId === doc.id)
      const docInvs = invoices.filter((i: any) => i.doctorId === doc.id)
      let docRevenue = 0
      for (const inv2 of docInvs) {
        const invPays = payments.filter(p => p.invoiceId === inv2.id)
        for (const pay of invPays) docRevenue += pay.amount
      }
      const totalDocDuration = docApts.reduce((s: number, a: any) => s + a.duration, 0)
      const workingDays = Math.min(daysInMonth, 22)
      const availableMinutes = workingDays * 8 * 60
      const utilization = availableMinutes > 0 ? Math.round((totalDocDuration / availableMinutes) * 100 * 10) / 10 : 0

      return {
        doctorId: doc.id, doctorName: doc.u_name, doctorNameAr: doc.u_nameAr,
        specialization: doc.specialization, appointments: docApts.length, completed: docCompleted.length,
        noShows: docNoShows.length, noShowRate: docApts.length > 0 ? Math.round((docNoShows.length / docApts.length) * 100 * 10) / 10 : 0,
        medicalRecords: docRecords.length, revenue: docRevenue,
        avgAppointmentDuration: docApts.length > 0 ? Math.round(totalDocDuration / docApts.length) : 0,
        utilizationRate: utilization,
      }
    }).sort((a: any, b: any) => b.appointments - a.appointments)

    // ── ASSEMBLE ──
    return res.json({
      success: true,
      data: {
        period: { month, year, monthName: monthNamesEn[month - 1], monthNameAr: monthNamesAr[month - 1], startDate, endDate, daysInMonth },
        clinic: {
          name: clinic?.name || '', nameAr: clinic?.nameAr || '', address: clinic?.address || null,
          phone: clinic?.phone || null, email: clinic?.email || null, licenseNumber: clinic?.licenseNumber || null,
          currency: clinic?.defaultCurrency || 'SAR', taxRate: clinic?.taxRate ?? 15, logo: clinic?.logo || null,
        },
        generatedAt: new Date(),
        generatedBy: req.user!.name,
        appointments: {
          total: aptTotal, byStatus: aptByStatus, byType: aptByType,
          completionRate: aptTotal > 0 ? Math.round((aptByStatus.completed / aptTotal) * 100 * 10) / 10 : 0,
          cancellationRate: aptTotal > 0 ? Math.round((aptByStatus.cancelled / aptTotal) * 100 * 10) / 10 : 0,
          noShowRate: aptTotal > 0 ? Math.round((aptByStatus.noShow / aptTotal) * 100 * 10) / 10 : 0,
          avgDurationMinutes: aptTotal > 0 ? Math.round(totalDuration / aptTotal) : 0,
          byDay, byDoctor,
          peakDay: `${dayNamesEn[peakDow]} / ${dayNamesAr[peakDow]}`,
          peakHour: `${String(peakHourVal).padStart(2, '0')}:00`,
        },
        patients: {
          totalActive: allActivePatients, newThisMonth: newPatientsCount,
          returningThisMonth: returningPatients.length, withInsurance,
          byGender: { male: maleCount, female: femaleCount, unknown: unknownGender },
          byBloodType: btMap,
          retentionRate: totalSeen > 0 ? Math.round((returningPatients.length / totalSeen) * 100 * 10) / 10 : 0,
        },
        medicalRecords: {
          total: records.length, withPrescriptions, withSickLeave,
          avgVitals: { avgBP_systolic: avg(vitalsAccum.bp_systolic), avgBP_diastolic: avg(vitalsAccum.bp_diastolic), avgHeartRate: avg(vitalsAccum.heartRate), avgTemp: avg(vitalsAccum.temp), avgBMI: avg(vitalsAccum.bmi), avgO2sat: avg(vitalsAccum.o2sat) },
          topDiagnoses, topProcedures,
          byDoctor: Object.values(recByDoctorMap).map(d => ({ doctorName: d.name, doctorNameAr: d.nameAr, count: d.count })).sort((a, b) => b.count - a.count),
        },
        financial: {
          totalRevenue, totalInvoiced, totalOutstanding, totalOverdue,
          collectionRate: totalInvoiced > 0 ? Math.round((totalRevenue / totalInvoiced) * 100 * 10) / 10 : 0,
          invoiceCount: invoices.length, byStatus: invByStatus,
          byPaymentMethod: { cash: methodAmounts.CASH, card: methodAmounts.CARD, insurance: methodAmounts.INSURANCE, transfer: methodAmounts.TRANSFER },
          totalTaxCollected: totalTax, totalDiscountGiven: totalDiscount, totalInsuranceCovered: totalInsurance,
          byDoctor: finByDoctor, byServiceType: finByService, dailyRevenue, topPatients,
        },
        staff: {
          totalActive: activeStaff.length,
          byRole: Object.entries(roleCountMap).map(([role, count]) => ({ role, count })),
          doctors: doctorPerformance,
        },
      },
    })
  } catch (err) {
    console.error('[Reports] monthly error:', err)
    return res.status(500).json({ success: false, error: 'فشل إنشاء التقرير الشهري' })
  }
})

export default router
