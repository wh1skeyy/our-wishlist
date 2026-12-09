import type { Metadata, Viewport } from 'next'
import { Comfortaa, Caveat } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import Script from 'next/script'
import './globals.css'

const comfortaa = Comfortaa({
  subsets: ['latin'],
  variable: '--font-comfortaa',
  weight: ['400', '600', '700'],
  display: 'swap',
})

const caveat = Caveat({
  subsets: ['latin'],
  variable: '--font-caveat',
  weight: ['400', '700'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Four of a Kind — Group Wishlist',
  description:
    'Shared gift wishlists and travel plans for your close group of friends.',
  applicationName: 'Four of a Kind',
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Lets the glass sheets run under the home indicator / notch.
  viewportFit: 'cover',
  themeColor: '#3d202c',
  colorScheme: 'dark',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`${comfortaa.variable} ${caveat.variable}`}
      suppressHydrationWarning
    >
      {/* INTRO START — stylesheet must paint with the page, so it is a real
          <link> hoisted into <head> rather than an injected rule. */}
      <link rel="stylesheet" href="/intro.css" precedence="intro" />
      {/* INTRO END */}
      <body className="font-sans antialiased">
        {/* INTRO START — the curtain and the title are in the first paint.
            No JS writes this markup, so nothing can flash before it.
            `intro.js` runs beforeInteractive and stamps classes (is-instant /
            is-resting / is-split) onto these two nodes before React hydrates,
            which is the whole point — it mirrors the server HTML deliberately.
            suppressHydrationWarning tells React not to flag that expected
            attribute difference. */}
        <div id="intro" aria-hidden="true" suppressHydrationWarning />
        <div id="intro-title" aria-hidden="true" suppressHydrationWarning>
          <span className="intro-word intro-word--left">4 OF</span>
          <span className="intro-word intro-word--right">A KIND</span>
        </div>
        <Script src="/intro.js" strategy="beforeInteractive" />
        {/* INTRO END */}
        {children}
        <Analytics />
      </body>
    </html>
  )
}
