import { Suspense } from 'react'
import type { Viewport } from 'next'
import './globals.css'
import { Itim, Mali } from 'next/font/google';
import { auth } from '@/auth'
import { AppShell } from '@/components/layout/AppShell'
import { CloudSync } from '@/components/common/CloudSync'
import { THEME_COLOR, THEME_INIT_SCRIPT } from '@/components/layout/theme'

const itim = Itim({
  weight: ['400'],
  subsets: ['latin', 'thai'],
  display: 'swap',
  variable: '--font-playful',
});

// Only the weights the UI uses (normal, medium, semibold, bold); 200 and 300
// were loaded but never used.
const mali = Mali({
  weight: ['400', '500', '600', '700'],
  subsets: ['latin', 'thai'],
  display: 'swap',
  variable: '--font-friendly',
});

export const metadata = {
  title: 'Lotto Smartsheet',
  description: 'จัดการรายการซื้อ สรุปยอด และตรวจรางวัลหวย',
}

// Pinch-zoom stays enabled (it was disabled before Milestone 3).
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: THEME_COLOR.dark,
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()
  const user = session?.user
    ? { name: session.user.name, email: session.user.email, image: session.user.image }
    : null

  return (
    <html lang="th" data-theme="dark" suppressHydrationWarning className={`${itim.variable} ${mali.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-dvh antialiased">
        <Suspense fallback={null}>
          <AppShell user={user}>{children}</AppShell>
          <CloudSync />
        </Suspense>
      </body>
    </html>
  )
}
