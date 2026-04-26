'use client'

import { useAuth } from '@/lib/auth-context'
import { DashboardContent } from '@/components/dashboard/DashboardContent'

export default function DashboardPage() {
  const { user } = useAuth()
  if (!user) return null

  return <DashboardContent user={user} />
}
