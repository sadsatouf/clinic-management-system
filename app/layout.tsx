import type { Metadata } from 'next'
import { Toaster } from 'sonner'
import { AuthProvider } from '@/lib/auth-context'
import LicenseBanner from '@/components/shared/LicenseBanner'
import UpdateBanner from '@/components/shared/UpdateBanner'
import './globals.css'

export const metadata: Metadata = {
  title: {
    template: '%s | Clinic Management System',
    default: 'Clinic Management System',
  },
  description: 'Clinic Management System — Desktop Edition',
  keywords: ['clinic', 'management', 'healthcare', 'medical', 'appointments', 'EMR'],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body className="min-h-screen bg-[var(--bg)] antialiased">
        <AuthProvider>
          <LicenseBanner />
          {children}
          <UpdateBanner />
        </AuthProvider>
        <Toaster
          position="top-center"
          richColors
          closeButton
          duration={4000}
          toastOptions={{
            style: {
              fontFamily: "'IBM Plex Sans Arabic', 'Plus Jakarta Sans', sans-serif",
            },
          }}
        />
      </body>
    </html>
  )
}
