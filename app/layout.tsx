import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { JetBrains_Mono, Montserrat, Plus_Jakarta_Sans } from 'next/font/google'
import './globals.css'

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta' })
const montserrat = Montserrat({ subsets: ['latin'], variable: '--font-montserrat' })
const jetbrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains' })

export const metadata: Metadata = {
  title: 'AGMR CAMPUS CARE — Campus Operations, Live',
  description:
    'Live campus maintenance and complaint tracker for A. G. M. Rural College of Engineering & Technology. Report issues, scan room QR codes, upvote problems, and follow every fix in real time.',
  openGraph: {
    title: 'AGMR CAMPUS CARE — Campus Maintenance Portal',
    description: 'Report and track campus maintenance issues in real time.',
    type: 'website',
  },
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: '/icon.svg',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#F4F7FA',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${montserrat.variable} ${jetbrains.variable} bg-background`}>
      <body className="font-sans antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
