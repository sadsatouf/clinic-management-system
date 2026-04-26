import { AppError, AuthError, PermissionError, NotFoundError, ValidationError, RateLimitError, getErrorMessage } from '@/lib/errors'
import { logger } from '@/lib/logger'
import type { PaginatedResult } from '@/types'

// ═══════════════════════════════════════
// Consistent API Response Helpers
// ═══════════════════════════════════════

export function apiSuccess<T>(data: T, message?: string) {
  return Response.json({
    success: true,
    data,
    message,
    timestamp: new Date().toISOString(),
  })
}

export function apiError(
  error: string,
  statusCode: number = 500,
  details?: unknown
) {
  return Response.json({
    success: false,
    error,
    details,
    timestamp: new Date().toISOString(),
  }, { status: statusCode })
}

export function apiPaginated<T>(result: PaginatedResult<T>) {
  return Response.json({
    success: true,
    data: result.items,
    pagination: {
      total:      result.total,
      page:       result.page,
      pageSize:   result.pageSize,
      totalPages: result.totalPages,
    },
    timestamp: new Date().toISOString(),
  })
}

// ═══════════════════════════════════════
// Error Handler Wrapper for API Routes
// ═══════════════════════════════════════

export function withApiErrorHandler(
  handler: (req: Request, ctx?: unknown) => Promise<Response>
) {
  return async (req: Request, ctx?: unknown) => {
    try {
      return await handler(req, ctx)
    } catch (err) {
      if (err instanceof AuthError)       return apiError(getErrorMessage(err), 401)
      if (err instanceof PermissionError) return apiError(getErrorMessage(err), 403)
      if (err instanceof NotFoundError)   return apiError(getErrorMessage(err), 404)
      if (err instanceof ValidationError) return apiError(getErrorMessage(err), 422)
      if (err instanceof RateLimitError)  return apiError(getErrorMessage(err), 429)
      if (err instanceof AppError)        return apiError(getErrorMessage(err), err.statusCode)

      logger.error('Unhandled API error', {
        error: err instanceof Error ? err.message : String(err),
        path: new URL(req.url).pathname,
      })
      return apiError('Internal server error', 500)
    }
  }
}
