'use client'
import { useEffect, useState, ReactNode } from 'react'

interface Props {
  children: ReactNode
}

/**
 * Wraps children in a non-interactive overlay when the license
 * is in grace or expired state, enforcing read-only mode.
 */
export default function ReadOnlyGuard({ children }: Props) {
  const [isReadOnly, setIsReadOnly] = useState(false)

  useEffect(() => {
    const api = (window as any).electronAPI
    if (!api?.getLicenseStatus) return

    api.getLicenseStatus().then((status: any) => {
      setIsReadOnly(status?.status === 'grace')
    })

    api.onLicenseStatusUpdate?.((status: any) => {
      setIsReadOnly(status?.status === 'grace')
    })
  }, [])

  if (isReadOnly) {
    return (
      <div style={{ position: 'relative' }}>
        <div style={{ pointerEvents: 'none', opacity: 0.6 }}>
          {children}
        </div>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            cursor: 'not-allowed',
            zIndex: 50,
          }}
        />
      </div>
    )
  }

  return <>{children}</>
}
