'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function ActivatePage() {
  const [key, setKey] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const handleKeyChange = (value: string) => {
    const clean = value.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 16)
    const formatted = clean.match(/.{1,4}/g)?.join('-') || clean
    setKey(formatted)
  }

  const handleActivate = async () => {
    if (key.replace(/-/g, '').length !== 16) {
      setError('يرجى إدخال مفتاح صالح مكون من 16 حرفاً')
      return
    }
    setLoading(true)
    setError('')
    try {
      const result = await (window as any).electronAPI.activateLicense(key)
      if (result.success) {
        router.push('/')
      } else {
        const errorMessages: Record<string, string> = {
          'Invalid key': 'مفتاح غير صالح',
          'Key revoked': 'تم إلغاء هذا المفتاح',
          'Key expired': 'مفتاح منتهي الصلاحية',
          'Hardware mismatch': 'هذا المفتاح مرتبط بجهاز آخر',
        }
        setError(errorMessages[result.error] || result.error || 'فشل التفعيل')
      }
    } catch {
      setError('حدث خطأ غير متوقع')
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !loading) handleActivate()
  }

  return (
    <div style={styles.wrapper}>
      <div style={styles.bgOrb1} />
      <div style={styles.bgOrb2} />

      <div style={styles.card}>
        <div style={styles.iconWrap}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
          </svg>
        </div>

        <h1 style={styles.title}>تفعيل النظام</h1>
        <p style={styles.subtitle}>
          أدخل مفتاح الترخيص لتفعيل نظام إدارة العيادة
          <br />
          يتطلب التفعيل اتصالاً بالإنترنت لمرة واحدة فقط
        </p>

        <div style={styles.inputWrapper}>
          <input
            id="license-key-input"
            type="text"
            placeholder="XXXX-XXXX-XXXX-XXXX"
            value={key}
            onChange={(e) => handleKeyChange(e.target.value)}
            onKeyDown={handleKeyDown}
            style={styles.input}
            maxLength={19}
            dir="ltr"
            autoFocus
          />
        </div>

        {error && (
          <div style={styles.errorBox}>
            <span style={{ marginLeft: '6px' }}>⚠️</span>
            {error}
          </div>
        )}

        <button
          id="activate-button"
          onClick={handleActivate}
          disabled={loading}
          style={{
            ...styles.button,
            ...(loading ? styles.buttonDisabled : {}),
          }}
        >
          {loading ? (
            <span style={styles.spinner}>⏳</span>
          ) : (
            'تفعيل'
          )}
        </button>

        <div style={styles.footer}>
          <div style={styles.footerItem}>
            <span style={styles.footerIcon}>✅</span>
            <span>بعد التفعيل، يعمل النظام بدون إنترنت</span>
          </div>
          <div style={styles.footerItem}>
            <span style={styles.footerIcon}>🔒</span>
            <span>الترخيص مرتبط بهذا الجهاز</span>
          </div>
        </div>
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  wrapper: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 50%, #0F4C81 100%)',
    position: 'relative',
    overflow: 'hidden',
    fontFamily: "'IBM Plex Sans Arabic', sans-serif",
  },
  bgOrb1: {
    position: 'absolute',
    width: '400px',
    height: '400px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(15,76,129,0.3) 0%, transparent 70%)',
    top: '-100px',
    right: '-100px',
  },
  bgOrb2: {
    position: 'absolute',
    width: '300px',
    height: '300px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(0,180,162,0.2) 0%, transparent 70%)',
    bottom: '-80px',
    left: '-80px',
  },
  card: {
    position: 'relative',
    zIndex: 1,
    background: 'rgba(255,255,255,0.95)',
    backdropFilter: 'blur(20px)',
    borderRadius: '24px',
    padding: '48px 40px',
    width: '100%',
    maxWidth: '440px',
    textAlign: 'center',
    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.1)',
    animation: 'fadeIn 0.5s ease-out',
  },
  iconWrap: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '80px',
    height: '80px',
    borderRadius: '20px',
    background: 'linear-gradient(135deg, #0F4C81 0%, #00B4A2 100%)',
    color: '#fff',
    marginBottom: '24px',
    boxShadow: '0 8px 24px rgba(15,76,129,0.3)',
  },
  title: {
    fontSize: '26px',
    fontWeight: 700,
    color: '#0F172A',
    margin: '0 0 8px',
  },
  subtitle: {
    fontSize: '14px',
    color: '#64748B',
    margin: '0 0 32px',
    lineHeight: '1.7',
  },
  inputWrapper: {
    marginBottom: '16px',
  },
  input: {
    width: '100%',
    border: '2px solid #E2E8F0',
    borderRadius: '14px',
    padding: '14px 16px',
    textAlign: 'center',
    fontSize: '20px',
    letterSpacing: '3px',
    fontFamily: "'JetBrains Mono', monospace",
    fontWeight: 500,
    color: '#0F172A',
    outline: 'none',
    transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
    boxSizing: 'border-box' as const,
  },
  errorBox: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '4px',
    padding: '10px 16px',
    background: '#FEE2E2',
    border: '1px solid #FECACA',
    borderRadius: '10px',
    color: '#DC2626',
    fontSize: '13px',
    fontWeight: 500,
    marginBottom: '16px',
  },
  button: {
    width: '100%',
    padding: '14px',
    background: 'linear-gradient(135deg, #0F4C81 0%, #1A5C94 100%)',
    color: '#fff',
    border: 'none',
    borderRadius: '14px',
    fontSize: '16px',
    fontWeight: 600,
    fontFamily: "'IBM Plex Sans Arabic', sans-serif",
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    boxShadow: '0 4px 12px rgba(15,76,129,0.3)',
  },
  buttonDisabled: {
    opacity: 0.6,
    cursor: 'not-allowed',
  },
  spinner: {
    display: 'inline-block',
    animation: 'pulse-soft 1s ease-in-out infinite',
  },
  footer: {
    marginTop: '28px',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '8px',
  },
  footerItem: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    fontSize: '12px',
    color: '#94A3B8',
  },
  footerIcon: {
    fontSize: '14px',
  },
}
