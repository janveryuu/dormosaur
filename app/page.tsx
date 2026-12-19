import type { Metadata } from 'next'
import { Instrument_Serif } from 'next/font/google'
import { Landing } from '@/components/landing/landing'
import { APK_PATH, androidRelease } from '@/lib/android-release'

/**
 * Public landing page. Calls to action: the Android APK, or the web app at app.dormosaur.xyz (iPhone, computers).
 * The download link and version come from lib/android-release.json, written by the release script.
 */

const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-serif-display' })

const APK_URL = APK_PATH
const APK_VERSION = androidRelease.versionName

export const metadata: Metadata = {
  title: 'Dormosaur: Your class schedule, from one photo',
  description: 'Import your class schedule from a photo, screenshot, PDF, or pasted text. Set class alarms, track deadlines, and find recipes for your dorm.',
  openGraph: {
    title: 'Dormosaur: Your class schedule, from one photo',
    description: 'Turn a photo of your timetable into a weekly schedule. Free on Android and in any browser, including iPhone.',
    images: ['/dormo-jumping.png'],
  },
}

export default function Page() {
  return (
    <div className={serif.variable}>
      <Landing apkUrl={APK_URL} apkVersion={APK_VERSION} />
    </div>
  )
}
