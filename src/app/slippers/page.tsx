import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { getLiveProducts } from '@/lib/products/catalogue';
import { ShopCatalogClient } from '@/components/products/ShopCatalogClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Slippers Collection',
  description: 'Everyday comfort with effortless elegance — slides and comfort slippers by LUMISOLE.',
};

export default async function SlippersPage() {
  const products = await getLiveProducts();
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F1E9]" />}>
      <ShopCatalogClient
        products={products}
        initialCategory="slippers"
        heading="Slippers"
        subtitle="Everyday comfort with effortless elegance — sculpted slides and serene lounge silhouettes."
      />
    </Suspense>
  );
}
