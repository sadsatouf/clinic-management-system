import React from 'react'
import {
  Document, Page, Text, View, StyleSheet, Font,
} from '@react-pdf/renderer'
import type { MonthlyReportData } from '@/app/actions/reports'
import path from 'path'

// ═══════════════════════════════════════
// Register Arabic Font
// ═══════════════════════════════════════

const fontPath = path.join(process.cwd(), 'public', 'fonts', 'Cairo-Regular.ttf')

Font.register({
  family: 'Cairo',
  src: fontPath,
})

// ═══════════════════════════════════════
// Styles
// ═══════════════════════════════════════

const PRIMARY = '#0F4C81'
const ACCENT = '#00B4A2'
const SUCCESS = '#16A34A'
const WARNING = '#D97706'
const DANGER = '#DC2626'
const TEXT = '#0F172A'
const MUTED = '#64748B'
const LIGHT_BG = '#F8FAFC'
const BORDER = '#E2E8F0'

const s = StyleSheet.create({
  page: { padding: 40, fontFamily: 'Helvetica', fontSize: 9, color: TEXT },
  arPage: { padding: 40, fontFamily: 'Cairo', fontSize: 9, color: TEXT },

  // Cover
  coverPage: { padding: 40, fontFamily: 'Cairo', justifyContent: 'center', alignItems: 'center' },
  coverTitle: { fontSize: 24, fontWeight: 'bold', color: PRIMARY, textAlign: 'center', marginBottom: 4 },
  coverTitleAr: { fontFamily: 'Cairo', fontSize: 20, color: PRIMARY, textAlign: 'center', marginBottom: 20 },
  coverSubtitle: { fontSize: 16, color: TEXT, textAlign: 'center', marginBottom: 4 },
  coverSubtitleAr: { fontFamily: 'Cairo', fontSize: 14, color: TEXT, textAlign: 'center', marginBottom: 30 },
  coverPeriod: { fontSize: 14, color: PRIMARY, textAlign: 'center', marginBottom: 4 },
  coverDivider: { width: '60%', height: 2, backgroundColor: PRIMARY, marginVertical: 20 },
  coverMeta: { fontSize: 8, color: MUTED, textAlign: 'center', marginTop: 4 },
  coverConfidential: { fontSize: 7, color: DANGER, textAlign: 'center', marginTop: 30, borderTop: `1px solid ${BORDER}`, paddingTop: 10 },

  // Header
  pageHeader: { flexDirection: 'row', justifyContent: 'space-between', borderBottom: `1px solid ${BORDER}`, paddingBottom: 6, marginBottom: 12 },
  pageHeaderLeft: { fontSize: 7, color: MUTED },
  pageHeaderRight: { fontSize: 7, color: MUTED },

  // Section
  sectionTitle: { fontSize: 13, fontWeight: 'bold', color: PRIMARY, borderBottom: `2px solid ${PRIMARY}`, paddingBottom: 4, marginBottom: 10, marginTop: 6 },
  sectionTitleAr: { fontFamily: 'Cairo', fontSize: 12, color: PRIMARY, borderBottom: `2px solid ${PRIMARY}`, paddingBottom: 4, marginBottom: 10, marginTop: 6, textAlign: 'right' },

  // KPI Row
  kpiRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  kpiBox: { flex: 1, border: `1px solid ${BORDER}`, borderRadius: 4, padding: 8, textAlign: 'center', backgroundColor: LIGHT_BG },
  kpiValue: { fontSize: 16, fontWeight: 'bold', color: PRIMARY, marginBottom: 2 },
  kpiLabel: { fontSize: 7, color: MUTED },

  // Table
  table: { width: '100%', marginBottom: 10 },
  tableHeader: { flexDirection: 'row', backgroundColor: PRIMARY, borderRadius: 2 },
  tableHeaderCell: { flex: 1, padding: 5, color: 'white', fontSize: 7, fontWeight: 'bold' },
  tableRow: { flexDirection: 'row', borderBottom: `1px solid ${BORDER}` },
  tableRowAlt: { flexDirection: 'row', borderBottom: `1px solid ${BORDER}`, backgroundColor: LIGHT_BG },
  tableCell: { flex: 1, padding: 5, fontSize: 8 },
  tableCellBold: { flex: 1, padding: 5, fontSize: 8, fontWeight: 'bold' },
  tableCellRight: { flex: 1, padding: 5, fontSize: 8, textAlign: 'right' },

  // Summary Box
  summaryBox: { border: `1px solid ${PRIMARY}`, borderRadius: 6, padding: 12, marginBottom: 10 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  summaryLabel: { fontSize: 9 },
  summaryValue: { fontSize: 9, fontWeight: 'bold' },
  summaryDivider: { height: 1, backgroundColor: BORDER, marginVertical: 4 },
  summaryTotal: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  summaryTotalLabel: { fontSize: 10, fontWeight: 'bold', color: PRIMARY },
  summaryTotalValue: { fontSize: 10, fontWeight: 'bold', color: SUCCESS },

  // Footer
  pageFooter: { position: 'absolute', bottom: 20, left: 40, right: 40, flexDirection: 'row', justifyContent: 'space-between', borderTop: `1px solid ${BORDER}`, paddingTop: 6 },
  footerText: { fontSize: 6, color: MUTED },

  // Last page
  signatureLine: { width: 150, borderBottom: `1px solid ${TEXT}`, marginTop: 40, marginBottom: 4 },
  signatureLabel: { fontSize: 8, color: MUTED },
})

// ═══════════════════════════════════════
// Helpers
// ═══════════════════════════════════════

function fmtSAR(v: number, cur?: string): string {
  return `${cur || 'SAR'} ${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function fmtPct(v: number): string {
  return `${v}%`
}

// ═══════════════════════════════════════
// Page Header Component
// ═══════════════════════════════════════

function PageHeader({ clinicName, period }: { clinicName: string; period: string }) {
  return (
    <View style={s.pageHeader} fixed>
      <Text style={s.pageHeaderLeft}>{clinicName}</Text>
      <Text style={s.pageHeaderRight}>Monthly Report — {period}</Text>
    </View>
  )
}

// ═══════════════════════════════════════
// Table Component
// ═══════════════════════════════════════

function PDFTable({ headers, rows, colWidths }: { headers: string[]; rows: string[][]; colWidths?: number[] }) {
  return (
    <View style={s.table}>
      <View style={s.tableHeader}>
        {headers.map((h, i) => (
          <Text key={i} style={[s.tableHeaderCell, colWidths ? { flex: colWidths[i] } : {}]}>{h}</Text>
        ))}
      </View>
      {rows.map((row, ri) => (
        <View key={ri} style={ri % 2 === 0 ? s.tableRow : s.tableRowAlt}>
          {row.map((cell, ci) => (
            <Text key={ci} style={[ci === 0 ? s.tableCellBold : s.tableCell, colWidths ? { flex: colWidths[ci] } : {}]}>{cell}</Text>
          ))}
        </View>
      ))}
    </View>
  )
}

// ═══════════════════════════════════════
// Document
// ═══════════════════════════════════════

interface FullReportPDFProps {
  data: MonthlyReportData
}

export function FullReportPDF({ data }: FullReportPDFProps) {
  const { period, clinic, appointments, patients, medicalRecords, financial, staff: staffData } = data
  const periodStr = `${period.monthName} ${period.year}`
  const cur = clinic.currency || 'SAR'
  const hasData = appointments.total > 0 || medicalRecords.total > 0 || financial.invoiceCount > 0

  return (
    <Document>
      {/* ════════════════════════════════════
          PAGE 1: COVER
          ════════════════════════════════════ */}
      <Page size="A4" style={s.coverPage}>
        <Text style={s.coverTitle}>{clinic.name || 'Clinic'}</Text>
        <View style={{ direction: 'rtl' }}>
          <Text style={s.coverTitleAr}>{clinic.nameAr || ''}</Text>
        </View>
        <View style={s.coverDivider} />
        <Text style={s.coverSubtitle}>MONTHLY CLINIC REPORT</Text>
        <View style={{ direction: 'rtl' }}>
          <Text style={s.coverSubtitleAr}>التقرير الشهري للعيادة</Text>
        </View>
        <Text style={s.coverPeriod}>{period.monthName} {period.year} / {period.monthNameAr} {period.year}</Text>
        <View style={s.coverDivider} />
        {clinic.address && <Text style={s.coverMeta}>{clinic.address}</Text>}
        {clinic.phone && <Text style={s.coverMeta}>{clinic.phone} {clinic.email ? `· ${clinic.email}` : ''}</Text>}
        {clinic.licenseNumber && <Text style={s.coverMeta}>License: {clinic.licenseNumber}</Text>}
        <Text style={[s.coverMeta, { marginTop: 20 }]}>Generated: {new Date(data.generatedAt).toLocaleString('en-US')}  ·  By: {data.generatedBy}</Text>
        <Text style={s.coverConfidential}>CONFIDENTIAL — For Internal Use Only / سري — للاستخدام الداخلي فقط</Text>
      </Page>

      {/* ════════════════════════════════════
          PAGE 2: EXECUTIVE SUMMARY
          ════════════════════════════════════ */}
      <Page size="A4" style={s.page}>
        <PageHeader clinicName={clinic.name} period={periodStr} />
        <Text style={s.sectionTitle}>Executive Summary / الملخص التنفيذي</Text>

        {!hasData ? (
          <View style={{ padding: 40, alignItems: 'center' }}>
            <Text style={{ fontSize: 12, color: MUTED }}>No activity recorded for this period</Text>
            <Text style={{ fontFamily: 'Cairo', fontSize: 10, color: MUTED, marginTop: 4 }}>لا يوجد نشاط مسجل لهذه الفترة</Text>
          </View>
        ) : (
          <>
            <View style={s.kpiRow}>
              <View style={s.kpiBox}><Text style={s.kpiValue}>{appointments.total}</Text><Text style={s.kpiLabel}>Appointments</Text></View>
              <View style={s.kpiBox}><Text style={s.kpiValue}>{patients.newThisMonth}</Text><Text style={s.kpiLabel}>New Patients</Text></View>
              <View style={s.kpiBox}><Text style={s.kpiValue}>{fmtSAR(financial.totalRevenue, cur)}</Text><Text style={s.kpiLabel}>Revenue</Text></View>
            </View>
            <View style={s.kpiRow}>
              <View style={s.kpiBox}><Text style={s.kpiValue}>{fmtPct(appointments.completionRate)}</Text><Text style={s.kpiLabel}>Completion Rate</Text></View>
              <View style={s.kpiBox}><Text style={s.kpiValue}>{medicalRecords.total}</Text><Text style={s.kpiLabel}>Medical Records</Text></View>
              <View style={s.kpiBox}><Text style={s.kpiValue}>{fmtPct(financial.collectionRate)}</Text><Text style={s.kpiLabel}>Collection Rate</Text></View>
            </View>

            {/* Key Highlights */}
            <View style={{ marginTop: 10, padding: 10, backgroundColor: LIGHT_BG, borderRadius: 4 }}>
              <Text style={{ fontSize: 10, fontWeight: 'bold', marginBottom: 6 }}>Key Highlights</Text>
              {staffData.doctors[0] && <Text style={{ fontSize: 8, marginBottom: 3 }}>• Top Doctor: {staffData.doctors[0].doctorName} — {staffData.doctors[0].appointments} appointments</Text>}
              {medicalRecords.topDiagnoses[0] && <Text style={{ fontSize: 8, marginBottom: 3 }}>• Top Diagnosis: {medicalRecords.topDiagnoses[0].icd10Code} - {medicalRecords.topDiagnoses[0].description} ({medicalRecords.topDiagnoses[0].count} cases)</Text>}
              <Text style={{ fontSize: 8, marginBottom: 3 }}>• Peak Day: {appointments.peakDay}</Text>
              <Text style={{ fontSize: 8 }}>• Peak Hour: {appointments.peakHour}</Text>
            </View>
          </>
        )}
      </Page>

      {/* ════════════════════════════════════
          PAGE 3: APPOINTMENTS
          ════════════════════════════════════ */}
      <Page size="A4" style={s.page}>
        <PageHeader clinicName={clinic.name} period={periodStr} />
        <Text style={s.sectionTitle}>Appointments / المواعيد</Text>

        <PDFTable
          headers={['Status', 'Count', 'Percentage']}
          rows={[
            ['Completed', String(appointments.byStatus.completed), fmtPct(appointments.completionRate)],
            ['Cancelled', String(appointments.byStatus.cancelled), fmtPct(appointments.cancellationRate)],
            ['No-Show', String(appointments.byStatus.noShow), fmtPct(appointments.noShowRate)],
            ['Pending', String(appointments.byStatus.pending), appointments.total > 0 ? fmtPct(Math.round((appointments.byStatus.pending / appointments.total) * 100)) : '0%'],
            ['TOTAL', String(appointments.total), '100%'],
          ]}
        />

        <Text style={{ fontSize: 10, fontWeight: 'bold', marginTop: 8, marginBottom: 6 }}>By Type</Text>
        <PDFTable
          headers={['Type', 'Count', '%']}
          rows={[
            ['Consultation', String(appointments.byType.consultation), appointments.total > 0 ? `${Math.round((appointments.byType.consultation / appointments.total) * 100)}%` : '0%'],
            ['Follow-up', String(appointments.byType.followUp), appointments.total > 0 ? `${Math.round((appointments.byType.followUp / appointments.total) * 100)}%` : '0%'],
            ['Procedure', String(appointments.byType.procedure), appointments.total > 0 ? `${Math.round((appointments.byType.procedure / appointments.total) * 100)}%` : '0%'],
            ['Emergency', String(appointments.byType.emergency), appointments.total > 0 ? `${Math.round((appointments.byType.emergency / appointments.total) * 100)}%` : '0%'],
            ['Checkup', String(appointments.byType.checkup), appointments.total > 0 ? `${Math.round((appointments.byType.checkup / appointments.total) * 100)}%` : '0%'],
          ]}
        />

        {appointments.byDoctor.length > 0 && (
          <>
            <Text style={{ fontSize: 10, fontWeight: 'bold', marginTop: 8, marginBottom: 6 }}>By Doctor</Text>
            <PDFTable
              headers={['Doctor', 'Total', 'Completed', 'Cancelled', 'No-Show', 'No-Show %']}
              colWidths={[2, 1, 1, 1, 1, 1]}
              rows={appointments.byDoctor.map(d => [d.doctorName, String(d.total), String(d.completed), String(d.cancelled), String(d.noShow), `${d.noShowRate}%`])}
            />
          </>
        )}

        <View style={{ marginTop: 8, flexDirection: 'row', gap: 20 }}>
          <Text style={{ fontSize: 8 }}>Peak Day: {appointments.peakDay}</Text>
          <Text style={{ fontSize: 8 }}>Peak Hour: {appointments.peakHour}</Text>
          <Text style={{ fontSize: 8 }}>Avg Duration: {appointments.avgDurationMinutes} min</Text>
        </View>
      </Page>

      {/* ════════════════════════════════════
          PAGE 4: PATIENTS
          ════════════════════════════════════ */}
      <Page size="A4" style={s.page}>
        <PageHeader clinicName={clinic.name} period={periodStr} />
        <Text style={s.sectionTitle}>Patients / المرضى</Text>

        <PDFTable
          headers={['Metric', 'Count']}
          rows={[
            ['Total Active Patients', String(patients.totalActive)],
            ['New Patients This Month', String(patients.newThisMonth)],
            ['Returning Patients', String(patients.returningThisMonth)],
            ['Patients With Insurance', String(patients.withInsurance)],
            ['Patient Retention Rate', fmtPct(patients.retentionRate)],
          ]}
        />

        <Text style={{ fontSize: 10, fontWeight: 'bold', marginTop: 8, marginBottom: 6 }}>Gender Distribution</Text>
        <View style={{ flexDirection: 'row', gap: 20, marginBottom: 10 }}>
          <Text style={{ fontSize: 9 }}>Male: {patients.byGender.male} ({patients.totalActive > 0 ? Math.round((patients.byGender.male / patients.totalActive) * 100) : 0}%)</Text>
          <Text style={{ fontSize: 9 }}>Female: {patients.byGender.female} ({patients.totalActive > 0 ? Math.round((patients.byGender.female / patients.totalActive) * 100) : 0}%)</Text>
        </View>

        {Object.keys(patients.byBloodType).length > 0 && (
          <>
            <Text style={{ fontSize: 10, fontWeight: 'bold', marginTop: 8, marginBottom: 6 }}>Blood Type Distribution</Text>
            <PDFTable
              headers={Object.keys(patients.byBloodType)}
              rows={[Object.values(patients.byBloodType).map(String)]}
            />
          </>
        )}
      </Page>

      {/* ════════════════════════════════════
          PAGE 5: MEDICAL RECORDS
          ════════════════════════════════════ */}
      <Page size="A4" style={s.page}>
        <PageHeader clinicName={clinic.name} period={periodStr} />
        <Text style={s.sectionTitle}>Medical Records / السجلات الطبية</Text>

        <View style={s.kpiRow}>
          <View style={s.kpiBox}><Text style={s.kpiValue}>{medicalRecords.total}</Text><Text style={s.kpiLabel}>Total Records</Text></View>
          <View style={s.kpiBox}><Text style={s.kpiValue}>{medicalRecords.withPrescriptions}</Text><Text style={s.kpiLabel}>With Prescriptions</Text></View>
          <View style={s.kpiBox}><Text style={s.kpiValue}>{medicalRecords.withSickLeave}</Text><Text style={s.kpiLabel}>With Sick Leave</Text></View>
        </View>

        {/* Vitals */}
        <Text style={{ fontSize: 10, fontWeight: 'bold', marginTop: 8, marginBottom: 6 }}>Average Vitals</Text>
        <PDFTable
          headers={['Vital Sign', 'Average', 'Normal Range', 'Status']}
          colWidths={[2, 1, 1.5, 1]}
          rows={[
            ['Blood Pressure', medicalRecords.avgVitals.avgBP_systolic != null ? `${medicalRecords.avgVitals.avgBP_systolic}/${medicalRecords.avgVitals.avgBP_diastolic}` : 'N/A', '<120/<80 mmHg', medicalRecords.avgVitals.avgBP_systolic != null && medicalRecords.avgVitals.avgBP_systolic <= 120 ? 'Normal' : 'High'],
            ['Heart Rate', medicalRecords.avgVitals.avgHeartRate != null ? `${medicalRecords.avgVitals.avgHeartRate} BPM` : 'N/A', '60-100 BPM', medicalRecords.avgVitals.avgHeartRate != null && medicalRecords.avgVitals.avgHeartRate >= 60 && medicalRecords.avgVitals.avgHeartRate <= 100 ? 'Normal' : 'Abnormal'],
            ['Temperature', medicalRecords.avgVitals.avgTemp != null ? `${medicalRecords.avgVitals.avgTemp}°C` : 'N/A', '36.1-37.2°C', medicalRecords.avgVitals.avgTemp != null && medicalRecords.avgVitals.avgTemp <= 37.2 ? 'Normal' : 'High'],
            ['BMI', medicalRecords.avgVitals.avgBMI != null ? String(medicalRecords.avgVitals.avgBMI) : 'N/A', '18.5-24.9', medicalRecords.avgVitals.avgBMI != null && medicalRecords.avgVitals.avgBMI >= 18.5 && medicalRecords.avgVitals.avgBMI <= 24.9 ? 'Normal' : 'Overweight'],
            ['O2 Saturation', medicalRecords.avgVitals.avgO2sat != null ? `${medicalRecords.avgVitals.avgO2sat}%` : 'N/A', '≥95%', medicalRecords.avgVitals.avgO2sat != null && medicalRecords.avgVitals.avgO2sat >= 95 ? 'Normal' : 'Low'],
          ]}
        />

        {/* Top Diagnoses */}
        {medicalRecords.topDiagnoses.length > 0 && (
          <>
            <Text style={{ fontSize: 10, fontWeight: 'bold', marginTop: 8, marginBottom: 6 }}>Top 10 Diagnoses</Text>
            <PDFTable
              headers={['Rank', 'ICD-10', 'Description', 'Cases', '%']}
              colWidths={[0.5, 1, 3, 0.7, 0.7]}
              rows={medicalRecords.topDiagnoses.map((d, i) => [
                String(i + 1), d.icd10Code, d.description, String(d.count),
                medicalRecords.total > 0 ? `${Math.round((d.count / medicalRecords.total) * 100)}%` : '0%',
              ])}
            />
          </>
        )}

        {/* Records by Doctor */}
        {medicalRecords.byDoctor.length > 0 && (
          <>
            <Text style={{ fontSize: 10, fontWeight: 'bold', marginTop: 8, marginBottom: 6 }}>Records by Doctor</Text>
            <PDFTable
              headers={['Doctor', 'Records']}
              rows={medicalRecords.byDoctor.map(d => [d.doctorName, String(d.count)])}
            />
          </>
        )}
      </Page>

      {/* ════════════════════════════════════
          PAGE 6-7: FINANCIAL
          ════════════════════════════════════ */}
      <Page size="A4" style={s.page}>
        <PageHeader clinicName={clinic.name} period={periodStr} />
        <Text style={s.sectionTitle}>Financial Report / التقرير المالي</Text>

        {/* Financial Summary Box */}
        <View style={s.summaryBox}>
          <View style={s.summaryRow}><Text style={s.summaryLabel}>Gross Amount Invoiced</Text><Text style={s.summaryValue}>{fmtSAR(financial.totalInvoiced, cur)}</Text></View>
          <View style={s.summaryRow}><Text style={[s.summaryLabel, { color: DANGER }]}>Less: Discounts Given</Text><Text style={[s.summaryValue, { color: DANGER }]}>-{fmtSAR(financial.totalDiscountGiven, cur)}</Text></View>
          <View style={s.summaryRow}><Text style={[s.summaryLabel, { color: '#8B5CF6' }]}>Less: Insurance Coverage</Text><Text style={[s.summaryValue, { color: '#8B5CF6' }]}>-{fmtSAR(financial.totalInsuranceCovered, cur)}</Text></View>
          <View style={s.summaryRow}><Text style={[s.summaryLabel, { color: '#3B82F6' }]}>Plus: Tax ({clinic.taxRate}%)</Text><Text style={[s.summaryValue, { color: '#3B82F6' }]}>+{fmtSAR(financial.totalTaxCollected, cur)}</Text></View>
          <View style={s.summaryDivider} />
          <View style={s.summaryTotal}><Text style={s.summaryTotalLabel}>Amount Collected</Text><Text style={s.summaryTotalValue}>{fmtSAR(financial.totalRevenue, cur)}</Text></View>
          <View style={s.summaryRow}><Text style={[s.summaryLabel, { color: WARNING }]}>Outstanding Balance</Text><Text style={[s.summaryValue, { color: WARNING }]}>{fmtSAR(financial.totalOutstanding, cur)}</Text></View>
          <View style={s.summaryDivider} />
          <View style={s.summaryTotal}><Text style={s.summaryTotalLabel}>Collection Rate</Text><Text style={s.summaryTotalValue}>{fmtPct(financial.collectionRate)}</Text></View>
        </View>

        {/* Invoice Status */}
        <Text style={{ fontSize: 10, fontWeight: 'bold', marginTop: 6, marginBottom: 6 }}>Invoice Status Breakdown</Text>
        <PDFTable
          headers={['Status', 'Count', `Amount (${cur})`, '%']}
          rows={[
            ['Paid', String(financial.byStatus.paid), fmtSAR(financial.totalRevenue, cur), financial.invoiceCount > 0 ? `${Math.round((financial.byStatus.paid / financial.invoiceCount) * 100)}%` : '0%'],
            ['Sent', String(financial.byStatus.sent), '—', financial.invoiceCount > 0 ? `${Math.round((financial.byStatus.sent / financial.invoiceCount) * 100)}%` : '0%'],
            ['Overdue', String(financial.byStatus.overdue), fmtSAR(financial.totalOverdue, cur), financial.invoiceCount > 0 ? `${Math.round((financial.byStatus.overdue / financial.invoiceCount) * 100)}%` : '0%'],
            ['Draft', String(financial.byStatus.draft), '—', financial.invoiceCount > 0 ? `${Math.round((financial.byStatus.draft / financial.invoiceCount) * 100)}%` : '0%'],
            ['Cancelled', String(financial.byStatus.cancelled), '—', financial.invoiceCount > 0 ? `${Math.round((financial.byStatus.cancelled / financial.invoiceCount) * 100)}%` : '0%'],
            ['TOTAL', String(financial.invoiceCount), fmtSAR(financial.totalInvoiced, cur), '100%'],
          ]}
        />

        {/* Payment Methods */}
        <Text style={{ fontSize: 10, fontWeight: 'bold', marginTop: 6, marginBottom: 6 }}>Payment Method Breakdown</Text>
        <PDFTable
          headers={['Method', `Amount (${cur})`, '%']}
          rows={[
            ['Cash', fmtSAR(financial.byPaymentMethod.cash, cur), financial.totalRevenue > 0 ? `${Math.round((financial.byPaymentMethod.cash / financial.totalRevenue) * 100)}%` : '0%'],
            ['Card', fmtSAR(financial.byPaymentMethod.card, cur), financial.totalRevenue > 0 ? `${Math.round((financial.byPaymentMethod.card / financial.totalRevenue) * 100)}%` : '0%'],
            ['Insurance', fmtSAR(financial.byPaymentMethod.insurance, cur), financial.totalRevenue > 0 ? `${Math.round((financial.byPaymentMethod.insurance / financial.totalRevenue) * 100)}%` : '0%'],
            ['Transfer', fmtSAR(financial.byPaymentMethod.transfer, cur), financial.totalRevenue > 0 ? `${Math.round((financial.byPaymentMethod.transfer / financial.totalRevenue) * 100)}%` : '0%'],
          ]}
        />
      </Page>

      {/* Financial Page 2 */}
      <Page size="A4" style={s.page}>
        <PageHeader clinicName={clinic.name} period={periodStr} />
        <Text style={s.sectionTitle}>Financial Report (cont.) / التقرير المالي (تابع)</Text>

        {/* Revenue by Doctor */}
        {financial.byDoctor.length > 0 && (
          <>
            <Text style={{ fontSize: 10, fontWeight: 'bold', marginBottom: 6 }}>Revenue by Doctor</Text>
            <PDFTable
              headers={['Doctor', 'Invoices', `Gross (${cur})`, `Avg/Visit (${cur})`]}
              colWidths={[2, 1, 1.5, 1.5]}
              rows={[
                ...financial.byDoctor.map(d => [d.doctorName, String(d.invoiceCount), fmtSAR(d.totalRevenue, cur), fmtSAR(d.avgPerAppointment, cur)]),
                ['TOTAL', String(financial.invoiceCount), fmtSAR(financial.totalInvoiced, cur), financial.invoiceCount > 0 ? fmtSAR(Math.round(financial.totalInvoiced / financial.invoiceCount), cur) : '—'],
              ]}
            />
          </>
        )}

        {/* Service Types */}
        {financial.byServiceType.length > 0 && (
          <>
            <Text style={{ fontSize: 10, fontWeight: 'bold', marginTop: 8, marginBottom: 6 }}>Revenue by Service Type</Text>
            <PDFTable
              headers={['Service Type', 'Count', `Revenue (${cur})`, '%']}
              rows={financial.byServiceType.map(s => [
                s.type, String(s.count), fmtSAR(s.total, cur),
                financial.totalInvoiced > 0 ? `${Math.round((s.total / financial.totalInvoiced) * 100)}%` : '0%',
              ])}
            />
          </>
        )}

        {/* Top Patients */}
        {financial.topPatients.length > 0 && (
          <>
            <Text style={{ fontSize: 10, fontWeight: 'bold', marginTop: 8, marginBottom: 6 }}>Top 5 Patients by Revenue</Text>
            <PDFTable
              headers={['Patient', 'Visits', `Total Paid (${cur})`]}
              rows={financial.topPatients.map(p => [p.patientName, String(p.visitCount), fmtSAR(p.totalPaid, cur)])}
            />
          </>
        )}
      </Page>

      {/* ════════════════════════════════════
          PAGE 8: STAFF PERFORMANCE
          ════════════════════════════════════ */}
      <Page size="A4" style={s.page}>
        <PageHeader clinicName={clinic.name} period={periodStr} />
        <Text style={s.sectionTitle}>Staff Performance / أداء الطاقم</Text>

        {/* Staff Overview */}
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
          <Text style={{ fontSize: 9 }}>Total Staff: {staffData.totalActive}</Text>
          {staffData.byRole.map((r, i) => (
            <Text key={i} style={{ fontSize: 9 }}>{r.role}: {r.count}</Text>
          ))}
        </View>

        {/* Doctor Performance */}
        {staffData.doctors.length > 0 && (
          <PDFTable
            headers={['Doctor', 'Spec', 'Appts', 'Done', 'No-Show%', 'Records', `Revenue (${cur})`, 'Util%']}
            colWidths={[2, 1.5, 0.7, 0.7, 0.8, 0.8, 1.5, 0.7]}
            rows={staffData.doctors.map(d => [
              d.doctorName, d.specialization || '—', String(d.appointments),
              String(d.completed), `${d.noShowRate}%`, String(d.medicalRecords),
              fmtSAR(d.revenue, cur), `${d.utilizationRate}%`,
            ])}
          />
        )}

        {/* Top Performers */}
        {staffData.doctors.length > 0 && (
          <View style={{ marginTop: 10, padding: 10, backgroundColor: LIGHT_BG, borderRadius: 4 }}>
            <Text style={{ fontSize: 10, fontWeight: 'bold', marginBottom: 6 }}>Highlighted Performers</Text>
            {staffData.doctors[0] && <Text style={{ fontSize: 8, marginBottom: 3 }}>🏆 Top by Appointments: {staffData.doctors[0].doctorName} — {staffData.doctors[0].appointments} appointments</Text>}
            {(() => { const top = [...staffData.doctors].sort((a, b) => b.revenue - a.revenue)[0]; return top ? <Text style={{ fontSize: 8, marginBottom: 3 }}>💰 Top by Revenue: {top.doctorName} — {fmtSAR(top.revenue, cur)}</Text> : null })()}
            {(() => {
              const top = [...staffData.doctors].sort((a, b) => {
                const rA = a.appointments > 0 ? (a.completed / a.appointments) * 100 : 0
                const rB = b.appointments > 0 ? (b.completed / b.appointments) * 100 : 0
                return rB - rA
              })[0]
              return top ? <Text style={{ fontSize: 8 }}>✓ Best Completion: {top.doctorName} — {top.appointments > 0 ? Math.round((top.completed / top.appointments) * 100) : 0}%</Text> : null
            })()}
          </View>
        )}
      </Page>

      {/* ════════════════════════════════════
          LAST PAGE: SIGNATURES
          ════════════════════════════════════ */}
      <Page size="A4" style={s.page}>
        <PageHeader clinicName={clinic.name} period={periodStr} />

        <View style={{ marginTop: 60, alignItems: 'center' }}>
          <Text style={{ fontSize: 9, color: MUTED, marginBottom: 4 }}>This report was generated automatically by the Clinic Management System</Text>
          <View style={{ direction: 'rtl' }}>
            <Text style={{ fontFamily: 'Cairo', fontSize: 8, color: MUTED }}>هذا التقرير تم إنشاؤه تلقائياً بواسطة نظام إدارة العيادة</Text>
          </View>
        </View>

        <View style={{ marginTop: 20, alignItems: 'center' }}>
          <Text style={{ fontSize: 8, color: MUTED }}>Generated: {new Date(data.generatedAt).toLocaleString('en-US')}</Text>
          <Text style={{ fontSize: 8, color: MUTED }}>Period: {period.monthName} {period.year}</Text>
          <Text style={{ fontSize: 8, color: MUTED }}>Prepared by: {data.generatedBy}</Text>
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginTop: 60 }}>
          <View style={{ alignItems: 'center' }}>
            <View style={s.signatureLine} />
            <Text style={s.signatureLabel}>Clinic Manager</Text>
            <View style={{ direction: 'rtl' }}>
              <Text style={[s.signatureLabel, { fontFamily: 'Cairo' }]}>مدير العيادة</Text>
            </View>
          </View>
          <View style={{ alignItems: 'center' }}>
            <View style={s.signatureLine} />
            <Text style={s.signatureLabel}>Medical Director</Text>
            <View style={{ direction: 'rtl' }}>
              <Text style={[s.signatureLabel, { fontFamily: 'Cairo' }]}>المدير الطبي</Text>
            </View>
          </View>
        </View>

        <View style={{ marginTop: 40, alignItems: 'center', borderTop: `1px solid ${BORDER}`, paddingTop: 10 }}>
          <Text style={{ fontSize: 7, color: MUTED }}>{clinic.name} {clinic.address ? `· ${clinic.address}` : ''} {clinic.licenseNumber ? `· License: ${clinic.licenseNumber}` : ''}</Text>
          <Text style={{ fontSize: 7, color: DANGER, marginTop: 4 }}>CONFIDENTIAL — For Internal Use Only / سري — للاستخدام الداخلي فقط</Text>
        </View>
      </Page>
    </Document>
  )
}
