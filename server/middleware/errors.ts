import { Request, Response, NextFunction } from 'express'

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
  console.error('[Server Error]', err.message, err.stack)

  // SQLite constraint errors (better-sqlite3 throws SqliteError)
  if (err.message?.includes('UNIQUE constraint failed')) {
    return res.status(409).json({
      success: false,
      error: 'A record with this value already exists / يوجد سجل بهذه القيمة مسبقاً',
    })
  }

  if (err.message?.includes('FOREIGN KEY constraint failed')) {
    return res.status(400).json({
      success: false,
      error: 'Referenced record not found / السجل المرتبط غير موجود',
    })
  }

  // Validation errors
  if (err.name === 'ZodError') {
    return res.status(400).json({
      success: false,
      error: 'Validation failed / فشل التحقق من البيانات',
    })
  }

  // Permission errors
  if (err.message?.includes('Permission') || err.message?.includes('صلاحية')) {
    return res.status(403).json({
      success: false,
      error: err.message,
    })
  }

  // Generic server error
  res.status(500).json({
    success: false,
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error / خطأ في الخادم',
  })
}
