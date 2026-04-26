// Desktop Edition — Subdomain utilities removed
// Single-tenant: no multi-tenancy, no subdomain isolation.
// clinicId is derived from the authenticated user's JWT token.

// These stubs exist for backward compatibility with any remaining imports.

export function getSubdomain(_hostname: string): string | null {
  return 'desktop'
}

export function getSubdomainFromRequest(_req: unknown): string | null {
  return 'desktop'
}

export function getSubdomainFromHeaders(_headers: unknown): string | null {
  return 'desktop'
}
