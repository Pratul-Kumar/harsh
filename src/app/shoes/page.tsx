import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { SAMPLE_PRODUCTS } from '@/data/products';
import { ShopCatalogClient } from '@/components/products/ShopCatalogClient';

export const metadata: Metadata = {
  title: 'Shoes Collection',
  description: 'Premium loafers, Oxfords, sneakers, and everyday shoes by LUMISOLE.',
};

export default function ShoesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F1E9]" />}>
      <ShopCatalogClient
        products={SAMPLE_PRODUCTS}
        initialCategory="shoes"
        heading="Shoes"
        subtitle="Premium footwear for every occasion — from tailored loafers to minimalist leather sneakers."
      />
    </Suspense>
  );
}
