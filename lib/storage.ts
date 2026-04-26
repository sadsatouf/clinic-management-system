// ═══════════════════════════════════════
// File Storage — S3-Compatible (Optional)
// Install @aws-sdk/client-s3 to enable
// ═══════════════════════════════════════

import { ValidationError } from '@/lib/errors'
import { logger } from '@/lib/logger'

export type FileCategory =
  | 'avatars'
  | 'documents'
  | 'invoices'
  | 'prescriptions'
  | 'clinic-logos'
  | 'reports'

interface UploadResult {
  key: string
  url: string
  size: number
  mimeType: string
}

function isStorageConfigured(): boolean {
  return !!(process.env.S3_ENDPOINT && process.env.S3_ACCESS_KEY && process.env.S3_BUCKET)
}

export async function uploadFile(params: {
  file:      Buffer | Uint8Array
  filename:  string
  mimeType:  string
  category:  FileCategory
  clinicId:  string
  entityId?: string
}): Promise<UploadResult> {
  const { file, filename, mimeType, category, clinicId, entityId } = params

  if (!isStorageConfigured()) {
    throw new ValidationError('File storage is not configured. Set S3_ENDPOINT, S3_ACCESS_KEY, S3_BUCKET in .env')
  }

  // Validate file type
  const allowedTypes = getAllowedTypes(category)
  if (!allowedTypes.includes(mimeType)) {
    throw new ValidationError(`File type ${mimeType} not allowed for ${category}`)
  }

  // Validate file size
  const maxSize = getMaxSize(category)
  if (file.byteLength > maxSize) {
    throw new ValidationError(`File too large. Max: ${maxSize / 1024 / 1024}MB`)
  }

  const processedFile = Buffer.from(file)

  // Key structure: category/clinicId/entityId/timestamp-filename
  const timestamp = Date.now()
  const safeFilename = filename.replace(/[^a-zA-Z0-9.-]/g, '_')
  const key = [category, clinicId, entityId, `${timestamp}-${safeFilename}`]
    .filter(Boolean)
    .join('/')

  try {
    // Dynamic import — only loads when called
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3')
    const s3 = new S3Client({
      region:   process.env.S3_REGION || 'auto',
      endpoint: process.env.S3_ENDPOINT,
      credentials: {
        accessKeyId:     process.env.S3_ACCESS_KEY!,
        secretAccessKey: process.env.S3_SECRET_KEY!,
      },
    })

    await s3.send(new PutObjectCommand({
      Bucket:      process.env.S3_BUCKET,
      Key:         key,
      Body:        processedFile,
      ContentType: mimeType,
      Metadata:    { clinicId, category, originalName: filename },
    }))
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'MODULE_NOT_FOUND') {
      throw new ValidationError('Install @aws-sdk/client-s3 to enable file storage: npm install @aws-sdk/client-s3')
    }
    logger.error('File upload failed', { key, error: err instanceof Error ? err.message : String(err) })
    throw err
  }

  return {
    key,
    url:  `${process.env.S3_PUBLIC_URL || ''}/${key}`,
    size: processedFile.byteLength,
    mimeType,
  }
}

export async function deleteFile(key: string): Promise<void> {
  if (!isStorageConfigured()) return
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { S3Client, DeleteObjectCommand } = require('@aws-sdk/client-s3')
    const s3 = new S3Client({
      region: process.env.S3_REGION || 'auto',
      endpoint: process.env.S3_ENDPOINT,
      credentials: { accessKeyId: process.env.S3_ACCESS_KEY!, secretAccessKey: process.env.S3_SECRET_KEY! },
    })
    await s3.send(new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }))
  } catch (err) {
    logger.error('File delete failed', { key, error: err instanceof Error ? err.message : String(err) })
  }
}

export async function getPresignedUrl(key: string, expiresIn = 3600): Promise<string> {
  if (!isStorageConfigured()) throw new ValidationError('File storage not configured')
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3')
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { getSignedUrl } = require('@aws-sdk/s3-request-presigner')
    const s3 = new S3Client({
      region: process.env.S3_REGION || 'auto',
      endpoint: process.env.S3_ENDPOINT,
      credentials: { accessKeyId: process.env.S3_ACCESS_KEY!, secretAccessKey: process.env.S3_SECRET_KEY! },
    })
    return await getSignedUrl(s3, new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }), { expiresIn })
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'MODULE_NOT_FOUND') {
      throw new ValidationError('Install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner')
    }
    throw err
  }
}

function getAllowedTypes(category: FileCategory): string[] {
  const map: Record<FileCategory, string[]> = {
    'avatars':       ['image/jpeg', 'image/png', 'image/webp'],
    'documents':     ['image/jpeg', 'image/png', 'application/pdf'],
    'invoices':      ['application/pdf'],
    'prescriptions': ['application/pdf'],
    'clinic-logos':  ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'],
    'reports':       ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  }
  return map[category]
}

function getMaxSize(category: FileCategory): number {
  const map: Record<FileCategory, number> = {
    'avatars':       2 * 1024 * 1024,
    'documents':     10 * 1024 * 1024,
    'invoices':      5 * 1024 * 1024,
    'prescriptions': 5 * 1024 * 1024,
    'clinic-logos':  2 * 1024 * 1024,
    'reports':       50 * 1024 * 1024,
  }
  return map[category]
}
