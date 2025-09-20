import './globals.css'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Phishing Detection Dashboard',
  description: 'Real-time phishing detection and analysis dashboard',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}