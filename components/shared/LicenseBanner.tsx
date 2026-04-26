'use client'
import { useEffect, useState } from 'react'

export default function LicenseBanner() {
  const [status, setStatus] = useState<any>(null)

  useEffect(() => {
    const api = (window as any).electronAPI
    if (!api?.getLicenseStatus) return

    api.getLicenseStatus().then(setStatus)
    api.onLicenseStatusUpdate?.((s: any) => setStatus(s))
  }, [])

  if (!status) return null

  // Warning banner: 7 days before expiry
  if (status.status === 'valid' && status.daysUntilExpiry != null && status.daysUntilExpiry <= 7) {
    return (
      <div style={warningStyles.bar}>
        <span style={warningStyles.text}>
          ⚠️ ينتهي اشتراكك خلال <strong>{status.daysUntilExpiry} أيام</strong>
        </span>
        <button
          onClick={() => (window as any).electronAPI?.openWhatsappRenewal()}
          style={warningStyles.button}
        >
          تجديد الآن
        </button>
      </div>
    )
  }

  // Grace period: read-only mode
  if (status.status === 'grace') {
    return (
      <div style={graceStyles.bar}>
        <span style={graceStyles.text}>
          🔒 <strong>وضع القراءة فقط</strong> — انتهى الاشتراك. جدّد لإعادة تمكين التعديل.
        </span>
        <button
          onClick={() => (window as any).electronAPI?.openWhatsappRenewal()}
          style={graceStyles.button}
        >
          تجديد الاشتراك
        </button>
      </div>
    )
  }

  return null
}

const warningStyles: Record<string, React.CSSProperties> = {
  bar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 16px',
    background: '#FEF3C7',
    borderBottom: '1px solid #FDE68A',
    fontFamily: "'IBM Plex Sans Arabic', sans-serif",
    fontSize: '13px',
    zIndex: 100,
  },
  text: {
    color: '#92400E',
  },
  button: {
    padding: '4px 12px',
    background: '#F59E0B',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '12px',
    fontWeight: 600,
    fontFamily: "'IBM Plex Sans Arabic', sans-serif",
    cursor: 'pointer',
    transition: 'background 0.15s ease',
  },
}

const graceStyles: Record<string, React.CSSProperties> = {
  bar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 16px',
    background: '#FEE2E2',
    borderBottom: '1px solid #FECACA',
    fontFamily: "'IBM Plex Sans Arabic', sans-serif",
    fontSize: '13px',
    zIndex: 100,
  },
  text: {
    color: '#991B1B',
  },
  button: {
    padding: '4px 12px',
    background: '#DC2626',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '12px',
    fontWeight: 600,
    fontFamily: "'IBM Plex Sans Arabic', sans-serif",
    cursor: 'pointer',
    transition: 'background 0.15s ease',
  },
}
