// ═══════════════════════════════════════
// SQLite Serializers — Desktop Edition
// Always use these when reading from / writing to DB
// for fields that were String[] in PostgreSQL
// ═══════════════════════════════════════

export function serializeStringArray(arr: string[] | undefined | null): string {
  if (!arr) return '[]'
  return JSON.stringify(arr)
}

export function deserializeStringArray(json: string | undefined | null): string[] {
  if (!json) return []
  try { return JSON.parse(json) }
  catch { return [] }
}

// ── Patient ──────────────────────────

export function serializePatient(data: Record<string, unknown>) {
  const result = { ...data }
  if ('allergies' in data) {
    result.allergiesJson = serializeStringArray(data.allergies as string[])
    delete result.allergies
  }
  if ('chronicConditions' in data) {
    result.chronicConditionsJson = serializeStringArray(data.chronicConditions as string[])
    delete result.chronicConditions
  }
  return result
}

export function deserializePatient<T extends Record<string, unknown>>(row: T): T & { allergies: string[]; chronicConditions: string[] } {
  return {
    ...row,
    allergies: deserializeStringArray(row.allergiesJson as string),
    chronicConditions: deserializeStringArray(row.chronicConditionsJson as string),
  }
}

// ── Medical Record ───────────────────

export function serializeMedicalRecord(data: Record<string, unknown>) {
  const result = { ...data }
  if ('procedures' in data) {
    result.proceduresJson = serializeStringArray(data.procedures as string[])
    delete result.procedures
  }
  if ('referrals' in data) {
    result.referralsJson = serializeStringArray(data.referrals as string[])
    delete result.referrals
  }
  // JSON fields — double-serialize for safety
  if (data.vitals && typeof data.vitals === 'object') {
    result.vitals = JSON.stringify(data.vitals)
  }
  if (data.diagnoses && typeof data.diagnoses === 'object') {
    result.diagnoses = JSON.stringify(data.diagnoses)
  }
  if (data.reviewOfSystems && typeof data.reviewOfSystems === 'object') {
    result.reviewOfSystems = JSON.stringify(data.reviewOfSystems)
  }
  return result
}

export function deserializeMedicalRecord<T extends Record<string, unknown>>(row: T) {
  return {
    ...row,
    procedures: deserializeStringArray(row.proceduresJson as string),
    referrals: deserializeStringArray(row.referralsJson as string),
    vitals: safeJsonParse(row.vitals),
    diagnoses: safeJsonParse(row.diagnoses, []),
    reviewOfSystems: safeJsonParse(row.reviewOfSystems, {}),
  }
}

// ── Safe JSON Parse ──────────────────

export function safeJsonParse(value: unknown, fallback: unknown = null): unknown {
  if (!value) return fallback
  if (typeof value === 'object') return value // already parsed by Prisma
  if (typeof value === 'string') {
    try { return JSON.parse(value) }
    catch { return fallback }
  }
  return fallback
}
