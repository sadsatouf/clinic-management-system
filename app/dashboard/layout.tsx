'use client'

import { useAuth } from '@/lib/auth-context'
import { DashboardShell } from '@/components/dashboard/DashboardShell'
import ReadOnlyGuard from '@/components/shared/ReadOnlyGuard'
import { Loader2 } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { getStoredToken, getStoredUser, clearSession } from '@/lib/auth-client'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { user, loading } = useAuth()
  const checkDone = useRef(false)

  useEffect(() => {
    if (checkDone.current) return
    checkDone.current = true

    // Check localStorage immediately — if no token, redirect to login
    const storedToken = getStoredToken()
    const storedUser = getStoredUser()

    if (!storedToken || !storedUser) {
      // No session at all → go to login (no loop because login won't redirect back without valid token)
      clearSession()
      window.location.replace('/login')
    }
  }, [])

  // While AuthProvider is loading AND we have a stored user, show the shell
  // This prevents the flash of loading spinner
  if (loading) {
    const storedUser = getStoredUser()
    if (storedUser) {
      // Render dashboard immediately with stored user data
      return (
        <DashboardShell user={storedUser}>
          <ReadOnlyGuard>{children}</ReadOnlyGuard>
        </DashboardShell>
      )
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg)]">
        <Loader2 className="animate-spin text-[var(--primary)]" size={32} />
      </div>
    )
  }

  if (!user) {
    // AuthProvider finished loading but no user — token was invalid
    // Don't redirect here, the useEffect above handles it
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg)]">
        <Loader2 className="animate-spin text-[var(--primary)]" size={32} />
      </div>
    )
  }

  return (
    <DashboardShell user={user}>
      <ReadOnlyGuard>{children}</ReadOnlyGuard>
    </DashboardShell>
  )
}
