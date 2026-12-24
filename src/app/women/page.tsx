import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { SAMPLE_PRODUCTS } from '@/data/products';
import { ShopCatalogClient } from '@/components/products/ShopCatalogClient';

export const metadata: Metadata = {
  title: "Women's Footwear",
  description:
    "Explore LUMISOLE's women's collection — champagne slides, woven slippers, trainers, and suede loafers.",
};

export default function WomenPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F1E9]" />}>
      <ShopCatalogClient
        products={SAMPLE_PRODUCTS}
        initialCategory="all"
        initialGender="women"
        heading="Women's Collection"
        subtitle="Effortless silhouettes in warm ivory, champagne gold, and soft suede for every step."
      />
    </Suspense>
  );
}
