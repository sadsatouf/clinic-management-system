// ═══════════════════════════════════════
// Structured Logger
// Console in dev, JSON in production
// Ready for Axiom / Datadog / CloudWatch
// ═══════════════════════════════════════

type LogLevel = 'debug' | 'info' | 'warn' | 'error'

interface LogEntry {
  level: LogLevel
  message: string
  timestamp: string
  service: string
  userId?: string
  clinicId?: string
  requestId?: string
  action?: string
  entity?: string
  entityId?: string
  duration?: number
  error?: string
  stack?: string
  [key: string]: unknown
}

class Logger {
  private service: string

  constructor(service: string) {
    this.service = service
  }

  private log(level: LogLevel, message: string, context?: Record<string, unknown>) {
    const entry: LogEntry = {
      level,
      message,
      timestamp: new Date().toISOString(),
      service: this.service,
      ...context,
    }

    if (process.env.NODE_ENV === 'development') {
      const color: Record<LogLevel, string> = {
        debug: '\x1b[36m',
        info:  '\x1b[32m',
        warn:  '\x1b[33m',
        error: '\x1b[31m',
      }
      const prefix = `${color[level]}[${level.toUpperCase()}]\x1b[0m [${this.service}]`
      if (context && Object.keys(context).length > 0) {
        console.log(`${prefix} ${message}`, context)
      } else {
        console.log(`${prefix} ${message}`)
      }
    } else {
      // Production: structured JSON logs
      console.log(JSON.stringify(entry))
    }
  }

  debug(message: string, context?: Record<string, unknown>) { this.log('debug', message, context) }
  info(message: string, context?: Record<string, unknown>)  { this.log('info', message, context) }
  warn(message: string, context?: Record<string, unknown>)  { this.log('warn', message, context) }
  error(message: string, context?: Record<string, unknown>) { this.log('error', message, context) }

  action(params: {
    userId: string
    clinicId: string
    action: string
    entity: string
    entityId: string
  }) {
    this.info(`ACTION: ${params.action} ${params.entity}`, params)
  }

  httpError(params: { status: number; path: string; userId?: string; message: string }) {
    this.warn(`HTTP ${params.status}: ${params.path}`, params)
  }

  dbError(operation: string, error: unknown) {
    this.error(`DB Error in ${operation}`, {
      error: error instanceof Error ? error.message : String(error),
    })
  }
}

// Named logger instances
export const logger     = new Logger('clinic-cms')
export const authLogger = new Logger('auth')
export const dbLogger   = new Logger('database')
export const jobLogger  = new Logger('jobs')

// Helper for error logging in server actions
export function logError(error: unknown, context?: Record<string, unknown>) {
  if (error instanceof Error) {
    logger.error(error.message, {
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
      ...context,
    })
  } else {
    logger.error(String(error), context)
  }
}
