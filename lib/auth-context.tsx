'use client'

import { createContext, useContext, useEffect, useState, useRef, ReactNode } from 'react'
import { getStoredToken, getStoredUser, verifySession, saveSession, clearSession, getApiBase } from '@/lib/auth-client'

export interface AuthUser {
  id: string
  email: string
  name: string
  nameAr: string
  role: 'SUPER_ADMIN' | 'ADMIN' | 'DOCTOR' | 'RECEPTIONIST' | 'NURSE'
  clinicId: string
  clinicSlug: string
  avatar?: string
  clinic?: {
    id: string
    name: string
    nameAr: string
    slug: string
    logo?: string
  }
}

interface AuthContextType {
  user: AuthUser | null
  loading: boolean
  logout: () => Promise<void>
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  logout: async () => {},
  refresh: async () => {},
})

export function useAuth() {
  return useContext(AuthContext)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  const checkDone = useRef(false)

  const fetchUser = async () => {
    try {
      // Step 1: Check localStorage FIRST (instant, no network)
      const storedUser = getStoredUser()
      const storedToken = getStoredToken()

      if (storedUser && storedToken) {
        // Immediately set user from localStorage — no waiting
        setUser(storedUser as AuthUser)
        setLoading(false)

        // Step 2: Verify with server in background (non-blocking)
        const serverUser = await verifySession()
        if (serverUser?.id) {
          setUser(serverUser as AuthUser)
        } else {
          // Token expired/invalid — clear and reset
          clearSession()
          setUser(null)
          // DON'T redirect here — let each page handle its own redirect
        }
        return
      }

      // No stored session — try cookie-only auth
      const apiBase = getApiBase()
      const res = await fetch(`${apiBase}/auth/me`, { credentials: 'include' })
      const data = await res.json()

      if (data.success && data.data?.id) {
        setUser(data.data as AuthUser)
        // Save to localStorage for next time
        saveSession('cookie-based', data.data)
      } else {
        setUser(null)
        // DON'T redirect — let each page decide
      }
    } catch {
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (checkDone.current) return
    checkDone.current = true
    fetchUser()
  }, [])

  const logout = async () => {
    try {
      const apiBase = getApiBase()
      await fetch(`${apiBase}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      })
    } catch { /* ignore */ }
    clearSession()
    setUser(null)
    window.location.replace('/login')
  }

  const refresh = async () => {
    await fetchUser()
  }

  return (
    <AuthContext.Provider value={{ user, loading, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  )
}
