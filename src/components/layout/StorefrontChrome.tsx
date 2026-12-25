'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { OpeningIntro } from '@/components/animations/OpeningIntro';
import { Navbar } from '@/components/navigation/Navbar';
import { Footer } from '@/components/layout/Footer';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { ToastViewport } from '@/components/layout/ToastViewport';

export const StorefrontChrome: React.FC<{
  children: React.ReactNode;
  announcementText?: string;
}> = ({ children, announcementText }) => {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith('/admin');

  if (isAdminRoute) {
    return (
      <>
        <ToastViewport />
        {children}
      </>
    );
  }

  return (
    <>
      <OpeningIntro />
      <Navbar announcementText={announcementText} />
      <CartDrawer />
      <ToastViewport />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
};
