import { createExpressApp } from './app'

/**
 * Dev-mode entry point.
 * In production (Electron), Express runs in-process via electron/main.ts.
 */
async function startDevServer() {
  // Set dev environment defaults
  if (!process.env.DATABASE_PATH) {
    const path = require('path')
    process.env.DATABASE_PATH = path.join(__dirname, '..', 'dev.db')
  }
  if (!process.env.JWT_SECRET) {
    process.env.JWT_SECRET = 'dev-secret-change-me'
  }
  process.env.NODE_ENV = 'development'

  // Initialize DB for dev
  const { initDatabase } = require('../electron/db-init')
  initDatabase(process.env.DATABASE_PATH)

  const port = Number(process.env.PORT) || 3785
  const app = await createExpressApp()

  app.listen(port, '0.0.0.0', () => {
    console.log(`[Dev Server] Running at http://localhost:${port}`)
  })
}

startDevServer().catch(err => {
  console.error('Failed to start dev server:', err)
  process.exit(1)
})