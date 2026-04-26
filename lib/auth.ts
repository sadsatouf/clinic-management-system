// Desktop Edition — JWT-based auth (replaces NextAuth)
// Auth is handled by Express server at /api/auth/*
// This module provides client-side session utilities

import { api } from '@/lib/api-client'

export interface AuthUser {
  id: string
  email: string
  name: string
  nameAr: string
  role: string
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

// Fetch current user from Express server
export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const result = await api.auth.me()
    if (result.success) {
      return result.data as unknown as AuthUser
    }
    return null
  } catch {
    return null
  }
}

// Login — sets httpOnly cookie via Express
export async function login(email: string, password: string) {
  return api.auth.login(email, password)
}

// Logout — clears httpOnly cookie
export async function logout() {
  return api.auth.logout()
}

// Check if system is initialized (first-run check)
export async function isSystemInitialized(): Promise<boolean> {
  try {
    const result = await api.auth.status()
    if (result.success) {
      return (result.data as { initialized: boolean }).initialized
    }
    return false
  } catch {
    return false
  }
}
