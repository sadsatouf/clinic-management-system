import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'

let _db: Database.Database | null = null

export function getDb(): Database.Database {
  if (_db) return _db

  const dbPath = process.env.DATABASE_PATH!

  if (!dbPath) {
    throw new Error('DATABASE_PATH environment variable not set')
  }

  // Ensure directory exists
  const dir = path.dirname(dbPath)
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }

  _db = new Database(dbPath)

  // Performance settings
  _db.pragma('journal_mode = WAL')
  _db.pragma('synchronous = NORMAL')
  _db.pragma('cache_size = 10000')
  _db.pragma('foreign_keys = ON')
  _db.pragma('temp_store = MEMORY')

  return _db
}

export function closeDb(): void {
  if (_db) {
    _db.close()
    _db = null
  }
}

// ── QUERY HELPERS (typed wrappers) ───────────────────────

export function dbAll<T = any>(sql: string, params: any[] = []): T[] {
  const stmt = getDb().prepare(sql)
  return stmt.all(...params) as T[]
}

export function dbGet<T = any>(sql: string, params: any[] = []): T | undefined {
  const stmt = getDb().prepare(sql)
  return stmt.get(...params) as T | undefined
}

export function dbRun(sql: string, params: any[] = []): Database.RunResult {
  const stmt = getDb().prepare(sql)
  return stmt.run(...params)
}

export function dbTransaction<T>(fn: () => T): T {
  return getDb().transaction(fn)()
}

// ── JSON helpers for array/object fields ─────────────────

export function toJson(value: any): string {
  if (!value) return '[]'
  if (typeof value === 'string') return value
  return JSON.stringify(value)
}

export function fromJson<T = any>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback
  try { return JSON.parse(value) as T }
  catch { return fallback }
}

// ── cuid generator (replaces Prisma's cuid()) ────────────

export function cuid(): string {
  const timestamp = Date.now().toString(36)
  const randomPart = Math.random().toString(36).substring(2, 10) +
                     Math.random().toString(36).substring(2, 10)
  return 'c' + timestamp + randomPart
}

// ── Date helpers ─────────────────────────────────────────

export function now(): string {
  return new Date().toISOString()
}

export function toDate(value: string | null | undefined): Date | null {
  if (!value) return null
  return new Date(value)
}