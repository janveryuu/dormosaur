import type { Metadata } from 'next'
import { Instrument_Serif } from 'next/font/google'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { SiteNav } from '@/components/landing/site-nav'
import { SiteFooter } from '@/components/site-footer'
import { APK_PATH } from '@/lib/android-release'

const serif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-serif-display',
})

const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@dormosaur.app'
const UPDATED = 'December 18, 2026'

export const metadata: Metadata = {
  title: 'Privacy Policy: Dormosaur',
  description: 'What Dormosaur collects, why, who processes it, and how to see, correct, or delete your data.',
  alternates: { canonical: '/privacy' },
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <hr className="my-11 border-black/[0.08]" />
      <section id={title.toLowerCase().replaceAll(" ", "-")} className="space-y-5">
        <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#0A1710]">{title}</h2>
        {children}
      </section>
    </>
  )
}

const p = 'text-[16px] leading-[1.75] text-[#2F4036]'
const list = 'list-disc space-y-2.5 pl-5 text-[16px] leading-[1.7] text-[#2F4036] marker:text-[#0E7A4A]'

export default function PrivacyPage() {
  return (
    <div
      className={`${serif.variable} min-h-dvh bg-white text-[#0A1710] selection:bg-[#34C77B]/30`}
      style={{ fontFamily: 'var(--font-geist), -apple-system, system-ui, sans-serif' }}
    >
      <SiteNav apkUrl={APK_PATH} alwaysPill />

      <main className="public-guide mx-auto max-w-[760px] px-5 pb-24 pt-32 sm:px-8 sm:pt-36">
        <header>
          <h1
            className="text-[46px] leading-[1.02] tracking-[-0.02em] text-[#0A1710] sm:text-[60px]"
            style={{ fontFamily: 'var(--font-serif-display), Georgia, serif' }}
          >
            Privacy Policy
          </h1>
          <p className="mt-5 max-w-[58ch] text-pretty text-[18px] leading-[1.68] text-[#4E5F55] sm:text-[19px]">
            What Dormosaur collects, why it needs it, and how you stay in control. No ads, and we never sell your data.
          </p>
          <p className="mt-4 text-[14px] text-[#5A6B61]">Last updated {UPDATED}</p>
        <nav className="mt-5 flex flex-wrap gap-4 underline underline-offset-4"><a href="#what-we-collect">Data collected</a><a href="#scans-and-ask-dormo">AI scans</a><a href="#on-your-phone">On your phone</a></nav></header>

        <Section title="Who we are">
          <p className={p}>
            Dormosaur is a planner app for college students. This policy covers the Android app and
            dormosaur.xyz. Questions or requests go to{' '}
            <a className="font-semibold text-[#0E7A4A] underline-offset-4 hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>
              {SUPPORT_EMAIL}
            </a>
            .
          </p>
        </Section>

        <Section title="What we collect">
          <ul className={list}>
            <li>
              <strong>Your account:</strong> your email address and password. Passwords are handled by our sign-in provider
              and stored only as a secure hash. We never see them.
            </li>
            <li>
              <strong>Your profile:</strong> name, school, dorm, year level, profile photo if you add one, country, time
              zone, kitchen appliances, and dietary preference.
            </li>
            <li>
              <strong>Your planner:</strong> classes, alarms, tasks and deadlines, meal plan, and grocery list.
            </li>
            <li>
              <strong>Circles:</strong> the nickname you choose and the free-time slots you share. Only classmates you
              connect with by code can see them. They see your shared breaks, not your full schedule.
            </li>
            <li>
              <strong>Pro payments:</strong> the plan, the e-wallet you paid with, the reference numbers, and the receipt
              image you upload. We use them only to verify your payment.
            </li>
            <li>
              <strong>Notifications:</strong> a push token for your phone, so reminders reach you.
            </li>
            <li>
              <strong>Support messages:</strong> what you write to us, and the email address to reply to.
            </li>
          </ul>
        </Section>

        <Section title="Scans and Ask Dormo">
          <p className={p}>
            When you scan a schedule or syllabus, the photo, PDF, or text you chose is sent securely to an AI service to
            read the classes or due dates. When you ask Dormo a question, your message and the planner details it needs
            are sent the same way. Dormosaur does not store the scanned file or the chat. Only the classes and tasks you
            choose to save are kept.
          </p>
        </Section>

        <Section title="Services that process your data">
          <p className={p}>We use these providers to run Dormosaur. Each one receives only what its job needs.</p>
          <ul className={list}>
            <li><strong>Supabase:</strong> database, sign-in, and storage for profile photos and payment receipts.</li>
            <li><strong>Google Gemini and Groq:</strong> reading scans and answering Ask Dormo questions.</li>
            <li><strong>Expo and Firebase Cloud Messaging:</strong> delivering push notifications.</li>
            <li><strong>Resend:</strong> sending account and support emails.</li>
            <li>
              <strong>Vercel:</strong> hosting dormosaur.xyz and our servers, plus Vercel Web Analytics, which counts website
              visits without cookies.
            </li>
          </ul>
        </Section>

        <Section title="On your phone">
          <p className={p}>
            Class alarms are scheduled on your phone, so they ring offline. The app keeps a copy of your planner on your
            phone so it opens instantly. Removing the app deletes that copy. Your account data stays until you delete
            your account.
          </p>
          <p className={p}>
            Android asks before Dormosaur uses notifications, the camera, or your photos, and only when you use the
            feature that needs it. See <Link className="font-semibold text-[#0E7A4A] underline-offset-4 hover:underline" href="/docs/permissions">Permissions</Link>.
          </p>
        </Section>

        <Section title="What we never do">
          <ul className={list}>
            <li>We never sell your data or share it with advertisers. Dormosaur has no ads.</li>
            <li>We never use your schedule or files to build advertising profiles.</li>
          </ul>
        </Section>

        <Section title="Security">
          <p className={p}>
            Data travels over encrypted HTTPS connections. Database rules make your planner readable only by your
            account. Payment receipts and profile photos sit in private storage and open only through short-lived links.
          </p>
        </Section>

        <Section title="Keeping and deleting your data">
          <p className={p}>
            We keep your data while your account is active, so it syncs to a new phone. To delete your account, email{' '}
            <a className="font-semibold text-[#0E7A4A] underline-offset-4 hover:underline" href={`mailto:${SUPPORT_EMAIL}?subject=Delete%20my%20Dormosaur%20account`}>
              {SUPPORT_EMAIL}
            </a>{' '}
            from the address you signed up with. We delete the account and everything linked to it, including your
            profile, planner, Circles links, and payment records.
          </p>
        </Section>

        <Section title="Your rights">
          <p className={p}>
            Under the Philippine Data Privacy Act of 2012, you can ask to see the data we hold about you, correct it, get
            a copy, or have it deleted. You can also object to how we use it. Email us with your request. If you are not
            satisfied with our answer, you can contact the National Privacy Commission.
          </p>
        </Section>

        <Section title="Changes to this policy">
          <p className={p}>
            If we change this policy, we update the date at the top of this page.
          </p>
        </Section>
      </main>

      <SiteFooter />
    </div>
  )
}
