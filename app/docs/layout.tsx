import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { DocsShell } from '@/components/docs/docs-shell'
import { SiteFooter } from '@/components/site-footer'
import './docs.css'

export const metadata: Metadata = {
  title: { template: 'Dormosaur Help: %s', default: 'Dormosaur Help' },
}

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div>
      <DocsShell>{children}</DocsShell>
      <SiteFooter />
    </div>
  )
}
