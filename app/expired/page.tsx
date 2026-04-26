'use client'

export default function ExpiredPage() {
  const handleRenew = () => {
    try {
      (window as any).electronAPI?.openWhatsappRenewal()
    } catch {
      window.open('https://api.whatsapp.com/send/?phone=963937363122', '_blank')
    }
  }

  const handleEnterKey = () => {
    window.location.href = '/activate'
  }

  return (
    <div style={styles.wrapper}>
      <div style={styles.bgOrb1} />
      <div style={styles.bgOrb2} />

      <div style={styles.card}>
        <div style={styles.iconWrap}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
        </div>

        <h1 style={styles.title}>انتهى الاشتراك</h1>
        <p style={styles.subtitle}>
          انتهت صلاحية اشتراكك. يرجى التجديد لمتابعة استخدام جميع الميزات.
        </p>

        <div style={styles.safeBox}>
          <span style={{ marginLeft: '6px' }}>🛡️</span>
          بياناتك آمنة ولم يتم حذف أي شيء
        </div>

        <button
          id="renew-whatsapp-button"
          onClick={handleRenew}
          style={styles.whatsappButton}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" style={{ marginLeft: '8px' }}>
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
          </svg>
          تجديد عبر واتساب
        </button>

        <button
          id="enter-new-key-button"
          onClick={handleEnterKey}
          style={styles.keyButton}
        >
          <span style={{ marginLeft: '6px' }}>🔑</span>
          إدخال مفتاح ترخيص جديد
        </button>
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
    background: 'linear-gradient(135deg, #1A0A0A 0%, #2D1515 50%, #7F1D1D 100%)',
    position: 'relative',
    overflow: 'hidden',
    fontFamily: "'IBM Plex Sans Arabic', sans-serif",
  },
  bgOrb1: {
    position: 'absolute',
    width: '400px',
    height: '400px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(220,38,38,0.2) 0%, transparent 70%)',
    top: '-100px',
    right: '-100px',
  },
  bgOrb2: {
    position: 'absolute',
    width: '300px',
    height: '300px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(245,158,11,0.15) 0%, transparent 70%)',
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
    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.4)',
    animation: 'fadeIn 0.5s ease-out',
  },
  iconWrap: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '80px',
    height: '80px',
    borderRadius: '20px',
    background: 'linear-gradient(135deg, #DC2626 0%, #F59E0B 100%)',
    color: '#fff',
    marginBottom: '24px',
    boxShadow: '0 8px 24px rgba(220,38,38,0.3)',
  },
  title: {
    fontSize: '26px',
    fontWeight: 700,
    color: '#DC2626',
    margin: '0 0 8px',
  },
  subtitle: {
    fontSize: '14px',
    color: '#64748B',
    margin: '0 0 24px',
    lineHeight: '1.7',
  },
  safeBox: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '12px 16px',
    background: '#F0FDF4',
    border: '1px solid #BBF7D0',
    borderRadius: '12px',
    color: '#16A34A',
    fontSize: '13px',
    fontWeight: 500,
    marginBottom: '24px',
  },
  whatsappButton: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '14px',
    background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
    color: '#fff',
    border: 'none',
    borderRadius: '14px',
    fontSize: '16px',
    fontWeight: 600,
    fontFamily: "'IBM Plex Sans Arabic', sans-serif",
    cursor: 'pointer',
    marginBottom: '12px',
    boxShadow: '0 4px 12px rgba(37,211,102,0.3)',
    transition: 'all 0.2s ease',
  },
  keyButton: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '14px',
    background: 'transparent',
    color: '#64748B',
    border: '2px solid #E2E8F0',
    borderRadius: '14px',
    fontSize: '15px',
    fontWeight: 600,
    fontFamily: "'IBM Plex Sans Arabic', sans-serif",
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
}
