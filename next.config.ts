import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/** @type {import('next').NextConfig} */
// The scanners read PDFs with pdfjs (text layer, no rendering) and straighten
// photos with sharp. pdfjs loads its worker and fonts at runtime, which Next's
// dependency tracing cannot see, so those files are included explicitly.
const scannerFiles = [
  './node_modules/pdfjs-dist/legacy/build/pdf*.mjs',
  './node_modules/pdfjs-dist/package.json',
  './node_modules/pdfjs-dist/standard_fonts/**',
]

// Gift card pictures are drawn on the server from these sheets and fonts.
const giftImageFiles = ['./public/gifts/scenes/*.webp', './assets/gift-fonts/*.ttf']

const isDev = process.env.NODE_ENV === 'development'

// Browser build of the student app (mobile/, Expo web). Local Expo dev server in development.
const webAppOrigins = ['https://app.dormosaur.xyz', ...(isDev ? ['http://localhost:8081'] : [])]

// The APK is hosted as a GitHub Release asset; /dormosaur.apk stays the one link the site and app share.
const androidRelease = JSON.parse(readFileSync(join(process.cwd(), 'lib/android-release.json'), 'utf8')) as { url: string }

const cspHeader = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://va.vercel-scripts.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://vitals.vercel-insights.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ')

const nextConfig = {
  serverExternalPackages: ['pdfjs-dist', 'sharp'],
  outputFileTracingIncludes: {
    '/api/schedule/parse': scannerFiles,
    '/api/deadlines/parse': scannerFiles,
    '/api/admin/gifts/*/image': giftImageFiles,
    '/gift/*/card': giftImageFiles,
  },
  images: {
    unoptimized: false,
  },
  async redirects() {
    return [
      { source: '/dormosaur.apk', destination: androidRelease.url, permanent: false },
      { source: '/download', destination: androidRelease.url, permanent: false },
    ]
  },
  async headers() {
    return [
      // The browser app at app.dormosaur.xyz calls these routes. They authenticate with a
      // Bearer token, never cookies, so no Allow-Credentials and no wildcard origin.
      ...webAppOrigins.map(origin => ({
        source: '/api/:path*',
        has: [{ type: 'header' as const, key: 'origin', value: origin.replace(/[.]/g, '\\.') }],
        headers: [
          { key: 'Access-Control-Allow-Origin', value: origin },
          { key: 'Access-Control-Allow-Methods', value: 'GET, POST, DELETE, OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'Authorization, Content-Type' },
          { key: 'Access-Control-Max-Age', value: '86400' },
          { key: 'Vary', value: 'Origin' },
        ],
      })),
      {
        source: '/(.*)',
        headers: [
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Content-Security-Policy', value: cspHeader },
        ],
      },
    ]
  },
}

export default nextConfig
