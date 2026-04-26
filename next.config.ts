import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Standalone mode: creates .next/standalone/server.js with all dependencies
  output: 'standalone',

  // Disable image optimization (uses sharp which breaks in Electron)
  images: {
    unoptimized: true,
  },

  // Exclude native modules from Next.js server components bundle
  serverExternalPackages: [
    'sharp',
    'better-sqlite3',
  ],

  // Proxy /api/* to Express API server (port 3785)
  // Works BOTH in dev and production (Next.js standalone also uses rewrites)
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://127.0.0.1:3785/api/:path*',
      },
    ]
  },

  // Client-side env vars
  env: {
    NEXT_PUBLIC_IS_ELECTRON: 'true',
    NEXT_PUBLIC_API_URL: 'http://127.0.0.1:3785',
  },

  // Skip lint/type checks during build (done separately)
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: true },

  // Webpack: exclude native modules from client bundles
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve = config.resolve || {}
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false, path: false, os: false, crypto: false,
        stream: false, net: false, tls: false, child_process: false,
      }
    }
    config.externals = config.externals || []
    if (Array.isArray(config.externals)) {
      config.externals.push({
        'sharp': 'commonjs sharp',
        'better-sqlite3': 'commonjs better-sqlite3',
      })
    }
    return config
  },
}

export default nextConfig
