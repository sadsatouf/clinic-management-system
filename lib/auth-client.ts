// ═══════════════════════════════════════════════════════════
// Central Auth Management — Single source of truth
// Used by login page, dashboard layout, and auth context
// ═══════════════════════════════════════════════════════════

const TOKEN_KEY = 'cms_auth_token'
const USER_KEY  = 'cms_auth_user'

export function saveSession(token: string, user: any): void {
  try {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(user))
  } catch { /* SSR or storage full */ }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  } catch { /* SSR */ }
}

export function getStoredToken(): string | null {
  try { return localStorage.getItem(TOKEN_KEY) }
  catch { return null }
}

export function getStoredUser(): any | null {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

export function getApiBase(): string {
  if (typeof window === 'undefined') return '/api'
  const w = window as any
  if (w.__API_BASE__) return w.__API_BASE__
  return `${window.location.protocol}//${window.location.host}/api`
}

/**
 * Verify token with server. Returns user data or null.
 * On network error, falls back to stored user (offline scenario).
 */
export async function verifySession(): Promise<any | null> {
  const token = getStoredToken()
  if (!token) return null

  try {
    const apiBase = getApiBase()
    const res = await fetch(`${apiBase}/auth/me`, {
      credentials: 'include',
      headers: {
        'Authorization': `Bearer ${token}`,
        'x-auth-token': token,
      },
    })

    const data = await res.json()

    if (data.success && data.data?.id) {
      // Update stored user with fresh data
      saveSession(token, data.data)
      return data.data
    }

    // Token invalid — clear it
    clearSession()
    return null
  } catch {
    // Network error — assume still valid (offline scenario)
    return getStoredUser()
  }
}
