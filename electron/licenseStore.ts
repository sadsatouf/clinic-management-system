import { app } from 'electron'
import fs from 'fs'
import path from 'path'
import crypto from 'crypto'

const LICENSE_FILE = path.join(app.getPath('userData'), 'license.json')
const KEY_FILE = path.join(app.getPath('userData'), '.license_key')

export interface LicenseData {
  key: string
  clinicName: string
  phone: string
  type: 'monthly' | 'yearly'
  expiresAt: string
  hardwareId: string
  signature: string
  lastVerifiedAt: string
}

/**
 * Get or create a per-installation encryption key.
 * Stored in userData so it survives app updates.
 */
function getEncryptionKey(): Buffer {
  if (fs.existsSync(KEY_FILE)) {
    return Buffer.from(fs.readFileSync(KEY_FILE, 'utf-8').trim(), 'hex')
  }
  const key = crypto.randomBytes(32)
  fs.writeFileSync(KEY_FILE, key.toString('hex'), { mode: 0o600 })
  return key
}

export function saveLicense(data: LicenseData): void {
  const json = JSON.stringify(data)
  const key = getEncryptionKey()
  const iv = crypto.randomBytes(16)
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv)
  const encrypted = Buffer.concat([cipher.update(json, 'utf-8'), cipher.final()])
  fs.writeFileSync(LICENSE_FILE, JSON.stringify({
    iv: iv.toString('hex'),
    data: encrypted.toString('hex'),
  }))
}

export function loadLicense(): LicenseData | null {
  try {
    if (!fs.existsSync(LICENSE_FILE)) return null
    const raw = JSON.parse(fs.readFileSync(LICENSE_FILE, 'utf-8'))
    const key = getEncryptionKey()
    const iv = Buffer.from(raw.iv, 'hex')
    const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv)
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(raw.data, 'hex')),
      decipher.final(),
    ])
    return JSON.parse(decrypted.toString())
  } catch {
    return null
  }
}

export function clearLicense(): void {
  if (fs.existsSync(LICENSE_FILE)) fs.unlinkSync(LICENSE_FILE)
}
