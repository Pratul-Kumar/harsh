import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { getLiveProducts } from '@/lib/products/catalogue';
import { ShopCatalogClient } from '@/components/products/ShopCatalogClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: "Women's Footwear",
  description:
    "Explore LUMISOLE's women's collection — champagne slides, woven slippers, trainers, and suede loafers.",
};

export default async function WomenPage() {
  const products = await getLiveProducts();
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F1E9]" />}>
      <ShopCatalogClient
        products={products}
        initialCategory="all"
        initialGender="women"
        heading="Women's Collection"
        subtitle="Effortless silhouettes in warm ivory, champagne gold, and soft suede for every step."
      />
    </Suspense>
  );
}
