import './globals.css';
import Script from 'next/script';

export const metadata = {
  metadataBase: new URL('https://zenith-live-one.vercel.app/'),
  title: 'Zenith — Connect, Play & Earn',
  description: 'Zenith Live Global Connect & Play. Connect, play games, and grow.',
  manifest: '/manifest.json',
  icons: { icon: '/logo.png', apple: '/logo.png' },
  openGraph: {
    title: 'Zenith — Connect, Play & Earn',
    description: 'Your world. Your people. Your game.',
    url: 'https://zenith-live-one.vercel.app/',
    siteName: 'Zenith',
    images: [{ url: 'https://zenith-live-one.vercel.app/og-image.png', width: 1200, height: 630, alt: 'Zenith Live' }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Zenith — Connect, Play & Earn',
    description: 'Your world. Your people. Your game.',
    images: ['https://zenith-live-one.vercel.app/og-image.png'],
  },
};

export const viewport = {
  themeColor: '#06060c',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/logo.png" />
        <link rel="apple-touch-icon" href="/logo.png" />
      </head>
      <body className="bg-[#06060c] text-white antialiased">
        <Script src="https://paystack.co" strategy="lazyOnload" />
        {children}
      </body>
    </html>
  );
}
