import express, { Application } from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import path from 'path'
import fs from 'fs'
import { errorHandler } from './middleware/errors'

// ── Route imports ────────────────────────────────────────
import authRoutes from './routes/auth'
import setupRoutes from './routes/setup'
import systemRoutes from './routes/system'
import dashboardRoutes from './routes/dashboard'
import patientsRoutes from './routes/patients'
import appointmentsRoutes from './routes/appointments'
import medicalRecordsRoutes from './routes/medical-records'
import billingRoutes from './routes/billing'
import staffRoutes from './routes/staff'
import reportsRoutes from './routes/reports'
import settingsRoutes from './routes/settings'

/**
 * Creates and configures the Express application.
 * Can be called from Electron main process (in-process) or standalone (dev mode).
 */
export async function createExpressApp(): Promise<Application> {
  const app = express()

  // ── Middleware ────────────────────────────────────────
  app.use(cors({
    origin: function (origin, callback) {
      // Allow all localhost origins (Electron + dev servers)
      if (!origin) return callback(null, true)
      if (
        origin.startsWith('http://localhost:') ||
        origin.startsWith('http://127.0.0.1:')
      ) {
        return callback(null, true)
      }
      callback(null, true) // allow Electron
    },
    credentials: true,
  }))

  app.use(express.json({ limit: '10mb' }))
  app.use(express.urlencoded({ extended: true }))
  app.use(cookieParser())

  // ── Health / System routes (public) ────────────────
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() })
  })

  app.use('/api/system', systemRoutes)

  // ── Auth & Setup routes (public) ───────────────────
  app.use('/api/auth', authRoutes)
  app.use('/api/setup', setupRoutes)

  // ── Protected routes ──────────────────────────────
  app.use('/api/dashboard', dashboardRoutes)
  app.use('/api/patients', patientsRoutes)
  app.use('/api/appointments', appointmentsRoutes)
  app.use('/api/medical-records', medicalRecordsRoutes)
  app.use('/api/billing', billingRoutes)
  app.use('/api/staff', staffRoutes)
  app.use('/api/reports', reportsRoutes)
  app.use('/api/settings', settingsRoutes)

  // ── Serve Next.js static build in production ──────
  if (process.env.NODE_ENV === 'production') {
    const resourcesPath = (process as any).resourcesPath
    const possiblePaths = [
      resourcesPath ? path.join(resourcesPath, 'renderer') : null,
      path.join(__dirname, '../../.next/static'),
      path.join(__dirname, '../out'),
      path.join(__dirname, '../../out'),
    ].filter(Boolean) as string[]

    for (const staticPath of possiblePaths) {
      if (fs.existsSync(staticPath)) {
        app.use(express.static(staticPath))
        console.log(`[Server] Serving static files from: ${staticPath}`)
        break
      }
    }
  }

  // ── Error handler ─────────────────────────────────
  app.use(errorHandler)

  return app
}
