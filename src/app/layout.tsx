import type { Metadata } from 'next';
import './globals.css';
import { StoreProvider } from '@/context/StoreContext';
import { OpeningIntro } from '@/components/animations/OpeningIntro';
import { Navbar } from '@/components/navigation/Navbar';
import { Footer } from '@/components/layout/Footer';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { ToastViewport } from '@/components/layout/ToastViewport';

export const metadata: Metadata = {
  title: {
    default: 'LUMISOLE — Elegance in Every Step',
    template: '%s | LUMISOLE',
  },
  description:
    'LUMISOLE is an international premium footwear house offering timeless shoes and slippers crafted for everyday comfort and contemporary elegance.',
  icons: {
    icon: '/brand/lumisole-logo.jpg',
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
      <body className="min-h-screen flex flex-col bg-[#F5F1E9] text-[#44372D] antialiased">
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
