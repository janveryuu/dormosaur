import { NextResponse } from 'next/server'
import { androidRelease } from '@/lib/android-release'

// Static and CDN-cached: every installed app asks this on launch, so it must never reach a function.
export const dynamic = 'force-static'
export const revalidate = 300

export function GET() {
  const { versionName, versionCode, minVersionCode, sha256, sizeBytes, releasedAt, notes } = androidRelease
  return NextResponse.json(
    {
      android: {
        versionName,
        versionCode,
        minVersionCode,
        sha256,
        sizeBytes,
        releasedAt,
        notes,
        // The stable page link, so an update always lands on the current build.
        downloadUrl: 'https://dormosaur.xyz/dormosaur.apk',
      },
    },
    { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=86400' } },
  )
}
