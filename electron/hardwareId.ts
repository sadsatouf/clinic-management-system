import { execSync } from 'child_process'
import crypto from 'crypto'
import os from 'os'

/**
 * Generate a unique hardware fingerprint for license binding.
 * Windows: CPU ProcessorId + MAC address
 * Other:   hostname + CPU model
 * Returns a SHA-256 hash of the raw hardware data.
 */
export function getHardwareId(): string {
  try {
    let raw = ''
    if (process.platform === 'win32') {
      const cpu = execSync('wmic cpu get ProcessorId')
        .toString().trim().split('\n')[1]?.trim() || ''
      const mac = execSync('getmac /fo csv /nh')
        .toString().split(',')[0]?.replace(/"/g, '').trim() || ''
      raw = `${cpu}-${mac}`
    } else {
      raw = os.hostname() + os.cpus()[0]?.model
    }
    return crypto.createHash('sha256').update(raw).digest('hex')
  } catch {
    return crypto.createHash('sha256').update(os.hostname()).digest('hex')
  }
}
