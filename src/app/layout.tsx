import type { Metadata } from 'next';
import './globals.css';
import { StoreProvider } from '@/context/StoreContext';
import { OpeningIntro } from '@/components/animations/OpeningIntro';
import { Navbar } from '@/components/navigation/Navbar';
import { Footer } from '@/components/layout/Footer';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { ToastViewport } from '@/components/layout/ToastViewport';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://lumisole-footwear.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'LUMISOLE — Elegance in Every Step',
    template: '%s | LUMISOLE',
  },
  description:
    'LUMISOLE is an international premium footwear house offering timeless shoes and slippers thoughtfully designed for everyday comfort and contemporary elegance.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: siteUrl,
    siteName: 'LUMISOLE',
    title: 'LUMISOLE — Elegance in Every Step',
    description:
      'Discover timeless shoes and slippers crafted for comfort, confidence, and quiet luxury.',
    images: [
      {
        url: '/images/campaigns/hero-footwear.jpg',
        width: 1200,
        height: 630,
        alt: 'LUMISOLE International Premium Footwear',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LUMISOLE — Elegance in Every Step',
    description: 'International premium footwear house — shoes & slippers.',
    images: ['/images/campaigns/hero-footwear.jpg'],
  },
  icons: {
    icon: '/brand/lumisole-logo.jpg',
    apple: '/brand/lumisole-logo.jpg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Manrope:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[#F5F1E9] text-[#44372D] antialiased overflow-x-hidden">
        <StoreProvider>
          <OpeningIntro />
          <Navbar />
          <CartDrawer />
          <ToastViewport />
          <main className="flex-1">{children}</main>
          <Footer />
        </StoreProvider>
      </body>
    </html>
  );
}
