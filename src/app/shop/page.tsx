import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { getLiveProducts } from '@/lib/products/catalogue';
import { ShopCatalogClient } from '@/components/products/ShopCatalogClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Shop All Footwear',
  description:
    'Browse the complete LUMISOLE collection of handcrafted shoes and slippers.',
};

export default async function ShopPage() {
  const products = await getLiveProducts();
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F1E9]" />}>
      <ShopCatalogClient
        products={products}
        initialCategory="all"
        heading="All Footwear"
        subtitle="Explore our complete digital flagship showcase of shoes and slippers."
      />
    </Suspense>
  );
}
