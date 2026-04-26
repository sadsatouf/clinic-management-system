import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// ═══════════════════════════════════════════════════════════
// Middleware COMPLETELY DISABLED
// Each page handles its own auth check via localStorage.
// This prevents redirect loops in Electron where cookies
// may not be sent reliably between Next.js middleware and
// the Express backend.
// ═══════════════════════════════════════════════════════════

export function middleware(_request: NextRequest) {
  return NextResponse.next()
}

export const config = {
  matcher: [],  // Empty = runs on NO routes = disabled
}
