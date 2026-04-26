'use client'

import {
  BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import {
  Calendar, Users, FileHeart, Receipt, Activity, TrendingUp,
  Heart, Stethoscope, Award, Clock,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { MonthlyReportData } from '@/app/actions/reports'

interface MonthlyOverviewReportProps {
  data: MonthlyReportData
}

// ═══════════════════════════════════════
// Color Palette
// ═══════════════════════════════════════

const COLORS = ['#3B82F6', '#8B5CF6', '#F59E0B', '#EF4444', '#14B8A6', '#EC4899', '#6366F1', '#10B981']
const STATUS_COLORS: Record<string, string> = {
  completed: '#16A34A', cancelled: '#DC2626', noShow: '#D97706',
  pending: '#6366F1', confirmed: '#3B82F6', inProgress: '#8B5CF6',
}
const TYPE_COLORS: Record<string, string> = {
  consultation: '#3B82F6', followUp: '#8B5CF6', procedure: '#F59E0B',
  emergency: '#EF4444', checkup: '#14B8A6',
}
const PAYMENT_COLORS: Record<string, string> = {
  cash: '#16A34A', card: '#3B82F6', insurance: '#8B5CF6', transfer: '#F59E0B',
}

// ═══════════════════════════════════════
// Helper: Format SAR
// ═══════════════════════════════════════

function fmtSAR(v: number): string {
  return `SAR ${v.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`
}

function fmtPct(v: number): string {
  return `${v}%`
}

// ═══════════════════════════════════════
// Reusable Section Wrapper
// ═══════════════════════════════════════

function ReportSection({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="space-y-4 mt-8">
      <div className="flex items-center gap-3 pb-3 border-b-2 border-[var(--primary)]">
        <div className="w-9 h-9 rounded-lg gradient-primary flex items-center justify-center text-white">{icon}</div>
        <h2 className="text-lg font-bold text-[var(--text-primary)]">{title}</h2>
      </div>
      {children}
    </div>
  )
}

// ═══════════════════════════════════════
// Stat Card
// ═══════════════════════════════════════

function StatCard({ label, value, sub, color }: { label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <div className="card p-4 text-center">
      <p className="text-xs text-[var(--text-muted)] mb-1">{label}</p>
      <p className={cn('text-2xl font-bold', color || 'text-[var(--text-primary)]')}>{value}</p>
      {sub && <p className="text-[10px] text-[var(--text-muted)] mt-0.5">{sub}</p>}
    </div>
  )
}

// ═══════════════════════════════════════
// Main Report Component
// ═══════════════════════════════════════

export function MonthlyOverviewReport({ data }: MonthlyOverviewReportProps) {
  const { period, appointments, patients, medicalRecords, financial, staff } = data
  const currency = data.clinic.currency || 'SAR'

  // ── Type data for pie charts ──
  const aptTypeData = [
    { name: 'استشارة', value: appointments.byType.consultation, color: TYPE_COLORS.consultation },
    { name: 'متابعة', value: appointments.byType.followUp, color: TYPE_COLORS.followUp },
    { name: 'إجراء', value: appointments.byType.procedure, color: TYPE_COLORS.procedure },
    { name: 'طوارئ', value: appointments.byType.emergency, color: TYPE_COLORS.emergency },
    { name: 'فحص', value: appointments.byType.checkup, color: TYPE_COLORS.checkup },
  ].filter(d => d.value > 0)

  const genderData = [
    { name: 'ذكور', value: patients.byGender.male, color: '#3B82F6' },
    { name: 'إناث', value: patients.byGender.female, color: '#EC4899' },
  ].filter(d => d.value > 0)

  const payMethodData = [
    { name: 'نقداً', value: financial.byPaymentMethod.cash, color: PAYMENT_COLORS.cash },
    { name: 'بطاقة', value: financial.byPaymentMethod.card, color: PAYMENT_COLORS.card },
    { name: 'تأمين', value: financial.byPaymentMethod.insurance, color: PAYMENT_COLORS.insurance },
    { name: 'تحويل', value: financial.byPaymentMethod.transfer, color: PAYMENT_COLORS.transfer },
  ].filter(d => d.value > 0)

  const bloodTypeData = Object.entries(patients.byBloodType).map(([type, count]) => ({ name: type, count }))

  // Best performers
  const topDocByApt = staff.doctors[0]
  const topDocByRev = [...staff.doctors].sort((a, b) => b.revenue - a.revenue)[0]
  const topDocByCompletion = [...staff.doctors].sort((a, b) => {
    const rateA = a.appointments > 0 ? (a.completed / a.appointments) * 100 : 0
    const rateB = b.appointments > 0 ? (b.completed / b.appointments) * 100 : 0
    return rateB - rateA
  })[0]

  return (
    <div className="space-y-6 animate-fade-in" id="report-content">
      {/* ═══════════ EXECUTIVE SUMMARY ═══════════ */}
      <div className="card p-6 bg-gradient-to-br from-[var(--primary)] to-[#0369A1] text-white">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold">تقرير شهر {period.monthNameAr} {period.year}</h1>
            <p className="text-sm opacity-80 mt-1">Monthly Report — {period.monthName} {period.year}</p>
          </div>
          <div className="text-xs opacity-70 text-end">
            <p>تاريخ الإنشاء: {new Date(data.generatedAt).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
            <p>بواسطة: {data.generatedBy}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mt-6">
          {[
            { label: 'المواعيد', value: appointments.total, icon: <Calendar size={18} /> },
            { label: 'مرضى جدد', value: patients.newThisMonth, icon: <Users size={18} /> },
            { label: 'الإيرادات', value: fmtSAR(financial.totalRevenue), icon: <Receipt size={18} /> },
            { label: 'الإكمال', value: fmtPct(appointments.completionRate), icon: <TrendingUp size={18} /> },
            { label: 'سجلات طبية', value: medicalRecords.total, icon: <FileHeart size={18} /> },
            { label: 'التحصيل', value: fmtPct(financial.collectionRate), icon: <Activity size={18} /> },
          ].map((kpi, i) => (
            <div key={i} className="bg-white/10 backdrop-blur-sm rounded-xl p-4 text-center">
              <div className="flex justify-center mb-2 opacity-70">{kpi.icon}</div>
              <p className="text-lg font-bold">{kpi.value}</p>
              <p className="text-[10px] opacity-70">{kpi.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ═══════════ SECTION 1: APPOINTMENTS ═══════════ */}
      <ReportSection title="المواعيد / Appointments" icon={<Calendar size={18} />}>
        {/* Stat Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="الإجمالي" value={appointments.total} color="text-blue-600" />
          <StatCard label="مكتملة" value={appointments.byStatus.completed} sub={fmtPct(appointments.completionRate)} color="text-emerald-600" />
          <StatCard label="ملغية" value={appointments.byStatus.cancelled} sub={fmtPct(appointments.cancellationRate)} color="text-red-600" />
          <StatCard label="لم يحضر" value={appointments.byStatus.noShow} sub={fmtPct(appointments.noShowRate)} color="text-amber-600" />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-5">
            <h3 className="text-sm font-semibold mb-4">المواعيد حسب أيام الشهر</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={appointments.byDay}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="day" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip formatter={(v) => [String(v), 'مواعيد']} />
                <Bar dataKey="count" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="card p-5">
            <h3 className="text-sm font-semibold mb-4">حسب النوع</h3>
            {aptTypeData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={aptTypeData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}>
                    {aptTypeData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-[var(--text-muted)] text-center py-16">لا توجد بيانات</p>}
          </div>
        </div>

        {/* By Doctor Table */}
        {appointments.byDoctor.length > 0 && (
          <div className="card overflow-hidden">
            <div className="card-header"><h3 className="text-sm font-semibold">حسب الطبيب</h3></div>
            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead>
                  <tr><th>الطبيب</th><th>الإجمالي</th><th>مكتملة</th><th>ملغية</th><th>لم يحضر</th><th>نسبة عدم الحضور</th></tr>
                </thead>
                <tbody>
                  {appointments.byDoctor.map(d => (
                    <tr key={d.doctorId}>
                      <td className="text-xs font-medium">{d.doctorNameAr}</td>
                      <td className="text-xs font-bold">{d.total}</td>
                      <td className="text-xs text-emerald-600">{d.completed}</td>
                      <td className="text-xs text-red-600">{d.cancelled}</td>
                      <td className="text-xs text-amber-600">{d.noShow}</td>
                      <td>
                        <span className={cn('text-xs font-semibold px-2 py-0.5 rounded-full',
                          d.noShowRate > 15 ? 'bg-red-100 text-red-700' : d.noShowRate > 5 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                        )}>{d.noShowRate}%</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Peak Times */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="card p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600"><Calendar size={18} /></div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">يوم الذروة</p>
              <p className="text-sm font-semibold text-[var(--text-primary)]">{appointments.peakDay}</p>
            </div>
          </div>
          <div className="card p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center text-purple-600"><Clock size={18} /></div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">ساعة الذروة</p>
              <p className="text-sm font-semibold text-[var(--text-primary)]">{appointments.peakHour}</p>
            </div>
          </div>
        </div>
      </ReportSection>

      {/* ═══════════ SECTION 2: PATIENTS ═══════════ */}
      <ReportSection title="المرضى / Patients" icon={<Users size={18} />}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="المرضى النشطون" value={patients.totalActive.toLocaleString()} color="text-blue-600" />
          <StatCard label="جدد هذا الشهر" value={patients.newThisMonth} color="text-emerald-600" />
          <StatCard label="مراجعون" value={patients.returningThisMonth} color="text-purple-600" />
          <StatCard label="لديهم تأمين" value={patients.withInsurance} color="text-teal-600" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-5">
            <h3 className="text-sm font-semibold mb-4">التوزيع حسب الجنس</h3>
            {genderData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={genderData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value"
                    label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}>
                    {genderData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-[var(--text-muted)] text-center py-16">لا توجد بيانات</p>}
          </div>

          <div className="card p-5">
            <h3 className="text-sm font-semibold mb-4">فصائل الدم</h3>
            {bloodTypeData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={bloodTypeData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                  <Tooltip formatter={(v) => [String(v), 'مرضى']} />
                  <Bar dataKey="count" fill="#EF4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-[var(--text-muted)] text-center py-16">لا توجد بيانات</p>}
          </div>
        </div>

        {/* Retention */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">نسبة الاحتفاظ بالمرضى</span>
            <span className="text-lg font-bold text-[var(--primary)]">{patients.retentionRate}%</span>
          </div>
          <div className="h-3 bg-[var(--bg-secondary)] rounded-full overflow-hidden">
            <div className="h-full gradient-primary rounded-full transition-all duration-700" style={{ width: `${Math.min(patients.retentionRate, 100)}%` }} />
          </div>
          <p className="text-[10px] text-[var(--text-muted)] mt-1">
            {patients.returningThisMonth} مريض مراجع من أصل {patients.returningThisMonth + patients.newThisMonth} زاروا هذا الشهر
          </p>
        </div>
      </ReportSection>

      {/* ═══════════ SECTION 3: MEDICAL RECORDS ═══════════ */}
      <ReportSection title="السجلات الطبية / Medical Records" icon={<FileHeart size={18} />}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard label="إجمالي السجلات" value={medicalRecords.total} color="text-blue-600" />
          <StatCard label="مع وصفات" value={medicalRecords.withPrescriptions} sub={medicalRecords.total > 0 ? `${Math.round((medicalRecords.withPrescriptions / medicalRecords.total) * 100)}%` : '0%'} color="text-purple-600" />
          <StatCard label="مع إجازات مرضية" value={medicalRecords.withSickLeave} color="text-amber-600" />
        </div>

        {/* Avg Vitals */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold mb-4 flex items-center gap-2"><Heart size={14} className="text-red-500" /> متوسط العلامات الحيوية</h3>
          {medicalRecords.avgVitals.avgBP_systolic !== null ? (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {[
                { label: 'ضغط الدم', value: medicalRecords.avgVitals.avgBP_systolic !== null ? `${medicalRecords.avgVitals.avgBP_systolic}/${medicalRecords.avgVitals.avgBP_diastolic}` : '—', unit: 'mmHg', normal: medicalRecords.avgVitals.avgBP_systolic !== null && medicalRecords.avgVitals.avgBP_systolic <= 120 },
                { label: 'نبض القلب', value: medicalRecords.avgVitals.avgHeartRate ?? '—', unit: 'BPM', normal: medicalRecords.avgVitals.avgHeartRate !== null && medicalRecords.avgVitals.avgHeartRate >= 60 && medicalRecords.avgVitals.avgHeartRate <= 100 },
                { label: 'الحرارة', value: medicalRecords.avgVitals.avgTemp ?? '—', unit: '°C', normal: medicalRecords.avgVitals.avgTemp !== null && medicalRecords.avgVitals.avgTemp <= 37.2 },
                { label: 'مؤشر الكتلة', value: medicalRecords.avgVitals.avgBMI ?? '—', unit: 'BMI', normal: medicalRecords.avgVitals.avgBMI !== null && medicalRecords.avgVitals.avgBMI >= 18.5 && medicalRecords.avgVitals.avgBMI <= 24.9 },
                { label: 'نسبة الأكسجين', value: medicalRecords.avgVitals.avgO2sat ?? '—', unit: '%', normal: medicalRecords.avgVitals.avgO2sat !== null && medicalRecords.avgVitals.avgO2sat >= 95 },
              ].map((v, i) => (
                <div key={i} className="p-3 rounded-lg bg-[var(--bg-secondary)] text-center">
                  <p className="text-xs text-[var(--text-muted)] mb-1">{v.label}</p>
                  <p className="text-lg font-bold text-[var(--text-primary)]">{v.value} <span className="text-[10px] font-normal">{v.unit}</span></p>
                  <span className={cn('text-[10px] font-semibold', v.normal ? 'text-emerald-600' : 'text-amber-600')}>
                    {v.normal ? '✓ طبيعي' : '⚠ مرتفع'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[var(--text-muted)] text-center py-4">لا توجد بيانات علامات حيوية مسجلة</p>
          )}
          <p className="text-[10px] text-[var(--text-muted)] mt-2">بناءً على {medicalRecords.total} سجل طبي مع بيانات</p>
        </div>

        {/* Top Diagnoses */}
        {medicalRecords.topDiagnoses.length > 0 && (
          <div className="card overflow-hidden">
            <div className="card-header"><h3 className="text-sm font-semibold">أعلى 10 تشخيصات</h3></div>
            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead><tr><th>#</th><th>ICD-10</th><th>الوصف EN</th><th>الوصف AR</th><th>الحالات</th><th>النسبة</th></tr></thead>
                <tbody>
                  {medicalRecords.topDiagnoses.map((d, i) => (
                    <tr key={i}>
                      <td className="text-xs font-bold text-[var(--primary)]">{i + 1}</td>
                      <td className="text-xs font-mono">{d.icd10Code}</td>
                      <td className="text-xs">{d.description}</td>
                      <td className="text-xs">{d.descriptionAr}</td>
                      <td className="text-xs font-bold">{d.count}</td>
                      <td className="text-xs">{medicalRecords.total > 0 ? Math.round((d.count / medicalRecords.total) * 100) : 0}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* By Doctor */}
        {medicalRecords.byDoctor.length > 0 && (
          <div className="card overflow-hidden">
            <div className="card-header"><h3 className="text-sm font-semibold">حسب الطبيب</h3></div>
            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead><tr><th>الطبيب</th><th>السجلات</th></tr></thead>
                <tbody>
                  {medicalRecords.byDoctor.map((d, i) => (
                    <tr key={i}>
                      <td className="text-xs font-medium">{d.doctorNameAr}</td>
                      <td className="text-xs font-bold">{d.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </ReportSection>

      {/* ═══════════ SECTION 4: FINANCIAL ═══════════ */}
      <ReportSection title="المالية / Financial" icon={<Receipt size={18} />}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="إجمالي الإيرادات" value={fmtSAR(financial.totalRevenue)} color="text-emerald-600" />
          <StatCard label="إجمالي الفواتير" value={fmtSAR(financial.totalInvoiced)} color="text-blue-600" />
          <StatCard label="المستحق" value={fmtSAR(financial.totalOutstanding)} color="text-amber-600" />
          <StatCard label="المتأخر" value={fmtSAR(financial.totalOverdue)} color="text-red-600" />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-5">
            <h3 className="text-sm font-semibold mb-4">الإيرادات اليومية</h3>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={financial.dailyRevenue}>
                <defs><linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3B82F6" stopOpacity={0.3} /><stop offset="100%" stopColor="#3B82F6" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="day" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v) => [fmtSAR(Number(v)), 'الإيرادات']} />
                <Area type="monotone" dataKey="amount" stroke="#3B82F6" fill="url(#revGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="card p-5">
            <h3 className="text-sm font-semibold mb-4">طرق الدفع</h3>
            {payMethodData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={payMethodData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value"
                    label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}>
                    {payMethodData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip formatter={(v) => fmtSAR(Number(v))} />
                </PieChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-[var(--text-muted)] text-center py-16">لا توجد بيانات</p>}
          </div>
        </div>

        {/* Revenue By Doctor */}
        {financial.byDoctor.length > 0 && (
          <div className="card overflow-hidden">
            <div className="card-header"><h3 className="text-sm font-semibold">الإيرادات حسب الطبيب</h3></div>
            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead><tr><th>الطبيب</th><th>الفواتير</th><th>الإيرادات</th><th>المتوسط/موعد</th></tr></thead>
                <tbody>
                  {financial.byDoctor.map((d, i) => (
                    <tr key={i}>
                      <td className="text-xs font-medium">{d.doctorNameAr}</td>
                      <td className="text-xs">{d.invoiceCount}</td>
                      <td className="text-xs font-bold text-emerald-600">{fmtSAR(d.totalRevenue)}</td>
                      <td className="text-xs">{fmtSAR(d.avgPerAppointment)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Financial Summary */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold mb-4">الملخص المالي</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span>إجمالي المبالغ المفوترة</span><span className="font-mono font-bold">{fmtSAR(financial.totalInvoiced)}</span></div>
            <div className="flex justify-between text-red-600"><span>خصومات ممنوحة</span><span className="font-mono">-{fmtSAR(financial.totalDiscountGiven)}</span></div>
            <div className="flex justify-between text-purple-600"><span>تغطية تأمينية</span><span className="font-mono">-{fmtSAR(financial.totalInsuranceCovered)}</span></div>
            <div className="flex justify-between text-blue-600"><span>ضرائب محصلة ({data.clinic.taxRate}%)</span><span className="font-mono">+{fmtSAR(financial.totalTaxCollected)}</span></div>
            <div className="border-t border-[var(--border)] pt-2 mt-2 flex justify-between font-bold text-emerald-600"><span>صافي المحصّل</span><span className="font-mono">{fmtSAR(financial.totalRevenue)}</span></div>
            <div className="flex justify-between text-amber-600"><span>المستحق</span><span className="font-mono">{fmtSAR(financial.totalOutstanding)}</span></div>
            <div className="border-t border-[var(--border)] pt-2 mt-2 flex justify-between font-bold"><span>نسبة التحصيل</span><span className="text-[var(--primary)]">{financial.collectionRate}%</span></div>
          </div>
        </div>

        {/* Service Types */}
        {financial.byServiceType.length > 0 && (
          <div className="card overflow-hidden">
            <div className="card-header"><h3 className="text-sm font-semibold">حسب نوع الخدمة</h3></div>
            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead><tr><th>النوع</th><th>العمليات</th><th>الإيرادات</th><th>النسبة</th></tr></thead>
                <tbody>
                  {financial.byServiceType.map((s, i) => (
                    <tr key={i}>
                      <td className="text-xs font-medium">{s.type}</td>
                      <td className="text-xs">{s.count}</td>
                      <td className="text-xs font-bold">{fmtSAR(s.total)}</td>
                      <td className="text-xs">{financial.totalInvoiced > 0 ? Math.round((s.total / financial.totalInvoiced) * 100) : 0}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Top Patients */}
        {financial.topPatients.length > 0 && (
          <div className="card overflow-hidden">
            <div className="card-header"><h3 className="text-sm font-semibold">أعلى 5 مرضى حسب الإيرادات</h3></div>
            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead><tr><th>المريض</th><th>الزيارات</th><th>المدفوع</th></tr></thead>
                <tbody>
                  {financial.topPatients.map((p, i) => (
                    <tr key={i}>
                      <td className="text-xs font-medium">{p.patientNameAr}</td>
                      <td className="text-xs">{p.visitCount}</td>
                      <td className="text-xs font-bold text-emerald-600">{fmtSAR(p.totalPaid)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </ReportSection>

      {/* ═══════════ SECTION 5: STAFF PERFORMANCE ═══════════ */}
      <ReportSection title="أداء الطاقم / Staff Performance" icon={<Stethoscope size={18} />}>
        {/* Staff Overview */}
        <div className="flex flex-wrap gap-3">
          {staff.byRole.map(r => (
            <div key={r.role} className="card px-4 py-3 flex items-center gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">{r.role}</span>
              <span className="text-sm font-bold text-[var(--text-primary)]">{r.count}</span>
            </div>
          ))}
          <div className="card px-4 py-3 flex items-center gap-2 bg-[var(--primary-light)]">
            <span className="text-xs font-medium text-[var(--primary)]">إجمالي</span>
            <span className="text-sm font-bold text-[var(--primary)]">{staff.totalActive}</span>
          </div>
        </div>

        {/* Doctor Performance Table */}
        {staff.doctors.length > 0 && (
          <div className="card overflow-hidden">
            <div className="card-header"><h3 className="text-sm font-semibold">أداء الأطباء</h3></div>
            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead>
                  <tr>
                    <th>الطبيب</th><th>التخصص</th><th>المواعيد</th><th>إكمال%</th><th>عدم حضور%</th><th>السجلات</th><th>الإيرادات</th><th>الاستخدام%</th>
                  </tr>
                </thead>
                <tbody>
                  {staff.doctors.map(d => (
                    <tr key={d.doctorId}>
                      <td className="text-xs font-medium">{d.doctorNameAr}</td>
                      <td className="text-xs text-[var(--text-muted)]">{d.specialization || '—'}</td>
                      <td className="text-xs font-bold">{d.appointments}</td>
                      <td>
                        <span className={cn('text-xs font-semibold px-2 py-0.5 rounded-full',
                          d.appointments > 0 && (d.completed / d.appointments) * 100 >= 90 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                        )}>
                          {d.appointments > 0 ? Math.round((d.completed / d.appointments) * 100) : 0}%
                        </span>
                      </td>
                      <td>
                        <span className={cn('text-xs font-semibold px-2 py-0.5 rounded-full',
                          d.noShowRate > 15 ? 'bg-red-100 text-red-700' : d.noShowRate > 5 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                        )}>{d.noShowRate}%</span>
                      </td>
                      <td className="text-xs">{d.medicalRecords}</td>
                      <td className="text-xs font-bold text-emerald-600">{fmtSAR(d.revenue)}</td>
                      <td>
                        <span className={cn('text-xs font-semibold px-2 py-0.5 rounded-full',
                          d.utilizationRate >= 80 ? 'bg-emerald-100 text-emerald-700' : d.utilizationRate >= 50 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
                        )}>{d.utilizationRate}%</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Top Performers */}
        {staff.doctors.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {topDocByApt && (
              <div className="card p-4 border-2 border-blue-200 bg-blue-50/50">
                <div className="flex items-center gap-2 mb-2"><Award size={16} className="text-blue-600" /><span className="text-xs font-semibold text-blue-700">الأعلى مواعيد</span></div>
                <p className="text-sm font-bold text-[var(--text-primary)]">{topDocByApt.doctorNameAr}</p>
                <p className="text-xs text-[var(--text-muted)]">{topDocByApt.appointments} موعد</p>
              </div>
            )}
            {topDocByRev && (
              <div className="card p-4 border-2 border-emerald-200 bg-emerald-50/50">
                <div className="flex items-center gap-2 mb-2"><Award size={16} className="text-emerald-600" /><span className="text-xs font-semibold text-emerald-700">الأعلى إيرادات</span></div>
                <p className="text-sm font-bold text-[var(--text-primary)]">{topDocByRev.doctorNameAr}</p>
                <p className="text-xs text-[var(--text-muted)]">{fmtSAR(topDocByRev.revenue)}</p>
              </div>
            )}
            {topDocByCompletion && (
              <div className="card p-4 border-2 border-purple-200 bg-purple-50/50">
                <div className="flex items-center gap-2 mb-2"><Award size={16} className="text-purple-600" /><span className="text-xs font-semibold text-purple-700">أفضل إكمال</span></div>
                <p className="text-sm font-bold text-[var(--text-primary)]">{topDocByCompletion.doctorNameAr}</p>
                <p className="text-xs text-[var(--text-muted)]">{topDocByCompletion.appointments > 0 ? Math.round((topDocByCompletion.completed / topDocByCompletion.appointments) * 100) : 0}% إكمال</p>
              </div>
            )}
          </div>
        )}
      </ReportSection>
    </div>
  )
}
