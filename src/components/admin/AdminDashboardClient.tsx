'use client';

import React, { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, Plus, Trash2, Upload, Image as ImageIcon, X, Star } from 'lucide-react';
import { formatINR } from '@/lib/utils/format';
import { createClient } from '@/lib/supabase/client';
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
  'Processed',
  'In Transit',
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
  const [statusIsError, setStatusIsError] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  // Add Product state
  const [newProduct, setNewProduct] = useState({
    name: '',
    category: 'shoes' as 'shoes' | 'slippers',
    gender: 'unisex' as 'men' | 'women' | 'unisex',
    subcategory: 'Formal Shoes',
    description: 'Handcrafted silhouette in warm neutral tones.',
    price: '5490',
    originalPrice: '6490',
    color: 'Dark Espresso',
    colorHex: '#44372D',
  });
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const addFileInputRef = useRef<HTMLInputElement | null>(null);

  // Edit Existing Product Modal state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    category: 'shoes' as 'shoes' | 'slippers',
    gender: 'unisex' as 'men' | 'women' | 'unisex',
    price: '0',
    originalPrice: '0',
    status: 'active' as 'active' | 'draft' | 'archived',
    description: '',
  });
  const [editImages, setEditImages] = useState<string[]>([]);
  const [editUrlInput, setEditUrlInput] = useState('');
  const [editUploading, setEditUploading] = useState(false);
  const [savingImages, setSavingImages] = useState(false);
  const editFileInputRef = useRef<HTMLInputElement | null>(null);

  const showFeedback = (msg: string, isError = false) => {
    setStatusMsg(msg);
    setStatusIsError(isError);
  };

  const totalRevenue = orders
    .filter((o) => o.orderStatus !== 'Cancelled')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const pendingOrders = orders.filter((o) => o.orderStatus === 'Pending').length;

  const uploadFiles = async (
    files: FileList | null,
    onUrl: (url: string) => void,
    setBusy: (busy: boolean) => void
  ) => {
    if (!files || files.length === 0) return;
    setBusy(true);
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append('file', file);
        const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
        const data = await res.json();
        if (!res.ok || !data.url) {
          showFeedback(data.error || `Failed to upload ${file.name}.`, true);
          continue;
        }
        onUrl(data.url);
      }
      showFeedback(
        demoMode
          ? 'Image uploaded (previewed in demo mode — configure Supabase Storage for permanent CDN hosting).'
          : 'Image uploaded to Supabase Storage.'
      );
    } catch {
      showFeedback('Upload failed. Please try again.', true);
    } finally {
      setBusy(false);
    }
  };

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, orderStatus: nextStatus }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, orderStatus: nextStatus } : o))
      );
      showFeedback(`Updated order status to ${nextStatus}.`);
    } else {
      showFeedback(data.error || 'Unable to update order status.', true);
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...newProduct,
        price: Number(newProduct.price),
        originalPrice: Number(newProduct.originalPrice),
        images: uploadedImages.length > 0 ? uploadedImages : undefined,
        status: 'active',
        isNewArrival: true,
        isBestseller: false,
      }),
    });
    const data = await res.json();
    if (res.ok && data.product) {
      setProducts((prev) => [data.product, ...prev]);
      setShowAddForm(false);
      setUploadedImages([]);
      setImageUrlInput('');
      setNewProduct({ ...newProduct, name: '' });
      showFeedback(`Added "${data.product.name}" to catalogue.`);
    } else {
      showFeedback(data.error || 'Unable to add product.', true);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const res = await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      showFeedback('Product removed.');
    } else {
      showFeedback('Unable to remove product.', true);
    }
  };

  const openEditImages = (product: Product) => {
    setEditingProduct(product);
    setEditForm({
      name: product.name,
      category: product.category,
      gender: product.gender,
      price: String(product.price),
      originalPrice: String(product.originalPrice ?? product.price),
      status: product.status,
      description: product.description,
    });
    setEditImages([...product.images]);
    setEditUrlInput('');
  };

  const handleSaveProductImages = async () => {
    if (!editingProduct) return;
    if (editImages.length === 0) {
      showFeedback('Please keep at least one image for the product.', true);
      return;
    }
    const priceNum = Number(editForm.price);
    const origNum = Number(editForm.originalPrice);
    if (!Number.isFinite(priceNum) || priceNum < 100) {
      showFeedback('Price must be at least ₹100.', true);
      return;
    }
    setSavingImages(true);
    try {
      const res = await fetch('/api/admin/products', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingProduct.id,
          name: editForm.name,
          category: editForm.category,
          gender: editForm.gender,
          price: priceNum,
          originalPrice: Number.isFinite(origNum) && origNum >= 100 ? origNum : priceNum,
          status: editForm.status,
          description: editForm.description,
          images: editImages,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showFeedback(data.error || 'Unable to save product changes.', true);
        return;
      }
      const nextOrig = Number.isFinite(origNum) && origNum >= priceNum ? origNum : priceNum;
      const nextDiscount =
        nextOrig > priceNum ? Math.round(((nextOrig - priceNum) / nextOrig) * 100) : 0;

      setProducts((prev) =>
        prev.map((p) =>
          p.id === editingProduct.id
            ? {
                ...p,
                name: editForm.name,
                category: editForm.category,
                gender: editForm.gender,
                price: priceNum,
                originalPrice: nextOrig,
                discountPercent: nextDiscount,
                status: editForm.status,
                description: editForm.description,
                images: editImages,
              }
            : p
        )
      );
      showFeedback(`Updated "${editForm.name}".`);
      setEditingProduct(null);
    } catch {
      showFeedback('Unable to save product changes.', true);
    } finally {
      setSavingImages(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push('/login');
    router.refresh();
  };

  const addImageUrl = (
    url: string,
    list: string[],
    setList: (next: string[]) => void,
    clearInput: () => void
  ) => {
    const trimmed = url.trim();
    if (!trimmed) return;
    if (
      !trimmed.startsWith('https://') &&
      !trimmed.startsWith('http://') &&
      !trimmed.startsWith('/')
    ) {
      showFeedback('Image URL must start with https://, http://, or /', true);
      return;
    }
    setList([...list, trimmed]);
    clearInput();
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
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#E6DED1] bg-[#FFFFFF] text-xs tracking-[0.14em] uppercase text-[#44372D] hover:border-[#44372D]"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {statusMsg && (
          <div
            className={`p-3.5 border text-xs flex items-center justify-between gap-4 ${
              statusIsError
                ? 'bg-[#9E3B33]/10 border-[#9E3B33]/40 text-[#9E3B33]'
                : 'bg-[#FFFFFF] border-[#C3A36B] text-[#44372D]'
            }`}
          >
            <span>{statusMsg}</span>
            <button type="button" onClick={() => setStatusMsg('')} aria-label="Dismiss">
              <X className="w-3.5 h-3.5" />
            </button>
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
                className="bg-[#FFFFFF] border border-[#E6DED1] p-6 space-y-5"
              >
                <h2 className="font-serif text-2xl text-[#44372D]">New Product</h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                  <select
                    value={newProduct.gender}
                    onChange={(e) =>
                      setNewProduct({
                        ...newProduct,
                        gender: e.target.value as 'men' | 'women' | 'unisex',
                      })
                    }
                    className="px-3.5 py-2.5 border border-[#E6DED1] text-sm"
                  >
                    <option value="unisex">Unisex</option>
                    <option value="men">Men</option>
                    <option value="women">Women</option>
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
                </div>

                {/* Product Image Uploader */}
                <div className="border-t border-[#E6DED1] pt-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-[11px] uppercase tracking-[0.16em] text-[#8B8175] font-semibold">
                      Product Images (JPG, PNG, WebP, AVIF · Max 4 MB)
                    </label>
                    <input
                      ref={addFileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        uploadFiles(
                          e.target.files,
                          (url) => setUploadedImages((prev) => [...prev, url]),
                          setUploading
                        );
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => addFileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-4 py-2 border border-[#44372D] text-xs tracking-[0.14em] uppercase text-[#44372D] hover:bg-[#44372D] hover:text-[#F5F1E9] transition-colors disabled:opacity-60"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {uploading ? 'Uploading...' : 'Upload Image(s)'}
                    </button>
                  </div>

                  {/* Or paste URL */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      placeholder="Or paste image URL (https://... or /images/...)"
                      className="flex-1 px-3.5 py-2 border border-[#E6DED1] text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        addImageUrl(
                          imageUrlInput,
                          uploadedImages,
                          setUploadedImages,
                          () => setImageUrlInput('')
                        )
                      }
                      className="px-4 py-2 border border-[#E6DED1] text-xs uppercase tracking-wider hover:border-[#44372D]"
                    >
                      Add URL
                    </button>
                  </div>

                  {/* Live Previews */}
                  {uploadedImages.length > 0 && (
                    <div className="flex flex-wrap gap-3 pt-2">
                      {uploadedImages.map((src, idx) => (
                        <div
                          key={`${idx}-${src.slice(0, 24)}`}
                          className="relative w-20 h-24 border border-[#E6DED1] bg-[#F5F1E9] overflow-hidden group"
                        >
                          <img
                            src={src}
                            alt={`Uploaded preview ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          {idx === 0 && (
                            <span className="absolute bottom-0 inset-x-0 bg-[#44372D]/85 text-[#C3A36B] text-[9px] uppercase tracking-wider text-center py-0.5">
                              Primary
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setUploadedImages((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label="Remove image"
                            className="absolute top-1 right-1 w-5 h-5 bg-[#44372D] text-[#F5F1E9] flex items-center justify-center"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={uploading}
                    className="px-7 py-3 bg-[#C3A36B] text-[#44372D] text-xs tracking-[0.16em] uppercase font-semibold hover:bg-[#44372D] hover:text-[#F5F1E9] transition-colors"
                  >
                    Save Product
                  </button>
                </div>
              </form>
            )}

            <div className="bg-[#FFFFFF] border border-[#E6DED1] overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-[#E6DED1] text-[11px] uppercase tracking-[0.14em] text-[#8B8175]">
                  <tr>
                    <th className="p-4">Image</th>
                    <th className="p-4">Product</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Price</th>
                    <th className="p-4">Total Stock</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DED1]/70">
                  {products.map((p) => {
                    const stock = p.variants.reduce((s, v) => s + v.stock, 0);
                    return (
                      <tr key={p.id}>
                        <td className="p-3">
                          <div className="w-12 h-14 border border-[#E6DED1] bg-[#EAE3D8]/40 overflow-hidden">
                            <img
                              src={p.images[0]}
                              alt={p.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        </td>
                        <td className="p-4 font-medium text-[#44372D]">
                          <div>{p.name}</div>
                          <div className="text-[11px] text-[#8B8175]">
                            {p.images.length} {p.images.length === 1 ? 'image' : 'images'}
                          </div>
                        </td>
                        <td className="p-4 uppercase text-xs text-[#8B8175]">
                          {p.category} · {p.gender}
                        </td>
                        <td className="p-4">{formatINR(p.price)}</td>
                        <td className="p-4">{stock} units</td>
                        <td className="p-4 uppercase text-xs">{p.status}</td>
                        <td className="p-4 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => openEditImages(p)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#E6DED1] text-[11px] uppercase tracking-wider text-[#44372D] hover:border-[#C3A36B]"
                          >
                            <ImageIcon className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p.id)}
                            className="p-1.5 text-[#8B8175] hover:text-[#9E3B33] align-middle"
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
                  <th className="p-4">Items &amp; Address</th>
                  <th className="p-4">Total</th>
                  <th className="p-4">Payment</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DED1]/70">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-[#8B8175]">
                      No orders recorded yet.
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o.id}>
                      <td className="p-4 font-medium text-[#44372D] whitespace-nowrap">
                        <div>{o.orderNumber}</div>
                        <div className="text-[11px] text-[#8B8175]">
                          {new Date(o.createdAt).toLocaleDateString('en-IN')}
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="font-medium text-[#44372D]">{o.customerName}</div>
                        <div className="text-[11px] text-[#8B8175]">{o.customerEmail}</div>
                        <div className="text-[11px] text-[#8B8175]">{o.customerMobile}</div>
                      </td>
                      <td className="p-4 text-xs text-[#8B8175] max-w-xs">
                        {o.items?.length > 0 ? (
                          <div className="space-y-0.5 text-[#44372D]">
                            {o.items.map((it, idx) => (
                              <div key={idx}>
                                {it.productName} ({it.size}) × {it.quantity}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span>—</span>
                        )}
                        {o.shippingAddress?.city && (
                          <div className="text-[11px] mt-1">
                            {o.shippingAddress.city}, {o.shippingAddress.state} – {o.shippingAddress.pinCode}
                          </div>
                        )}
                      </td>
                      <td className="p-4 whitespace-nowrap font-medium text-[#44372D]">
                        {formatINR(o.totalAmount ?? 0)}
                      </td>
                      <td className="p-4 uppercase text-xs whitespace-nowrap">
                        <div>{o.paymentMethod}</div>
                        <div className="text-[10px] text-[#8B8175]">{o.paymentStatus}</div>
                      </td>
                      <td className="p-4">
                        <select
                          value={o.orderStatus}
                          onChange={(e) =>
                            handleStatusChange(o.id, e.target.value as OrderStatus)
                          }
                          className="border border-[#E6DED1] rounded-[6px] px-2.5 py-1.5 text-xs bg-[#F5F1E9]/40 focus:outline-none focus:border-[#C3A36B]"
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

      {/* Manage Product Images Modal */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 bg-[#44372D]/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Manage Product Images"
        >
          <div className="bg-[#FFFFFF] border border-[#E6DED1] max-w-xl w-full p-7 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-[#E6DED1] pb-4">
              <div>
                <p className="text-[10px] tracking-[0.22em] uppercase text-[#C3A36B] font-semibold">
                  Product &amp; Gallery Manager
                </p>
                <h2 className="font-serif text-2xl text-[#44372D] mt-0.5">
                  {editingProduct.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-1.5 text-[#8B8175] hover:text-[#44372D]"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Product Details Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  Product Name
                </label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E6DED1]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  Price (INR)
                </label>
                <input
                  type="number"
                  value={editForm.price}
                  onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E6DED1]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  Original Price (INR)
                </label>
                <input
                  type="number"
                  value={editForm.originalPrice}
                  onChange={(e) =>
                    setEditForm({ ...editForm, originalPrice: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-[#E6DED1]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  Category
                </label>
                <select
                  value={editForm.category}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      category: e.target.value as 'shoes' | 'slippers',
                    })
                  }
                  className="w-full px-3 py-2 border border-[#E6DED1] bg-[#FFFFFF]"
                >
                  <option value="shoes">Shoes</option>
                  <option value="slippers">Slippers</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  Collection &amp; Status
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={editForm.gender}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        gender: e.target.value as 'men' | 'women' | 'unisex',
                      })
                    }
                    className="w-full px-2 py-2 border border-[#E6DED1] bg-[#FFFFFF]"
                  >
                    <option value="unisex">Unisex</option>
                    <option value="men">Men</option>
                    <option value="women">Women</option>
                  </select>
                  <select
                    value={editForm.status}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        status: e.target.value as 'active' | 'draft' | 'archived',
                      })
                    }
                    className="w-full px-2 py-2 border border-[#E6DED1] bg-[#FFFFFF]"
                  >
                    <option value="active">Active</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={editForm.description}
                  onChange={(e) =>
                    setEditForm({ ...editForm, description: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-[#E6DED1]"
                />
              </div>
            </div>

            {/* Upload Trigger */}
            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={editFileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                multiple
                className="hidden"
                onChange={(e) => {
                  uploadFiles(
                    e.target.files,
                    (url) => setEditImages((prev) => [...prev, url]),
                    setEditUploading
                  );
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={editUploading}
                onClick={() => editFileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#44372D] text-[#F5F1E9] text-xs tracking-[0.14em] uppercase disabled:opacity-60"
              >
                <Upload className="w-3.5 h-3.5" />
                {editUploading ? 'Uploading...' : 'Upload New Image(s)'}
              </button>
              <span className="text-[11px] text-[#8B8175]">JPG, PNG, WebP, AVIF · Max 4 MB</span>
            </div>

            {/* Add URL */}
            <div className="flex gap-2">
              <input
                type="text"
                value={editUrlInput}
                onChange={(e) => setEditUrlInput(e.target.value)}
                placeholder="Or paste image URL (https://... or /images/...)"
                className="flex-1 px-3.5 py-2 border border-[#E6DED1] text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  addImageUrl(editUrlInput, editImages, setEditImages, () =>
                    setEditUrlInput('')
                  )
                }
                className="px-4 py-2 border border-[#E6DED1] text-xs uppercase tracking-wider hover:border-[#44372D]"
              >
                Add
              </button>
            </div>

            {/* Gallery Grid */}
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 pt-1">
              {editImages.map((src, idx) => (
                <div
                  key={`${idx}-${src.slice(0, 24)}`}
                  className="relative aspect-[4/5] border border-[#E6DED1] bg-[#F5F1E9] overflow-hidden"
                >
                  <img
                    src={src}
                    alt={`${editingProduct.name} ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {idx === 0 ? (
                    <span className="absolute bottom-0 inset-x-0 bg-[#44372D]/90 text-[#C3A36B] text-[9px] uppercase tracking-wider text-center py-1">
                      Primary
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const reordered = [src, ...editImages.filter((_, i) => i !== idx)];
                        setEditImages(reordered);
                      }}
                      title="Set as primary"
                      className="absolute bottom-1 left-1 px-1.5 py-0.5 bg-[#F5F1E9]/95 border border-[#E6DED1] text-[9px] uppercase tracking-wider text-[#44372D] inline-flex items-center gap-0.5"
                    >
                      <Star className="w-2.5 h-2.5 text-[#C3A36B]" />
                      Cover
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setEditImages((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Remove image"
                    className="absolute top-1 right-1 w-5 h-5 bg-[#44372D] text-[#F5F1E9] flex items-center justify-center"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-[#E6DED1]">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="px-5 py-2.5 border border-[#E6DED1] text-xs uppercase tracking-[0.14em] text-[#44372D]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingImages || editUploading}
                onClick={handleSaveProductImages}
                className="px-6 py-2.5 bg-[#C3A36B] text-[#44372D] text-xs uppercase tracking-[0.16em] font-semibold disabled:opacity-60"
              >
                {savingImages ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
