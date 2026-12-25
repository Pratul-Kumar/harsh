'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  LogOut,
  Plus,
  Trash2,
  Upload,
  Image as ImageIcon,
  X,
  Star,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { formatINR } from '@/lib/utils/format';
import { createClient } from '@/lib/supabase/client';
import { isOrderCancellable, isValidStatusTransition } from '@/lib/orders/lifecycle';
import type { InventoryMovement, Order, OrderStatus, Product } from '@/types/ecommerce';

interface AdminVariantRow {
  id: string;
  productId: string;
  productName: string;
  productImage?: string;
  category: string;
  color: string;
  size: string;
  sku: string;
  stock: number;
  reservedQuantity: number;
  availableStock: number;
  lowStockThreshold: number;
  isActive: boolean;
}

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
  const [tab, setTab] = useState<'overview' | 'products' | 'inventory' | 'orders'>('overview');
  const [statusMsg, setStatusMsg] = useState('');
  const [statusIsError, setStatusIsError] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  // Inventory tab state
  const [variants, setVariants] = useState<AdminVariantRow[]>([]);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [invLoading, setInvLoading] = useState(false);
  const [invSearch, setInvSearch] = useState('');
  const [invCategory, setInvCategory] = useState<'all' | 'shoes' | 'slippers'>('all');
  const [invSize, setInvSize] = useState<string>('all');
  const [invLowStockOnly, setInvLowStockOnly] = useState(false);
  const [stockInputs, setStockInputs] = useState<Record<string, { qty: string; reason: string }>>({});
  const [adjustBusyKey, setAdjustBusyKey] = useState<string | null>(null);
  const [pendingSetConfirm, setPendingSetConfirm] = useState<{
    variant: AdminVariantRow;
    newQty: number;
    reason: string;
  } | null>(null);

  // Orders filter state
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [orderDateFilter, setOrderDateFilter] = useState<string>('');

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

  const loadInventory = useCallback(async () => {
    setInvLoading(true);
    try {
      const res = await fetch('/api/admin/inventory', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok) {
        setVariants(Array.isArray(data.variants) ? data.variants : []);
        setMovements(Array.isArray(data.movements) ? data.movements : []);
      } else {
        showFeedback(data.error || 'Unable to load inventory.', true);
      }
    } catch {
      showFeedback('Network error loading inventory.', true);
    } finally {
      setInvLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'inventory' && variants.length === 0) {
      loadInventory();
    }
  }, [tab, variants.length, loadInventory]);

  const executeStockAdjust = async (
    v: AdminVariantRow,
    action: 'add' | 'reduce' | 'set' | 'threshold',
    qtyNum: number,
    reason: string
  ) => {
    const key = `${v.productId}-${v.size}`;
    if (adjustBusyKey === key) return;
    setAdjustBusyKey(key);
    try {
      const res = await fetch('/api/admin/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: v.productId,
          size: v.size,
          action,
          quantity: action === 'threshold' ? undefined : qtyNum,
          lowStockThreshold: action === 'threshold' ? qtyNum : undefined,
          reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showFeedback(data.error || 'Stock update failed.', true);
        return;
      }
      showFeedback(`Updated ${v.productName} (${v.size}) stock to ${data.newStock}.`);
      await loadInventory();
    } catch {
      showFeedback('Network error while updating stock.', true);
    } finally {
      setAdjustBusyKey(null);
    }
  };

  const handleStockAdjust = async (
    v: AdminVariantRow,
    action: 'add' | 'reduce' | 'set' | 'threshold'
  ) => {
    const key = `${v.productId}-${v.size}`;
    const entry = stockInputs[key] ?? { qty: '5', reason: '' };
    const qtyNum = Number(entry.qty);

    if (!Number.isFinite(qtyNum) || qtyNum < 0) {
      showFeedback('Quantity must be zero or greater.', true);
      return;
    }
    if ((action === 'add' || action === 'reduce') && qtyNum <= 0) {
      showFeedback('Quantity must be greater than zero.', true);
      return;
    }
    if (action === 'reduce') {
      if (!entry.reason || entry.reason.trim().length < 2) {
        showFeedback('Please enter a reason before reducing stock.', true);
        return;
      }
      if (v.stock - qtyNum < 0) {
        showFeedback('Stock cannot be negative.', true);
        return;
      }
      if (v.stock - qtyNum < v.reservedQuantity) {
        showFeedback(
          `Cannot reduce below reserved quantity (${v.reservedQuantity}).`,
          true
        );
        return;
      }
    }
    if (action === 'set') {
      if (qtyNum < v.reservedQuantity) {
        showFeedback(
          `Stock cannot be set below reserved quantity (${v.reservedQuantity}).`,
          true
        );
        return;
      }
      setPendingSetConfirm({
        variant: v,
        newQty: qtyNum,
        reason: entry.reason?.trim() || 'Stock count reconciliation',
      });
      return;
    }

    const reason =
      entry.reason?.trim() ||
      (action === 'add' ? 'Stock replenishment' : 'Threshold update');
    await executeStockAdjust(v, action, qtyNum, reason);
  };

  const handleMarkCodCollected = async (orderId: string) => {
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, markCodCollected: true }),
    });
    const data = await res.json();
    if (res.ok && data.order) {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
      showFeedback('Marked COD payment as collected.');
    } else {
      showFeedback(data.error || 'Unable to update COD payment status.', true);
    }
  };

  const handleAdminCancelOrder = async (orderId: string) => {
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId,
        orderStatus: 'Cancelled',
        cancellationReason: 'Cancelled by administrator',
      }),
    });
    const data = await res.json();
    if (res.ok && data.order) {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
      showFeedback('Order cancelled and variant stock restored.');
      if (tab === 'inventory') await loadInventory();
    } else {
      showFeedback(data.error || 'Unable to cancel order.', true);
    }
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
            {(['overview', 'products', 'inventory', 'orders'] as const).map((t) => (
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

        {tab === 'inventory' && (
          <div className="space-y-6">
            {/* Inventory Summary KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                { label: 'Total Products', value: products.length },
                { label: 'Total Variants', value: variants.length },
                {
                  label: 'Available Units',
                  value: variants.reduce((s, v) => s + v.availableStock, 0),
                },
                {
                  label: 'Low-Stock Variants',
                  value: variants.filter(
                    (v) => v.availableStock > 0 && v.availableStock <= v.lowStockThreshold
                  ).length,
                },
                {
                  label: 'Out-of-Stock',
                  value: variants.filter((v) => v.availableStock === 0).length,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-[#FFFFFF] border border-[#E6DED1] p-5 space-y-1.5"
                >
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#8B8175]">
                    {stat.label}
                  </p>
                  <p className="font-serif text-3xl text-[#44372D]">{stat.value}</p>
                </div>
              ))}
            </div>

            {/* Filters */}
            <div className="bg-[#FFFFFF] border border-[#E6DED1] p-4 flex flex-wrap items-center gap-3">
              <input
                type="text"
                value={invSearch}
                onChange={(e) => setInvSearch(e.target.value)}
                placeholder="Search product or SKU..."
                className="flex-1 min-w-[200px] px-3.5 py-2 border border-[#E6DED1] text-xs"
              />
              <select
                value={invCategory}
                onChange={(e) =>
                  setInvCategory(e.target.value as 'all' | 'shoes' | 'slippers')
                }
                className="px-3 py-2 border border-[#E6DED1] bg-[#FFFFFF] text-xs"
              >
                <option value="all">All Categories</option>
                <option value="shoes">Shoes</option>
                <option value="slippers">Slippers</option>
              </select>
              <select
                value={invSize}
                onChange={(e) => setInvSize(e.target.value)}
                className="px-3 py-2 border border-[#E6DED1] bg-[#FFFFFF] text-xs"
              >
                <option value="all">All Sizes</option>
                {Array.from(new Set(variants.map((v) => v.size))).map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}
                  </option>
                ))}
              </select>
              <label className="inline-flex items-center gap-2 text-xs text-[#44372D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={invLowStockOnly}
                  onChange={(e) => setInvLowStockOnly(e.target.checked)}
                />
                Low / Out-of-Stock Only
              </label>
              <button
                type="button"
                onClick={loadInventory}
                className="px-4 py-2 border border-[#E6DED1] text-xs uppercase tracking-wider hover:border-[#44372D]"
              >
                Refresh
              </button>
            </div>

            {/* Variants Responsive List (Mobile Cards + Desktop Table) */}
            {(() => {
              const filteredVariants = variants.filter((v) => {
                if (invCategory !== 'all' && v.category !== invCategory) return false;
                if (invSize !== 'all' && v.size !== invSize) return false;
                if (invLowStockOnly && v.availableStock > v.lowStockThreshold) return false;
                if (
                  invSearch.trim() &&
                  !v.productName.toLowerCase().includes(invSearch.toLowerCase()) &&
                  !v.sku.toLowerCase().includes(invSearch.toLowerCase())
                )
                  return false;
                return true;
              });

              if (invLoading) {
                return (
                  <div className="bg-[#FFFFFF] border border-[#E6DED1] p-8 text-center text-sm text-[#8B8175]">
                    Loading inventory...
                  </div>
                );
              }

              if (filteredVariants.length === 0) {
                return (
                  <div className="bg-[#FFFFFF] border border-[#E6DED1] p-8 text-center text-sm text-[#8B8175]">
                    No product variants match your filters.
                  </div>
                );
              }

              return (
                <>
                  {/* Mobile Variant Cards */}
                  <div className="md:hidden space-y-3">
                    {filteredVariants.map((v) => {
                      const key = `${v.productId}-${v.size}`;
                      const entry = stockInputs[key] ?? { qty: '5', reason: '' };
                      const isBusy = adjustBusyKey === key;
                      const isLow = v.availableStock <= v.lowStockThreshold;
                      return (
                        <div
                          key={key}
                          className="bg-[#FFFFFF] border border-[#E6DED1] p-4 space-y-3"
                        >
                          <div className="flex items-start gap-3">
                            <img
                              src={
                                v.productImage || '/images/products/shoe-loafer-espresso.jpg'
                              }
                              alt={v.productName}
                              className="w-14 h-16 object-cover border border-[#E6DED1] shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-sm text-[#44372D] truncate">
                                {v.productName}
                              </p>
                              <p className="text-[11px] text-[#8B8175]">
                                {v.sku} · {v.color} · {v.size}
                              </p>
                              <div className="mt-1.5 flex flex-wrap gap-2 text-[11px]">
                                <span>Stock: {v.stock}</span>
                                <span>Reserved: {v.reservedQuantity}</span>
                                <span
                                  className={
                                    v.availableStock === 0
                                      ? 'text-[#9E3B33] font-semibold'
                                      : isLow
                                      ? 'text-[#8C6D3F] font-semibold'
                                      : 'text-[#44372D] font-semibold'
                                  }
                                >
                                  Available: {v.availableStock}
                                </span>
                                <span className="text-[#8B8175]">
                                  Threshold: ≤{v.lowStockThreshold}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="number"
                              min={0}
                              aria-label={`Quantity for ${v.productName} ${v.size}`}
                              value={entry.qty}
                              onChange={(e) =>
                                setStockInputs((prev) => ({
                                  ...prev,
                                  [key]: { ...entry, qty: e.target.value },
                                }))
                              }
                              className="px-2.5 py-2 border border-[#E6DED1] text-xs"
                              placeholder="Qty"
                            />
                            <input
                              type="text"
                              aria-label={`Reason for ${v.productName} ${v.size}`}
                              value={entry.reason}
                              onChange={(e) =>
                                setStockInputs((prev) => ({
                                  ...prev,
                                  [key]: { ...entry, reason: e.target.value },
                                }))
                              }
                              placeholder="Reason (required for reduce)"
                              className="px-2.5 py-2 border border-[#E6DED1] text-xs"
                            />
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleStockAdjust(v, 'add')}
                              className="py-2 bg-[#44372D] text-[#F5F1E9] text-[10px] uppercase tracking-wider disabled:opacity-50"
                            >
                              Add Stock
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleStockAdjust(v, 'reduce')}
                              className="py-2 border border-[#9E3B33]/50 text-[#9E3B33] text-[10px] uppercase tracking-wider disabled:opacity-50"
                            >
                              Reduce Stock
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleStockAdjust(v, 'set')}
                              className="py-2 border border-[#C3A36B] text-[#44372D] text-[10px] uppercase tracking-wider disabled:opacity-50"
                            >
                              Set Stock
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Variants Table */}
                  <div className="hidden md:block bg-[#FFFFFF] border border-[#E6DED1] overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="border-b border-[#E6DED1] text-[11px] uppercase tracking-[0.14em] text-[#8B8175]">
                        <tr>
                          <th className="p-4">Product &amp; SKU</th>
                          <th className="p-4">Colour &amp; Size</th>
                          <th className="p-4">Stock / Reserved / Avail</th>
                          <th className="p-4">Threshold</th>
                          <th className="p-4">Stock Controls</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E6DED1]/70">
                        {filteredVariants.map((v) => {
                          const key = `${v.productId}-${v.size}`;
                          const entry = stockInputs[key] ?? { qty: '5', reason: '' };
                          const isBusy = adjustBusyKey === key;
                          const isLow = v.availableStock <= v.lowStockThreshold;
                          return (
                            <tr key={key} data-variant-row={key}>
                              <td className="p-4">
                                <div className="flex items-center gap-3">
                                  <img
                                    src={
                                      v.productImage ||
                                      '/images/products/shoe-loafer-espresso.jpg'
                                    }
                                    alt={v.productName}
                                    className="w-11 h-12 object-cover border border-[#E6DED1] shrink-0"
                                  />
                                  <div>
                                    <div className="font-medium text-[#44372D]">
                                      {v.productName}
                                    </div>
                                    <div className="text-[11px] text-[#8B8175]">
                                      {v.sku} · {v.category}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="p-4">
                                <div className="font-medium text-[#44372D]">{v.size}</div>
                                <div className="text-[11px] text-[#8B8175]">{v.color}</div>
                              </td>
                              <td className="p-4 text-xs space-y-0.5">
                                <div className="text-[#8B8175]">
                                  Current: <strong className="text-[#44372D]">{v.stock}</strong> ·
                                  Reserved: <strong className="text-[#44372D]">{v.reservedQuantity}</strong>
                                </div>
                                <div
                                  className={`inline-flex items-center gap-1 font-semibold ${
                                    v.availableStock === 0
                                      ? 'text-[#9E3B33]'
                                      : isLow
                                      ? 'text-[#8C6D3F]'
                                      : 'text-[#44372D]'
                                  }`}
                                >
                                  {isLow && <AlertTriangle className="w-3.5 h-3.5" />}
                                  Available: {v.availableStock}
                                </div>
                              </td>
                              <td className="p-4 text-xs text-[#8B8175]">
                                ≤ {v.lowStockThreshold}
                              </td>
                              <td className="p-4">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <input
                                    type="number"
                                    min={0}
                                    aria-label={`Quantity for ${v.productName} ${v.size}`}
                                    value={entry.qty}
                                    onChange={(e) =>
                                      setStockInputs((prev) => ({
                                        ...prev,
                                        [key]: { ...entry, qty: e.target.value },
                                      }))
                                    }
                                    className="w-16 px-2 py-1.5 border border-[#E6DED1] text-xs"
                                  />
                                  <input
                                    type="text"
                                    aria-label={`Reason for ${v.productName} ${v.size}`}
                                    value={entry.reason}
                                    onChange={(e) =>
                                      setStockInputs((prev) => ({
                                        ...prev,
                                        [key]: { ...entry, reason: e.target.value },
                                      }))
                                    }
                                    placeholder="Reason (required for reduce)"
                                    className="w-40 px-2 py-1.5 border border-[#E6DED1] text-xs"
                                  />
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleStockAdjust(v, 'add')}
                                    className="px-2.5 py-1.5 bg-[#44372D] text-[#F5F1E9] text-[10px] uppercase tracking-wider disabled:opacity-50"
                                  >
                                    Add Stock
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleStockAdjust(v, 'reduce')}
                                    className="px-2.5 py-1.5 border border-[#9E3B33]/50 text-[#9E3B33] text-[10px] uppercase tracking-wider disabled:opacity-50"
                                  >
                                    Reduce Stock
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleStockAdjust(v, 'set')}
                                    className="px-2.5 py-1.5 border border-[#C3A36B] text-[#44372D] text-[10px] uppercase tracking-wider disabled:opacity-50"
                                  >
                                    Set Stock
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              );
            })()}

            {/* Confirm Set Stock Modal */}
            {pendingSetConfirm && (
              <div
                className="fixed inset-0 z-50 bg-[#44372D]/50 backdrop-blur-xs flex items-center justify-center p-4"
                role="dialog"
                aria-modal="true"
                aria-label="Confirm Set Stock"
              >
                <div className="bg-[#FFFFFF] border border-[#E6DED1] max-w-md w-full p-6 space-y-4 shadow-2xl">
                  <p className="text-[10px] tracking-[0.22em] uppercase text-[#C3A36B] font-semibold">
                    Confirm Inventory Override
                  </p>
                  <h3 className="font-serif text-2xl text-[#44372D]">
                    Set Absolute Stock
                  </h3>
                  <p className="text-xs text-[#8B8175] leading-relaxed">
                    Update{' '}
                    <strong className="text-[#44372D]">
                      {pendingSetConfirm.variant.productName} ({pendingSetConfirm.variant.size})
                    </strong>{' '}
                    from{' '}
                    <strong className="text-[#44372D]">
                      {pendingSetConfirm.variant.stock}
                    </strong>{' '}
                    to{' '}
                    <strong className="text-[#44372D]">
                      {pendingSetConfirm.newQty}
                    </strong>{' '}
                    units?
                  </p>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setPendingSetConfirm(null)}
                      className="px-4 py-2 border border-[#E6DED1] text-xs uppercase tracking-wider text-[#44372D]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const target = pendingSetConfirm;
                        setPendingSetConfirm(null);
                        await executeStockAdjust(
                          target.variant,
                          'set',
                          target.newQty,
                          target.reason
                        );
                      }}
                      className="px-5 py-2 bg-[#44372D] text-[#F5F1E9] text-xs uppercase tracking-wider font-semibold"
                    >
                      Confirm Set Stock
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Recent Stock Movements */}
            <div className="bg-[#FFFFFF] border border-[#E6DED1] overflow-x-auto">
              <div className="p-4 border-b border-[#E6DED1]">
                <h3 className="font-serif text-xl text-[#44372D]">
                  Recent Stock Movements
                </h3>
              </div>
              <table className="w-full text-xs text-left">
                <thead className="border-b border-[#E6DED1] text-[10px] uppercase tracking-[0.14em] text-[#8B8175]">
                  <tr>
                    <th className="p-3">Time</th>
                    <th className="p-3">Product</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Change</th>
                    <th className="p-3">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DED1]/60">
                  {movements.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-[#8B8175]">
                        No stock movements recorded yet.
                      </td>
                    </tr>
                  ) : (
                    movements.slice(0, 20).map((m) => (
                      <tr key={m.id}>
                        <td className="p-3 text-[#8B8175]">
                          {new Date(m.createdAt).toLocaleString('en-IN')}
                        </td>
                        <td className="p-3 font-medium text-[#44372D]">
                          {m.productName} ({m.size})
                        </td>
                        <td className="p-3 uppercase">{m.movementType}</td>
                        <td className="p-3 font-semibold">
                          {m.previousQuantity} → {m.newQuantity} ({m.quantity > 0 ? `+${m.quantity}` : m.quantity})
                        </td>
                        <td className="p-3 text-[#8B8175]">{m.reason || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <div className="space-y-4">
            <div className="bg-[#FFFFFF] border border-[#E6DED1] p-4 flex flex-wrap items-center gap-3">
              <input
                type="text"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search order # or customer..."
                className="flex-1 min-w-[200px] px-3.5 py-2 border border-[#E6DED1] text-xs"
              />
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="px-3 py-2 border border-[#E6DED1] bg-[#FFFFFF] text-xs"
              >
                <option value="all">All Statuses</option>
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={orderDateFilter}
                onChange={(e) => setOrderDateFilter(e.target.value)}
                className="px-3 py-2 border border-[#E6DED1] bg-[#FFFFFF] text-xs"
              />
            </div>

            <div className="bg-[#FFFFFF] border border-[#E6DED1] overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-[#E6DED1] text-[11px] uppercase tracking-[0.14em] text-[#8B8175]">
                  <tr>
                    <th className="p-4">Order #</th>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Items &amp; Address</th>
                    <th className="p-4">Total</th>
                    <th className="p-4">COD Collection</th>
                    <th className="p-4">Status &amp; Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DED1]/70">
                  {orders
                    .filter((o) => {
                      if (orderStatusFilter !== 'all' && o.orderStatus !== orderStatusFilter)
                        return false;
                      if (
                        orderDateFilter &&
                        !o.createdAt.startsWith(orderDateFilter)
                      )
                        return false;
                      if (
                        orderSearch.trim() &&
                        !o.orderNumber.toLowerCase().includes(orderSearch.toLowerCase()) &&
                        !o.customerName.toLowerCase().includes(orderSearch.toLowerCase())
                      )
                        return false;
                      return true;
                    })
                    .map((o) => (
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
                          {o.cancellationReason && (
                            <div className="text-[11px] text-[#9E3B33] mt-1">
                              Reason: {o.cancellationReason}
                            </div>
                          )}
                        </td>
                        <td className="p-4 whitespace-nowrap font-medium text-[#44372D]">
                          {formatINR(o.totalAmount ?? 0)}
                        </td>
                        <td className="p-4 text-xs whitespace-nowrap space-y-1">
                          <div className="uppercase">{o.paymentMethod}</div>
                          <div className="text-[10px] text-[#8B8175]">
                            {o.paymentStatus === 'paid'
                              ? 'Collected'
                              : 'Pending Collection'}
                          </div>
                          {o.paymentMethod === 'cod' &&
                            o.paymentStatus !== 'paid' &&
                            o.orderStatus !== 'Cancelled' && (
                              <button
                                type="button"
                                onClick={() => handleMarkCodCollected(o.id)}
                                className="inline-flex items-center gap-1 px-2 py-1 border border-[#C3A36B] text-[10px] uppercase tracking-wider text-[#44372D] hover:bg-[#C3A36B]/20"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                Mark Collected
                              </button>
                            )}
                        </td>
                        <td className="p-4 space-y-2">
                          <select
                            value={o.orderStatus}
                            onChange={(e) =>
                              handleStatusChange(o.id, e.target.value as OrderStatus)
                            }
                            className="border border-[#E6DED1] rounded-[6px] px-2.5 py-1.5 text-xs bg-[#F5F1E9]/40 focus:outline-none focus:border-[#C3A36B]"
                          >
                            {ORDER_STATUSES.filter((s) =>
                              isValidStatusTransition(o.orderStatus, s)
                            ).map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                          {isOrderCancellable(o.orderStatus) && (
                            <div>
                              <button
                                type="button"
                                onClick={() => handleAdminCancelOrder(o.id)}
                                className="text-[10px] uppercase tracking-wider text-[#9E3B33] hover:underline"
                              >
                                Cancel &amp; Restore Stock
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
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
