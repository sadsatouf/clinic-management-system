import { httpPost } from './httpClient'
import { getHardwareId } from './hardwareId'
import { saveLicense, loadLicense, LicenseData } from './licenseStore'
import crypto from 'crypto'

// Hardcoded — process.env is NOT available in packaged Electron apps
const SERVER_URL = 'https://license-server-fr3a.vercel.app'
const SIGNING_SECRET = '8bf50bc30fe34c91edc5af9ecd371826be810dab262594a5eb8491abe9296b11'

export type LicenseStatus =
  | 'valid'
  | 'expired'
  | 'grace'           // expired but within 7-day grace
  | 'revoked'
  | 'not_activated'
  | 'hardware_mismatch'

export interface LicenseCheckResult {
  status: LicenseStatus
  daysUntilExpiry?: number
  clinicName?: string
  expiresAt?: string
  type?: string
}

function verifySignature(
  key: string, hardwareId: string, expiresAt: string, signature: string,
): boolean {
  try {
    const payload = `${key}|${hardwareId}|${expiresAt}`
    const expected = crypto
      .createHmac('sha256', SIGNING_SECRET)
      .update(payload)
      .digest('hex')
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))
  } catch {
    return false
  }
}

export async function activateLicense(
  inputKey: string,
): Promise<{ success: boolean; error?: string; data?: LicenseData }> {
  const hardwareId = getHardwareId()

  console.log('[License] Activating:', inputKey, '| HW:', hardwareId, '| Server:', SERVER_URL)

  try {
    const { status, data: json } = await httpPost(
      `${SERVER_URL}/api/license/activate`,
      { key: inputKey, hardwareId },
    )

    console.log('[License] Server response:', status, json)

    if (status !== 200) {
      return { success: false, error: json?.error || `Server error (${status})` }
    }

    const licenseData: LicenseData = {
      key: json.key,
      clinicName: json.clinicName,
      phone: json.phone,
      type: json.type,
      expiresAt: json.expiresAt,
      signature: json.signature,
      hardwareId,
      lastVerifiedAt: new Date().toISOString(),
    }

    saveLicense(licenseData)
    console.log('[License] ✅ License saved successfully')
    return { success: true, data: licenseData }
  } catch (err: any) {
    console.error('[License] ❌ Activation failed:', err.message)
    return {
      success: false,
      error: `Cannot reach server (${SERVER_URL}): ${err.message}`,
    }
  }
}

export async function checkLicense(): Promise<LicenseCheckResult> {
  const local = loadLicense()
  if (!local) return { status: 'not_activated' }

  const hardwareId = getHardwareId()
  if (local.hardwareId !== hardwareId) return { status: 'hardware_mismatch' }

  // Verify local signature integrity
  if (!verifySignature(local.key, local.hardwareId, local.expiresAt, local.signature)) {
    return { status: 'revoked' }
  }

  const now = new Date()
  const expiresAt = new Date(local.expiresAt)
  const daysUntilExpiry = Math.ceil(
    (expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
  )

  // ── Try online verification (5s timeout) ──────────────
  try {
    const { status, data: json } = await httpPost(
      `${SERVER_URL}/api/license/verify`,
      { key: local.key, hardwareId },
      5000,
    )

    if (status === 200 && json.valid) {
      // Update local data with fresh server data
      const updated: LicenseData = {
        ...local,
        expiresAt: json.expiresAt,
        signature: json.signature,
        lastVerifiedAt: new Date().toISOString(),
      }
      saveLicense(updated)

      const freshExpiry = new Date(json.expiresAt)
      const freshDays = Math.ceil(
        (freshExpiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
      )

      if (freshDays <= -7) {
        return { status: 'expired', clinicName: json.clinicName, expiresAt: json.expiresAt }
      }
      if (freshDays <= 0) {
        return {
          status: 'grace', daysUntilExpiry: freshDays,
          clinicName: json.clinicName, expiresAt: json.expiresAt, type: json.type,
        }
      }
      return {
        status: 'valid', daysUntilExpiry: freshDays,
        clinicName: json.clinicName, expiresAt: json.expiresAt, type: json.type,
      }
    }

    if (json?.reason === 'revoked') return { status: 'revoked' }
    if (json?.reason === 'hardware_mismatch') return { status: 'hardware_mismatch' }
  } catch {
    console.log('[License] Offline — using local data')
  }

  // ── Offline fallback — use local data ──────────────────
  if (daysUntilExpiry <= -7) {
    return { status: 'expired', clinicName: local.clinicName, expiresAt: local.expiresAt }
  }
  if (daysUntilExpiry <= 0) {
    return {
      status: 'grace', daysUntilExpiry,
      clinicName: local.clinicName, expiresAt: local.expiresAt,
    }
  }

  return {
    status: 'valid', daysUntilExpiry,
    clinicName: local.clinicName, expiresAt: local.expiresAt, type: local.type,
  }
}
