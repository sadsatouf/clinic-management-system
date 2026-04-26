'use client'

import { useState, useEffect, useRef, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Shield, Eye, EyeOff, Loader2, Globe } from 'lucide-react'
import { saveSession, clearSession, verifySession, getApiBase } from '@/lib/auth-client'

function LoginForm() {
  const searchParams = useSearchParams()
  const callbackUrl = searchParams.get('callbackUrl') || searchParams.get('from') || '/dashboard'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [checking, setChecking] = useState(true)
  const [setupSuccess, setSetupSuccess] = useState(false)
  const [locale, setLocale] = useState<'ar' | 'en'>('ar')
  const checkDone = useRef(false)

  // On mount: check setup status + check if already logged in
  useEffect(() => {
    if (checkDone.current) return
    checkDone.current = true

    async function initialize() {
      try {
        const apiBase = getApiBase()

        // 1. Check if setup is needed
        const statusRes = await fetch(`${apiBase}/setup/status`, { credentials: 'include' })
        const statusData = await statusRes.json()

        if (statusData.data?.isReady === false) {
          window.location.replace('/setup')
          return
        }

        // 2. Check if already logged in via localStorage + server verification
        const user = await verifySession()
        if (user?.id) {
          // Already logged in → go to dashboard
          window.location.replace('/dashboard')
          return
        }

        // 3. Clear any stale session data
        clearSession()

        // 4. Check for setup success message
        if (searchParams.get('setup') === 'success') {
          setSetupSuccess(true)
        }
      } catch {
        // API not ready yet — just show the login form
      } finally {
        setChecking(false)
      }
    }

    initialize()
  }, [])

  const t = locale === 'ar'
    ? {
        title: 'مرحباً بعودتك',
        subtitle: 'سجّل دخولك إلى نظام إدارة العيادة',
        email: 'البريد الإلكتروني',
        password: 'كلمة المرور',
        remember: 'تذكرني',
        forgot: 'نسيت كلمة المرور؟',
        login: 'تسجيل الدخول',
        logging: 'جارٍ تسجيل الدخول...',
        error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
        welcome: 'قم بتبسيط عمليات عيادتك من خلال نظام الإدارة الشامل',
        trusted: 'موثوق به من قبل المتخصصين في الرعاية الصحية',
        features: ['إدارة المرضى', 'جدولة المواعيد', 'السجلات الطبية', 'الفوترة والتقارير'],
      }
    : {
        title: 'Welcome Back',
        subtitle: 'Sign in to your clinic management system',
        email: 'Email address',
        password: 'Password',
        remember: 'Remember me',
        forgot: 'Forgot password?',
        login: 'Sign In',
        logging: 'Signing in...',
        error: 'Invalid email or password',
        welcome: 'Streamline your clinic operations with our comprehensive management system',
        trusted: 'Trusted by healthcare professionals',
        features: ['Patient Management', 'Appointment Scheduling', 'Medical Records', 'Billing & Reports'],
      }

  if (checking) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: '100vh', background: '#F8FAFC',
        fontFamily: 'Segoe UI, sans-serif', color: '#64748B',
      }}>
        <div style={{ textAlign: 'center' }}>
          <Loader2 className="animate-spin mx-auto mb-3" size={32} />
          <p>Loading... / جارٍ التحميل...</p>
        </div>
      </div>
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const apiBase = getApiBase()

      const res = await fetch(`${apiBase}/auth/login`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password: password,
        }),
      })

      const data = await res.json()

      if (!data.success) {
        setError(data.error || t.error)
        setLoading(false)
        return
      }

      // SUCCESS — Save session to localStorage BEFORE navigating
      const { token, user } = data.data
      if (token) {
        saveSession(token, user)
      }

      // Small delay to ensure localStorage is written
      await new Promise(r => setTimeout(r, 100))

      // Navigate using replace (no history entry = no back-button loop)
      window.location.replace(callbackUrl)

    } catch (err) {
      console.error('[Login] Error:', err)
      setError(t.error)
      setLoading(false)
    }
  }

  return (
    <div
      className="min-h-screen flex"
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
      style={{ fontFamily: locale === 'ar' ? "'IBM Plex Sans Arabic', sans-serif" : "'Plus Jakarta Sans', sans-serif" }}
    >
      {/* Left Panel — Branding */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <div className="absolute inset-0 gradient-primary" />
        <div className="absolute inset-0 opacity-10">
          <svg className="w-full h-full" viewBox="0 0 800 800">
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>

        <div className="relative z-10 flex flex-col justify-center px-16 text-white">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
              <Shield size={28} className="text-white" />
            </div>
            <span className="text-2xl font-bold">
              {locale === 'ar' ? 'إدارة العيادة' : 'Clinic CMS'}
            </span>
          </div>

          <h2 className="text-3xl font-bold mb-4 leading-tight">
            {t.welcome}
          </h2>
          <p className="text-white/70 text-lg mb-10">
            {t.trusted}
          </p>

          <div className="space-y-4">
            {t.features.map((feature, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                  <svg className="w-4 h-4 text-[var(--accent)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span className="text-white/90 font-medium">{feature}</span>
              </div>
            ))}
          </div>

          {/* Decorative circles */}
          <div className="absolute -bottom-20 -start-20 w-64 h-64 bg-white/5 rounded-full" />
          <div className="absolute -top-10 -end-10 w-48 h-48 bg-white/5 rounded-full" />
        </div>
      </div>

      {/* Right Panel — Login Form */}
      <div className="flex-1 flex flex-col justify-center items-center px-6 py-12 bg-[var(--bg)]">
        {/* Language Toggle */}
        <div className="absolute top-6 end-6">
          <button
            onClick={() => setLocale(locale === 'ar' ? 'en' : 'ar')}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full border border-[var(--border)] hover:bg-white transition-all"
          >
            <Globe size={14} />
            {locale === 'ar' ? 'English' : 'عربي'}
          </button>
        </div>

        {/* Mobile Logo */}
        <div className="lg:hidden flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
            <Shield size={22} className="text-white" />
          </div>
          <span className="text-xl font-bold text-[var(--primary)]">
            {locale === 'ar' ? 'إدارة العيادة' : 'Clinic CMS'}
          </span>
        </div>

        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-[var(--text-primary)] mb-2">
              {t.title}
            </h1>
            <p className="text-[var(--text-secondary)]">
              {t.subtitle}
            </p>
          </div>

          {/* Setup success banner */}
          {setupSuccess && (
            <div style={{
              background: '#DCFCE7', color: '#16A34A', padding: '12px 16px',
              borderRadius: '8px', marginBottom: '16px', fontSize: '14px',
            }}>
              ✅ Setup complete! Please log in. / اكتمل الإعداد! سجّل دخولك.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Honeypot (bot detection) */}
            <input type="text" name="website" className="hidden" tabIndex={-1} autoComplete="off" />

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 animate-fade-in">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                {t.email}
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoFocus
                autoComplete="email"
                className="w-full px-4 py-2.5 bg-white border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-all"
                placeholder={locale === 'ar' ? 'admin@clinic.com' : 'admin@clinic.com'}
                dir="ltr"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                {t.password}
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="w-full px-4 py-2.5 bg-white border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-all pe-10"
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 rounded border-[var(--border)] text-[var(--primary)] focus:ring-[var(--primary)]" />
                <span className="text-sm text-[var(--text-secondary)]">{t.remember}</span>
              </label>
              <button type="button" className="text-sm text-[var(--primary)] hover:underline font-medium">
                {t.forgot}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 gradient-primary text-white font-semibold rounded-lg text-sm hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 shadow-lg shadow-[var(--primary)]/20"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  {t.logging}
                </>
              ) : (
                t.login
              )}
            </button>
          </form>

          <p className="mt-8 text-center text-xs text-[var(--text-muted)]">
            © {new Date().getFullYear()} Clinic Management System
          </p>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin" size={32} /></div>}>
      <LoginForm />
    </Suspense>
  )
}
