'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, Plus, Trash2 } from 'lucide-react';
import { formatINR } from '@/lib/utils/format';
import type { Order, OrderStatus, Product } from '@/types/ecommerce';

interface AdminDashboardClientProps {
  initialProducts: Product[];
  initialOrders: Order[];
  adminEmail: string;
  demoMode?: boolean;
}

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export const AdminDashboardClient: React.FC<AdminDashboardClientProps> = ({
  initialProducts,
  initialOrders,
  adminEmail,
  demoMode = false,
}) => {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [tab, setTab] = useState<'overview' | 'products' | 'orders'>('overview');
  const [statusMsg, setStatusMsg] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const [newProduct, setNewProduct] = useState({
    name: '',
    category: 'shoes' as 'shoes' | 'slippers',
    subcategory: 'Formal Shoes',
    description: 'Handcrafted silhouette in warm neutral tones.',
    price: '5490',
    originalPrice: '6490',
    color: 'Dark Espresso',
    colorHex: '#44372D',
  });

  const totalRevenue = orders
    .filter((o) => o.orderStatus !== 'Cancelled')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const pendingOrders = orders.filter((o) => o.orderStatus === 'Pending').length;

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setStatusMsg('');
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, orderStatus: nextStatus }),
    });
    if (res.ok) {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, orderStatus: nextStatus } : o))
      );
      setStatusMsg(`Updated order status to ${nextStatus}.`);
    } else {
      setStatusMsg('Unable to update order status.');
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...newProduct,
        price: Number(newProduct.price),
        originalPrice: Number(newProduct.originalPrice),
        status: 'active',
        isNewArrival: true,
        isBestseller: false,
      }),
    });
    const data = await res.json();
    if (res.ok && data.product) {
      setProducts((prev) => [data.product, ...prev]);
      setShowAddForm(false);
      setNewProduct({ ...newProduct, name: '' });
      setStatusMsg(`Added "${data.product.name}" to catalogue.`);
    } else {
      setStatusMsg(data.error || 'Unable to add product.');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    setStatusMsg('');
    const res = await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      setStatusMsg('Product removed.');
    } else {
      setStatusMsg('Unable to remove product.');
    }
  };

  const handleDemoLogout = async () => {
    await fetch('/api/admin/demo-login', { method: 'DELETE' });
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[#F5F1E9] py-12">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6DED1] pb-6">
          <div>
            <p className="text-[11px] tracking-[0.22em] uppercase text-[#C3A36B] font-semibold">
              Protected Administration · {adminEmail} {demoMode ? '(Local Demo)' : ''}
            </p>
            <h1 className="font-serif text-4xl text-[#44372D] mt-1">
              LUMISOLE Admin Console
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['overview', 'products', 'orders'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`px-5 py-2.5 text-xs tracking-[0.16em] uppercase border ${
                  tab === t
                    ? 'bg-[#44372D] text-[#F5F1E9] border-[#44372D]'
                    : 'bg-[#FFFFFF] text-[#44372D] border-[#E6DED1]'
                }`}
              >
                {t}
              </button>
            ))}
            {demoMode && (
              <button
                type="button"
                onClick={handleDemoLogout}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#E6DED1] bg-[#FFFFFF] text-xs tracking-[0.14em] uppercase text-[#44372D] hover:border-[#44372D]"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            )}
          </div>
        </div>

        {statusMsg && (
          <div className="p-3.5 bg-[#FFFFFF] border border-[#C3A36B] text-xs text-[#44372D]">
            {statusMsg}
          </div>
        )}

        {tab === 'overview' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-[#FFFFFF] border border-[#E6DED1] p-6">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#8B8175]">Revenue</p>
              <p className="font-serif text-3xl text-[#44372D] mt-2">
                {formatINR(totalRevenue)}
              </p>
            </div>
            <div className="bg-[#FFFFFF] border border-[#E6DED1] p-6">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#8B8175]">Total Orders</p>
              <p className="font-serif text-3xl text-[#44372D] mt-2">{orders.length}</p>
            </div>
            <div className="bg-[#FFFFFF] border border-[#E6DED1] p-6">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#8B8175]">Pending Orders</p>
              <p className="font-serif text-3xl text-[#44372D] mt-2">{pendingOrders}</p>
            </div>
            <div className="bg-[#FFFFFF] border border-[#E6DED1] p-6">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#8B8175]">Catalogue Styles</p>
              <p className="font-serif text-3xl text-[#44372D] mt-2">{products.length}</p>
            </div>
          </div>
        )}

        {tab === 'products' && (
          <div className="space-y-6">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowAddForm((s) => !s)}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#44372D] text-[#F5F1E9] text-xs tracking-[0.16em] uppercase"
              >
                <Plus className="w-4 h-4" />
                {showAddForm ? 'Close Form' : 'Add Product'}
              </button>
            </div>

            {showAddForm && (
              <form
                onSubmit={handleAddProduct}
                className="bg-[#FFFFFF] border border-[#E6DED1] p-6 grid grid-cols-1 sm:grid-cols-3 gap-4"
              >
                <input
                  type="text"
                  required
                  placeholder="Product Name"
                  value={newProduct.name}
                  onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                  className="px-3.5 py-2.5 border border-[#E6DED1] text-sm"
                />
                <select
                  value={newProduct.category}
                  onChange={(e) =>
                    setNewProduct({
                      ...newProduct,
                      category: e.target.value as 'shoes' | 'slippers',
                    })
                  }
                  className="px-3.5 py-2.5 border border-[#E6DED1] text-sm"
                >
                  <option value="shoes">Shoes</option>
                  <option value="slippers">Slippers</option>
                </select>
                <input
                  type="text"
                  required
                  placeholder="Subcategory"
                  value={newProduct.subcategory}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, subcategory: e.target.value })
                  }
                  className="px-3.5 py-2.5 border border-[#E6DED1] text-sm"
                />
                <input
                  type="number"
                  required
                  placeholder="Price (INR)"
                  value={newProduct.price}
                  onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                  className="px-3.5 py-2.5 border border-[#E6DED1] text-sm"
                />
                <input
                  type="number"
                  placeholder="Original Price (INR)"
                  value={newProduct.originalPrice}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, originalPrice: e.target.value })
                  }
                  className="px-3.5 py-2.5 border border-[#E6DED1] text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Colour"
                  value={newProduct.color}
                  onChange={(e) => setNewProduct({ ...newProduct, color: e.target.value })}
                  className="px-3.5 py-2.5 border border-[#E6DED1] text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Description"
                  value={newProduct.description}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, description: e.target.value })
                  }
                  className="sm:col-span-2 px-3.5 py-2.5 border border-[#E6DED1] text-sm"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#C3A36B] text-[#44372D] text-xs tracking-[0.16em] uppercase font-semibold"
                >
                  Save Product
                </button>
              </form>
            )}

            <div className="bg-[#FFFFFF] border border-[#E6DED1] overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-[#E6DED1] text-[11px] uppercase tracking-[0.14em] text-[#8B8175]">
                  <tr>
                    <th className="p-4">Product</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Price</th>
                    <th className="p-4">Total Stock</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DED1]/70">
                  {products.map((p) => {
                    const stock = p.variants.reduce((s, v) => s + v.stock, 0);
                    return (
                      <tr key={p.id}>
                        <td className="p-4 font-medium text-[#44372D]">{p.name}</td>
                        <td className="p-4 uppercase text-xs text-[#8B8175]">{p.category}</td>
                        <td className="p-4">{formatINR(p.price)}</td>
                        <td className="p-4">{stock} units</td>
                        <td className="p-4 uppercase text-xs">{p.status}</td>
                        <td className="p-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p.id)}
                            className="p-1.5 text-[#8B8175] hover:text-[#9E3B33]"
                            aria-label={`Delete ${p.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <div className="bg-[#FFFFFF] border border-[#E6DED1] overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-[#E6DED1] text-[11px] uppercase tracking-[0.14em] text-[#8B8175]">
                <tr>
                  <th className="p-4">Order #</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Total</th>
                  <th className="p-4">Payment</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DED1]/70">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-[#8B8175]">
                      No orders recorded yet.
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o.id}>
                      <td className="p-4 font-medium text-[#44372D]">{o.orderNumber}</td>
                      <td className="p-4">{o.customerName}</td>
                      <td className="p-4">{formatINR(o.totalAmount)}</td>
                      <td className="p-4 uppercase text-xs">{o.paymentMethod}</td>
                      <td className="p-4">
                        <select
                          value={o.orderStatus}
                          onChange={(e) =>
                            handleStatusChange(o.id, e.target.value as OrderStatus)
                          }
                          className="border border-[#E6DED1] px-2.5 py-1 text-xs bg-[#F5F1E9]/40"
                        >
                          {ORDER_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
