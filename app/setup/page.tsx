'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Building2, UserCog, Rocket, ChevronLeft, ChevronRight, Check, AlertCircle, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

const steps = [
  { key: 'clinic', label: 'معلومات العيادة', labelEn: 'Clinic Info', icon: Building2 },
  { key: 'admin', label: 'حساب المدير', labelEn: 'Admin Account', icon: UserCog },
  { key: 'launch', label: 'تأكيد وإطلاق', labelEn: 'Confirm & Launch', icon: Rocket },
]

const currencies = [
  { value: 'SAR', label: 'ريال سعودي (SAR)' },
  { value: 'USD', label: 'دولار أمريكي (USD)' },
  { value: 'AED', label: 'درهم إماراتي (AED)' },
  { value: 'KWD', label: 'دينار كويتي (KWD)' },
  { value: 'BHD', label: 'دينار بحريني (BHD)' },
  { value: 'OMR', label: 'ريال عماني (OMR)' },
  { value: 'QAR', label: 'ريال قطري (QAR)' },
  { value: 'JOD', label: 'دينار أردني (JOD)' },
  { value: 'SYP', label: 'ليرة سورية (SYP)' },
]

const timezones = [
  { value: 'Asia/Riyadh', label: 'الرياض (UTC+3)' },
  { value: 'Asia/Dubai', label: 'دبي (UTC+4)' },
  { value: 'Asia/Kuwait', label: 'الكويت (UTC+3)' },
  { value: 'Asia/Bahrain', label: 'البحرين (UTC+3)' },
  { value: 'Asia/Qatar', label: 'قطر (UTC+3)' },
  { value: 'Asia/Muscat', label: 'مسقط (UTC+4)' },
  { value: 'Asia/Amman', label: 'عمّان (UTC+3)' },
  { value: 'Asia/Damascus', label: 'دمشق (UTC+3)' },
]

/**
 * Get the API base URL — reads the dynamic port injected by Electron
 */
function getApiBase(): string {
  if (typeof window !== 'undefined' && (window as any).__API_BASE__) {
    return (window as any).__API_BASE__
  }
  return '/api' // fallback for SSR / same-origin
}

export default function SetupPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [checking, setChecking] = useState(true)
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  // Form state
  const [clinicName, setClinicName] = useState('')
  const [clinicNameAr, setClinicNameAr] = useState('')
  const [currency, setCurrency] = useState('SAR')
  const [timezone, setTimezone] = useState('Asia/Riyadh')
  const [adminName, setAdminName] = useState('')
  const [adminNameAr, setAdminNameAr] = useState('')
  const [adminEmail, setAdminEmail] = useState('')
  const [adminPassword, setAdminPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  // On mount: check if setup is already done
  useEffect(() => {
    async function checkSetup() {
      try {
        const apiBase = getApiBase()
        const res = await fetch(`${apiBase}/setup/status`)
        const data = await res.json()

        if (data.data?.isReady) {
          // Already initialized → go to login
          router.replace('/login')
          return
        }
      } catch {
        // API not ready yet — wait and retry
        setTimeout(checkSetup, 1000)
        return
      }
      setChecking(false)
    }

    checkSetup()
  }, [router])

  const canGoNext = (): boolean => {
    if (step === 0) return !!(clinicName)
    if (step === 1) return !!(adminName && adminEmail && adminPassword && confirmPassword)
    return true
  }

  const handleNext = () => {
    setError('')
    setFieldErrors({})

    if (step === 1) {
      if (adminPassword.length < 8) {
        setFieldErrors({ adminPassword: 'يجب أن تكون 8 أحرف على الأقل / Min 8 characters' })
        return
      }
      if (!/[A-Z]/.test(adminPassword)) {
        setFieldErrors({ adminPassword: 'يجب أن تحتوي على حرف كبير / Must contain uppercase' })
        return
      }
      if (!/[0-9]/.test(adminPassword)) {
        setFieldErrors({ adminPassword: 'يجب أن تحتوي على رقم / Must contain a number' })
        return
      }
      if (adminPassword !== confirmPassword) {
        setFieldErrors({ confirmPassword: 'كلمتا المرور غير متطابقتين / Passwords do not match' })
        return
      }
    }

    if (step < 2) setStep(step + 1)
  }

  const handleLaunch = async () => {
    setLoading(true)
    setError('')
    setFieldErrors({})

    try {
      const apiBase = getApiBase()
      const res = await fetch(`${apiBase}/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clinicName,
          clinicNameAr,
          slug: clinicName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'clinic',
          currency,
          timezone,
          adminName,
          adminNameAr,
          adminEmail,
          adminPassword,
        }),
      })

      const data = await res.json()

      if (data.success) {
        router.push('/login?setup=success')
      } else {
        setError(data.error || 'Setup failed')
        if (data.fieldErrors) setFieldErrors(data.fieldErrors)
        // Go back to relevant step
        if (data.fieldErrors?.slug) setStep(0)
        if (data.fieldErrors?.adminEmail) setStep(1)
      }
    } catch (err) {
      setError('Connection error. Please try again. / خطأ في الاتصال')
    } finally {
      setLoading(false)
    }
  }

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/30 to-teal-50/20">
        <div className="text-center">
          <Loader2 className="animate-spin mx-auto mb-3 text-blue-600" size={32} />
          <p className="text-slate-500 text-sm">Loading... / جارٍ التحميل...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-teal-50/20 flex items-center justify-center p-4" dir="rtl">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center text-white text-2xl font-bold mx-auto mb-4 shadow-lg shadow-blue-500/25">
            ش
          </div>
          <h1 className="text-2xl font-bold text-slate-800">إعداد النظام</h1>
          <p className="text-sm text-slate-500 mt-1">System Setup — First-time configuration</p>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {steps.map((s, i) => {
            const Icon = s.icon
            return (
              <div key={s.key} className="flex items-center gap-2">
                <button
                  onClick={() => i < step && setStep(i)}
                  className={cn(
                    'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all',
                    i === step
                      ? 'bg-[var(--primary)] text-white shadow-sm'
                      : i < step
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-white text-slate-400 border border-slate-200'
                  )}
                >
                  {i < step ? <Check size={14} /> : <Icon size={14} />}
                  <span className="hidden sm:inline">{s.label}</span>
                  <span className="sm:hidden">{i + 1}</span>
                </button>
                {i < steps.length - 1 && (
                  <div className={cn('w-8 h-0.5 rounded', i < step ? 'bg-emerald-400' : 'bg-slate-200')} />
                )}
              </div>
            )
          })}
        </div>

        {/* Error */}
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 flex items-center gap-2">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden">
          {/* Step 1: Clinic Info */}
          {step === 0 && (
            <div className="p-8 space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-slate-800">معلومات العيادة</h2>
                <p className="text-xs text-slate-500 mt-0.5">البيانات الأساسية للعيادة / Clinic Information</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <InputField label="Clinic Name (EN) *" value={clinicName} onChange={setClinicName} dir="ltr" error={fieldErrors.clinicName} placeholder="Modern Clinic" />
                <InputField label="اسم العيادة (عربي)" value={clinicNameAr} onChange={setClinicNameAr} error={fieldErrors.clinicNameAr} placeholder="العيادة الحديثة" />
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">العملة الافتراضية</label>
                  <select value={currency} onChange={e => setCurrency(e.target.value)} className="input-field">
                    {currencies.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">المنطقة الزمنية</label>
                  <select value={timezone} onChange={e => setTimezone(e.target.value)} className="input-field">
                    {timezones.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Admin Account */}
          {step === 1 && (
            <div className="p-8 space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-slate-800">حساب المدير</h2>
                <p className="text-xs text-slate-500 mt-0.5">هذا الحساب سيكون المدير الأعلى للنظام / Admin Account</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <InputField label="Full Name (EN) *" value={adminName} onChange={setAdminName} dir="ltr" error={fieldErrors.adminName} placeholder="John Doe" />
                <InputField label="الاسم الكامل (عربي)" value={adminNameAr} onChange={setAdminNameAr} error={fieldErrors.adminNameAr} placeholder="جون دو" />
                <div className="md:col-span-2">
                  <InputField label="البريد الإلكتروني * / Email" value={adminEmail} onChange={setAdminEmail} dir="ltr" type="email" error={fieldErrors.adminEmail} placeholder="admin@clinic.com" />
                </div>
                <InputField label="كلمة المرور * / Password" value={adminPassword} onChange={setAdminPassword} dir="ltr" type="password" error={fieldErrors.adminPassword} placeholder="••••••••" hint="8+ أحرف، حرف كبير، رقم" />
                <InputField label="تأكيد كلمة المرور * / Confirm" value={confirmPassword} onChange={setConfirmPassword} dir="ltr" type="password" error={fieldErrors.confirmPassword} placeholder="••••••••" />
              </div>
            </div>
          )}

          {/* Step 3: Confirm & Launch */}
          {step === 2 && (
            <div className="p-8 space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-slate-800">تأكيد وإطلاق</h2>
                <p className="text-xs text-slate-500 mt-0.5">راجع البيانات قبل إطلاق النظام / Review & Launch</p>
              </div>

              <div className="bg-slate-50 rounded-xl p-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <SummaryItem label="العيادة (EN)" value={clinicName} />
                  {clinicNameAr && <SummaryItem label="العيادة (عربي)" value={clinicNameAr} />}
                  <SummaryItem label="العملة" value={currency} />
                  <SummaryItem label="المنطقة الزمنية" value={timezone} />
                </div>

                <div className="border-t border-slate-200 pt-4">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">حساب المدير</p>
                  <div className="grid grid-cols-2 gap-4">
                    <SummaryItem label="الاسم (EN)" value={adminName} />
                    {adminNameAr && <SummaryItem label="الاسم (عربي)" value={adminNameAr} />}
                    <SummaryItem label="البريد" value={adminEmail} mono />
                    <SummaryItem label="الدور" value="SUPER_ADMIN" mono />
                  </div>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-700">
                <strong>تنبيه:</strong> هذه المعلومات ستُحفظ محلياً على هذا الجهاز.
                <br />This information will be saved locally on this device.
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="px-8 py-5 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
            <button
              onClick={() => setStep(Math.max(0, step - 1))}
              disabled={step === 0}
              className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-500 hover:text-slate-700 disabled:opacity-30 transition-colors"
            >
              <ChevronRight size={16} />
              السابق
            </button>

            {step < 2 ? (
              <button
                onClick={handleNext}
                disabled={!canGoNext()}
                className="flex items-center gap-1.5 px-6 py-2.5 text-sm font-semibold text-white gradient-primary rounded-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md shadow-blue-500/20"
              >
                التالي
                <ChevronLeft size={16} />
              </button>
            ) : (
              <button
                onClick={handleLaunch}
                disabled={loading}
                className="flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-all shadow-md shadow-emerald-500/20"
              >
                {loading ? (
                  <><Loader2 size={16} className="animate-spin" /> جارٍ الإعداد...</>
                ) : (
                  <><Rocket size={16} /> إطلاق النظام / Launch</>
                )}
              </button>
            )}
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-400 mt-6">
          Clinic Management System v1.0
        </p>
      </div>

      <style jsx>{`
        .input-field {
          width: 100%;
          padding: 0.625rem 0.75rem;
          border: 1px solid #e2e8f0;
          border-radius: 0.5rem;
          font-size: 0.875rem;
          outline: none;
          transition: all 0.15s;
        }
        .input-field:focus {
          border-color: var(--primary);
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
        }
        .input-field-error {
          border-color: #ef4444;
        }
      `}</style>
    </div>
  )
}

// ═══════════════════════════════════════
// Sub-components
// ═══════════════════════════════════════

function InputField({ label, value, onChange, dir, type = 'text', error, placeholder, hint }: {
  label: string; value: string; onChange: (v: string) => void
  dir?: 'ltr' | 'rtl'; type?: string; error?: string; placeholder?: string; hint?: string
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1.5">{label}</label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        dir={dir}
        className={cn('input-field', error && 'input-field-error')}
      />
      {hint && <p className="text-[10px] text-slate-400 mt-1">{hint}</p>}
      {error && <p className="text-[10px] text-red-500 mt-1">{error}</p>}
    </div>
  )
}

function SummaryItem({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-[10px] text-slate-400 mb-0.5">{label}</p>
      <p className={cn('text-sm font-medium text-slate-800', mono && 'font-mono')}>{value}</p>
    </div>
  )
}
