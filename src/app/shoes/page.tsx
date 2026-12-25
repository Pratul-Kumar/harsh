import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { getLiveProducts } from '@/lib/products/catalogue';
import { ShopCatalogClient } from '@/components/products/ShopCatalogClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Shoes Collection',
  description: 'Premium loafers, Oxfords, sneakers, and everyday shoes by LUMISOLE.',
};

export default async function ShoesPage() {
  const products = await getLiveProducts();
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F1E9]" />}>
      <ShopCatalogClient
        products={products}
        initialCategory="shoes"
        heading="Shoes"
        subtitle="Premium footwear for every occasion — from tailored loafers to minimalist leather sneakers."
      />
    </Suspense>
  );
}
