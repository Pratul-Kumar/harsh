import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { SAMPLE_PRODUCTS } from '@/data/products';
import { ShopCatalogClient } from '@/components/products/ShopCatalogClient';

export const metadata: Metadata = {
  title: 'Shop All Footwear',
  description:
    'Browse the complete LUMISOLE collection of handcrafted shoes and slippers.',
};

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F1E9]" />}>
      <ShopCatalogClient
        products={SAMPLE_PRODUCTS}
        initialCategory="all"
        heading="All Footwear"
        subtitle="Explore our complete digital flagship showcase of shoes and slippers."
      />
    </Suspense>
  );
}
