import { RateLimitError } from '@/lib/errors'

// ═══════════════════════════════════════
// In-memory Rate Limiter (LRU-style)
// Replace with @upstash/ratelimit + Redis in production
// ═══════════════════════════════════════

interface RateLimitResult {
  success: boolean
  limit: number
  remaining: number
  reset: number
}

const store = new Map<string, number[]>()

// Cleanup stale entries every 5 minutes
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now()
    for (const [key, timestamps] of store.entries()) {
      const fresh = timestamps.filter(t => now - t < 15 * 60 * 1000)
      if (fresh.length === 0) store.delete(key)
      else store.set(key, fresh)
    }
  }, 5 * 60 * 1000)
}

export function rateLimit(options: {
  key: string
  limit: number
  windowMs: number
}): RateLimitResult {
  const { key, limit, windowMs } = options
  const now = Date.now()
  const windowStart = now - windowMs

  const requests = (store.get(key) || []).filter(t => t > windowStart)
  requests.push(now)
  store.set(key, requests)

  const remaining = Math.max(0, limit - requests.length)
  const reset = Math.ceil((windowStart + windowMs) / 1000)

  return {
    success: requests.length <= limit,
    limit,
    remaining,
    reset,
  }
}

// ═══════════════════════════════════════
// Rate Limit Configs
// ═══════════════════════════════════════

export const RATE_LIMITS = {
  // Auth
  LOGIN:          { limit: 5,   windowMs: 15 * 60 * 1000 },
  OTP_SEND:       { limit: 3,   windowMs: 60 * 60 * 1000 },
  OTP_VERIFY:     { limit: 5,   windowMs: 10 * 60 * 1000 },

  // API
  API_GENERAL:    { limit: 100, windowMs: 60 * 1000 },
  API_EXPORT:     { limit: 10,  windowMs: 60 * 60 * 1000 },
  API_REPORT:     { limit: 20,  windowMs: 60 * 60 * 1000 },

  // Portal
  PORTAL_BOOKING: { limit: 10,  windowMs: 60 * 60 * 1000 },
  PORTAL_SEARCH:  { limit: 30,  windowMs: 60 * 1000 },
} as const

// ═══════════════════════════════════════
// Helpers
// ═══════════════════════════════════════

export function checkRateLimit(
  identifier: string,
  config: keyof typeof RATE_LIMITS
): void {
  const limits = RATE_LIMITS[config]
  const key = `${config}:${identifier}`
  const result = rateLimit({ key, ...limits })

  if (!result.success) {
    throw new RateLimitError(
      `Rate limit exceeded. Try again in ${Math.ceil((result.reset * 1000 - Date.now()) / 1000 / 60)} minutes`
    )
  }
}

export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
  return {
    'X-RateLimit-Limit':     String(result.limit),
    'X-RateLimit-Remaining': String(result.remaining),
    'X-RateLimit-Reset':     String(result.reset),
    ...(result.success ? {} : { 'Retry-After': String(result.reset - Math.floor(Date.now() / 1000)) }),
  }
}
