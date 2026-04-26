import fs from 'fs'
import path from 'path'

export class Logger {
  private logDir: string
  private prefix: string

  constructor(logDir: string, prefix: string) {
    this.logDir = logDir
    this.prefix = prefix

    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true })
    }
  }

  private getLogFile(): string {
    const date = new Date().toISOString().split('T')[0]
    return path.join(this.logDir, `${this.prefix}-${date}.log`)
  }

  private write(level: string, message: string, meta?: Record<string, unknown>): void {
    const timestamp = new Date().toISOString()
    const metaStr = meta ? ` ${JSON.stringify(meta)}` : ''
    const line = `[${timestamp}] [${level}] ${message}${metaStr}\n`

    try {
      fs.appendFileSync(this.getLogFile(), line)
    } catch {
      // Silently fail if we can't write to log
    }

    // Also log to console in dev
    if (process.env.NODE_ENV === 'development') {
      console.log(line.trim())
    }
  }

  info(message: string, meta?: Record<string, unknown>): void {
    this.write('INFO', message, meta)
  }

  warn(message: string, meta?: Record<string, unknown>): void {
    this.write('WARN', message, meta)
  }

  error(message: string, meta?: Record<string, unknown>): void {
    this.write('ERROR', message, meta)
  }
}

export function setupGlobalErrorHandlers(logger: Logger): void {
  process.on('uncaughtException', (err) => {
    logger.error('Uncaught exception', { err: String(err), stack: err.stack })
  })

  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled rejection', { reason: String(reason) })
  })
}
