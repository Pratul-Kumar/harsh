import React from 'react';
import { getLiveProducts } from '@/lib/products/catalogue';
import { ProductsClient } from '@/components/admin/modules/ProductsClient';

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage() {
  const products = await getLiveProducts();
  return <ProductsClient initialProducts={products} />;
}
