import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { getLiveProducts } from '@/lib/products/catalogue';
import { ShopCatalogClient } from '@/components/products/ShopCatalogClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: "Men's Footwear",
  description:
    "Explore LUMISOLE's men's collection — tailored loafers, Oxfords, sneakers, and refined slides.",
};

export default async function MenPage() {
  const products = await getLiveProducts();
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F1E9]" />}>
      <ShopCatalogClient
        products={products}
        initialCategory="all"
        initialGender="men"
        heading="Men's Collection"
        subtitle="Tailored loafers, formal Oxfords, minimalist sneakers, and everyday slides designed for quiet poise."
      />
    </Suspense>
  );
}
