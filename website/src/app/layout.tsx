import type { Metadata, Viewport } from 'next'
import Script from 'next/script'
import { Inter, JetBrains_Mono, Space_Grotesk } from 'next/font/google'
import { MotionProvider } from '@/components/MotionProvider'
import { SITE_CONFIG } from '@/data/site'
import './globals.css'

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap'
})

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap'
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap'
})

export const viewport: Viewport = {
  themeColor: '#0a0a09',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover'
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
  title: `${SITE_CONFIG.name} | Local-First Clipboard Manager for Windows`,
  description: SITE_CONFIG.description,
  keywords: [
    'Windows clipboard manager',
    'Pebble',
    'local-first clipboard',
    'clipboard history Windows 11',
    'developer clipboard manager',
    'offline clipboard manager'
  ],
  authors: [{ name: SITE_CONFIG.name }],
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' }
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }]
  },
  manifest: '/site.webmanifest',
  alternates: {
    canonical: '/'
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: '/',
    siteName: SITE_CONFIG.name,
    title: `${SITE_CONFIG.name} | Everything you copy, sorted and ready.`,
    description: SITE_CONFIG.description,
    images: [
      {
        url: '/og-image-1200x630.png',
        width: 1200,
        height: 630,
        type: 'image/png',
        alt: `${SITE_CONFIG.name} | Everything you copy, sorted.`
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_CONFIG.name} | Everything you copy, sorted and ready.`,
    description: SITE_CONFIG.description,
    images: [
      {
        url: '/twitter-card-1200x600.png',
        width: 1200,
        height: 600,
        alt: `${SITE_CONFIG.name} | Everything you copy, sorted.`
      }
    ]
  },
  robots: {
    index: true,
    follow: true
  }
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="font-sans bg-bg text-text selection:bg-primary-500/30 selection:text-text">
        <Script
          src="https://www.googletagmanager.com/gtm.js?id=GTM-KGXCB88P"
          strategy="afterInteractive"
        />
        <Script id="google-tag-manager" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
          `}
        </Script>
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  )
}
