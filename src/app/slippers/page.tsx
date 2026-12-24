import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { SAMPLE_PRODUCTS } from '@/data/products';
import { ShopCatalogClient } from '@/components/products/ShopCatalogClient';

export const metadata: Metadata = {
  title: 'Slippers Collection',
  description: 'Everyday comfort with effortless elegance — slides and comfort slippers by LUMISOLE.',
};

export default function SlippersPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F1E9]" />}>
      <ShopCatalogClient
        products={SAMPLE_PRODUCTS}
        initialCategory="slippers"
        heading="Slippers"
        subtitle="Everyday comfort with effortless elegance — sculpted slides and serene lounge silhouettes."
      />
    </Suspense>
  );
}
