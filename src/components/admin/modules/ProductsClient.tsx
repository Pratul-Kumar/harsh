'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Plus,
  Search,
  Edit3,
  Layers,
  Boxes,
  Eye,
  Upload,
  X,
  Star,
  Trash2,
  Power,
} from 'lucide-react';
import { formatINR } from '@/lib/utils/format';
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminFeedbackBanner,
  AdminModal,
  AdminPageHeader,
} from '@/components/admin/ui/AdminPrimitives';
import type { CategorySlug, GenderSlug, Product } from '@/types/ecommerce';

interface VariantDraft {
  id?: string;
  colour: string;
  size: string;
  sku: string;
  stock: number;
  isActive: boolean;
}

interface ProductsClientProps {
  initialProducts: Product[];
}

const DEFAULT_SHOE_SIZES = ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'];
const DEFAULT_SLIPPER_SIZES = ['UK 5', 'UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10'];

export const ProductsClient: React.FC<ProductsClientProps> = ({ initialProducts }) => {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);

  // Filters, search, sort, pagination & bulk selection
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'shoes' | 'slippers'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'draft' | 'archived'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc' | 'stock_asc'>('newest');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Unified Add / Edit Product Modal State (9 Sections)
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [form, setForm] = useState({
    name: '',
    sku: '',
    category: 'shoes' as CategorySlug,
    gender: 'unisex' as GenderSlug,
    subcategory: 'Formal Shoes',
    description: '',
    price: '5490',
    originalPrice: '6490',
    colorHex: '#44372D',
    isNewArrival: true,
    isBestseller: false,
    seoTitle: '',
    seoDescription: '',
    seoKeywords: '',
    status: 'active' as 'active' | 'draft' | 'archived',
  });
  const [colours, setColours] = useState<string[]>(['Dark Espresso']);
  const [newColourInput, setNewColourInput] = useState('');
  const [sizes, setSizes] = useState<string[]>(['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10']);
  const [newSizeInput, setNewSizeInput] = useState('');
  const [variants, setVariants] = useState<VariantDraft[]>([]);
  const [syncVariantsOnEdit, setSyncVariantsOnEdit] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (q) {
        const hitName = p.name.toLowerCase().includes(q);
        const hitSku = (p.sku || '').toLowerCase().includes(q) || p.variants.some((v) => v.sku.toLowerCase().includes(q));
        if (!hitName && !hitSku) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price_desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'stock_asc') {
      return [...list].sort(
        (a, b) =>
          a.variants.reduce((s, v) => s + v.stock, 0) -
          b.variants.reduce((s, v) => s + v.stock, 0)
      );
    }
    return list;
  }, [products, search, categoryFilter, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pagedProducts = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      name: '',
      sku: '',
      category: 'shoes',
      gender: 'unisex',
      subcategory: 'Formal Shoes',
      description: 'Handcrafted silhouette designed for refined everyday comfort.',
      price: '5490',
      originalPrice: '6490',
      colorHex: '#44372D',
      isNewArrival: true,
      isBestseller: false,
      seoTitle: '',
      seoDescription: '',
      seoKeywords: '',
      status: 'active',
    });
    setColours(['Dark Espresso']);
    setSizes(['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10']);
    setVariants(
      ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10'].map((sz) => ({
        colour: 'Dark Espresso',
        size: sz,
        sku: `LS-DRK-${sz.replace(/\s+/g, '')}`,
        stock: 10,
        isActive: true,
      }))
    );
    setImages([]);
    setSyncVariantsOnEdit(true);
    setModalOpen(true);
  };

  const openEditModal = (p: Product, focusVariants = false) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      sku: p.sku || p.variants[0]?.sku?.split('-').slice(0, 2).join('-') || '',
      category: p.category,
      gender: p.gender,
      subcategory: p.subcategory,
      description: p.description,
      price: String(p.price),
      originalPrice: String(p.originalPrice ?? p.price),
      colorHex: p.colorHex || '#44372D',
      isNewArrival: p.isNewArrival,
      isBestseller: p.isBestseller,
      seoTitle: p.seoTitle || '',
      seoDescription: p.seoDescription || '',
      seoKeywords: p.seoKeywords || '',
      status: p.status,
    });
    const prodColours = Array.from(
      new Set([p.color, ...p.variants.map((v) => v.colour || p.color)].filter(Boolean))
    );
    const prodSizes = Array.from(new Set(p.variants.map((v) => v.size)));
    setColours(prodColours.length > 0 ? prodColours : [p.color]);
    setSizes(prodSizes.length > 0 ? prodSizes : DEFAULT_SHOE_SIZES.slice(0, 5));
    setVariants(
      p.variants.map((v) => ({
        id: v.id,
        colour: v.colour || p.color,
        size: v.size,
        sku: v.sku,
        stock: v.stock,
        isActive: v.isActive !== false,
      }))
    );
    setImages([...p.images]);
    setSyncVariantsOnEdit(focusVariants);
    setModalOpen(true);
  };

  const generateMatrix = () => {
    const skuBase = (form.sku || form.name || 'LUM')
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 6)
      .toUpperCase();
    const existingMap = new Map(variants.map((v) => [`${v.colour}::${v.size}`, v]));
    const next: VariantDraft[] = [];
    for (const c of colours) {
      const colCode = c.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase() || 'CLR';
      for (const s of sizes) {
        const key = `${c}::${s}`;
        const prev = existingMap.get(key);
        if (prev) {
          next.push(prev);
        } else {
          next.push({
            colour: c,
            size: s,
            sku: `${skuBase}-${colCode}-${s.replace(/\s+/g, '')}`,
            stock: 10,
            isActive: true,
          });
        }
      }
    }
    setVariants(next);
    setSyncVariantsOnEdit(true);
  };

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append('file', file);
        const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
        const data = await res.json();
        if (!res.ok || !data.url) {
          setFeedback({ text: data.error || `Upload failed for ${file.name}`, isError: true });
          continue;
        }
        setImages((prev) => [...prev, data.url]);
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const price = Number(form.price);
    const originalPrice = Number(form.originalPrice || form.price);
    if (!Number.isFinite(price) || price < 100) {
      setFeedback({ text: 'Selling price must be at least ₹100.', isError: true });
      return;
    }
    if (variants.length === 0) {
      setFeedback({ text: 'At least one size/colour variant is required.', isError: true });
      return;
    }

    setSaving(true);
    try {
      if (!editingId) {
        const res = await fetch('/api/admin/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: form.name,
            sku: form.sku || undefined,
            category: form.category,
            gender: form.gender,
            subcategory: form.subcategory,
            description: form.description,
            price,
            originalPrice,
            color: colours[0] || 'Dark Espresso',
            colorHex: form.colorHex,
            images: images.length > 0 ? images : undefined,
            status: form.status,
            isNewArrival: form.isNewArrival,
            isBestseller: form.isBestseller,
            seoTitle: form.seoTitle || undefined,
            seoDescription: form.seoDescription || undefined,
            seoKeywords: form.seoKeywords || undefined,
            variants,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.product) {
          setFeedback({ text: data.error || 'Unable to create product.', isError: true });
          return;
        }
        setProducts((prev) => [data.product, ...prev]);
        setModalOpen(false);
        setFeedback({ text: `Created product "${data.product.name}".` });
      } else {
        const res = await fetch('/api/admin/products', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editingId,
            name: form.name,
            sku: form.sku || undefined,
            category: form.category,
            gender: form.gender,
            subcategory: form.subcategory,
            description: form.description,
            price,
            originalPrice,
            color: colours[0] || 'Dark Espresso',
            colorHex: form.colorHex,
            status: form.status,
            isNewArrival: form.isNewArrival,
            isBestseller: form.isBestseller,
            seoTitle: form.seoTitle || undefined,
            seoDescription: form.seoDescription || undefined,
            seoKeywords: form.seoKeywords || undefined,
            images: images.length > 0 ? images : undefined,
            ...(syncVariantsOnEdit ? { variants } : {}),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setFeedback({ text: data.error || 'Unable to save changes.', isError: true });
          return;
        }
        setProducts((prev) =>
          prev.map((p) =>
            p.id === editingId
              ? {
                  ...p,
                  name: form.name,
                  sku: form.sku || p.sku,
                  category: form.category,
                  gender: form.gender,
                  subcategory: form.subcategory,
                  description: form.description,
                  price,
                  originalPrice,
                  discountPercent:
                    originalPrice > price
                      ? Math.round(((originalPrice - price) / originalPrice) * 100)
                      : 0,
                  color: colours[0] || p.color,
                  colorHex: form.colorHex,
                  status: form.status,
                  isNewArrival: form.isNewArrival,
                  isBestseller: form.isBestseller,
                  images: images.length > 0 ? images : p.images,
                  variants: syncVariantsOnEdit
                    ? variants.map((v) => ({
                        id: v.id,
                        size: v.size,
                        colour: v.colour,
                        sku: v.sku,
                        stock: v.stock,
                        isActive: v.isActive,
                      }))
                    : p.variants,
                }
              : p
          )
        );
        setModalOpen(false);
        setFeedback({ text: `Saved updates for "${form.name}".` });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (p: Product) => {
    const nextStatus = p.status === 'active' ? 'draft' : 'active';
    const res = await fetch('/api/admin/products', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: p.id, status: nextStatus }),
    });
    if (res.ok) {
      setProducts((prev) =>
        prev.map((item) => (item.id === p.id ? { ...item, status: nextStatus } : item))
      );
      setFeedback({ text: `Updated "${p.name}" status to ${nextStatus}.` });
    }
  };

  const handleArchiveOrDelete = async (p: Product) => {
    const res = await fetch(`/api/admin/products?id=${encodeURIComponent(p.id)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ text: data.error || 'Unable to remove product.', isError: true });
      return;
    }
    if (data.archived) {
      setProducts((prev) =>
        prev.map((item) => (item.id === p.id ? { ...item, status: 'archived' } : item))
      );
      setFeedback({
        text: `Archived "${p.name}" (preserved historical order references).`,
      });
    } else {
      setProducts((prev) => prev.filter((item) => item.id !== p.id));
      setFeedback({ text: `Removed "${p.name}" from catalogue.` });
    }
  };

  const handleBulkStatus = async (nextStatus: 'active' | 'draft' | 'archived') => {
    if (selectedIds.length === 0) return;
    const res = await fetch('/api/admin/products', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bulkIds: selectedIds, status: nextStatus }),
    });
    if (res.ok) {
      setProducts((prev) =>
        prev.map((p) => (selectedIds.includes(p.id) ? { ...p, status: nextStatus } : p))
      );
      setFeedback({
        text: `Updated ${selectedIds.length} selected products to ${nextStatus}.`,
      });
      setSelectedIds([]);
    }
  };

  const suggestedSizes =
    form.category === 'slippers' ? DEFAULT_SLIPPER_SIZES : DEFAULT_SHOE_SIZES;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Catalogue Administration"
        title="Products & Variants"
        description="Manage footwear listings, multi-colour and UK size matrices, product photography, and SEO."
        actions={
          <AdminButton variant="primary" onClick={openCreateModal}>
            <Plus className="w-3.5 h-3.5" /> Add Product
          </AdminButton>
        }
      />

      <AdminFeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      {/* Search, Filters & Bulk Bar */}
      <AdminCard className="p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-[210px] flex items-center gap-2 px-3 py-2 border border-[#E6DED1] rounded-[5px]">
            <Search className="w-3.5 h-3.5 text-[#8B8175]" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search product name or SKU..."
              className="w-full text-xs focus:outline-none"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value as 'all' | 'shoes' | 'slippers');
              setPage(1);
            }}
            className="px-3 py-2 border border-[#E6DED1] rounded-[5px] text-xs bg-[#FFFFFF]"
          >
            <option value="all">All Categories</option>
            <option value="shoes">Shoes</option>
            <option value="slippers">Slippers</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | 'active' | 'draft' | 'archived');
              setPage(1);
            }}
            className="px-3 py-2 border border-[#E6DED1] rounded-[5px] text-xs bg-[#FFFFFF]"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-3 py-2 border border-[#E6DED1] rounded-[5px] text-xs bg-[#FFFFFF]"
          >
            <option value="newest">Newest First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="stock_asc">Lowest Stock First</option>
          </select>
        </div>

        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E6DED1] text-xs">
            <span className="font-semibold text-[#44372D]">
              {selectedIds.length} selected:
            </span>
            <AdminButton size="sm" onClick={() => handleBulkStatus('active')}>
              Activate
            </AdminButton>
            <AdminButton size="sm" onClick={() => handleBulkStatus('draft')}>
              Move to Draft
            </AdminButton>
            <AdminButton size="sm" variant="danger" onClick={() => handleBulkStatus('archived')}>
              Archive
            </AdminButton>
          </div>
        )}
      </AdminCard>

      {pagedProducts.length === 0 ? (
        <AdminEmptyState
          icon={<Layers className="w-5 h-5" />}
          title="No Matching Products"
          description="Try clearing your search or status filters, or add a new product to the catalogue."
          action={
            <AdminButton variant="primary" onClick={openCreateModal}>
              Add Product
            </AdminButton>
          }
        />
      ) : (
        <AdminCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#F5F1E9]/60 border-b border-[#E6DED1] text-[10px] uppercase tracking-[0.14em] text-[#8B8175]">
                <tr>
                  <th className="p-3.5 w-8">
                    <input
                      type="checkbox"
                      aria-label="Select all on page"
                      checked={
                        pagedProducts.length > 0 &&
                        pagedProducts.every((p) => selectedIds.includes(p.id))
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedIds(pagedProducts.map((p) => p.id));
                        } else {
                          setSelectedIds([]);
                        }
                      }}
                    />
                  </th>
                  <th className="p-3.5">Product</th>
                  <th className="p-3.5">SKU</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Price / MRP</th>
                  <th className="p-3.5">Colours &amp; Sizes</th>
                  <th className="p-3.5">Total Stock</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DED1]/70">
                {pagedProducts.map((p) => {
                  const totalStock = p.variants.reduce((s, v) => s + v.stock, 0);
                  const prodColours = Array.from(
                    new Set([p.color, ...p.variants.map((v) => v.colour || p.color)])
                  );
                  const prodSizes = Array.from(new Set(p.variants.map((v) => v.size)));
                  const skuDisplay = p.sku || p.variants[0]?.sku || '—';

                  return (
                    <tr key={p.id} className="hover:bg-[#F5F1E9]/35">
                      <td className="p-3.5">
                        <input
                          type="checkbox"
                          aria-label={`Select ${p.name}`}
                          checked={selectedIds.includes(p.id)}
                          onChange={(e) =>
                            setSelectedIds((prev) =>
                              e.target.checked
                                ? [...prev, p.id]
                                : prev.filter((id) => id !== p.id)
                            )
                          }
                        />
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.images[0] || '/images/products/shoe-loafer-espresso.jpg'}
                            alt={p.name}
                            className="w-11 h-12 object-cover rounded-[4px] border border-[#E6DED1] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#44372D] truncate max-w-[180px]">
                              {p.name}
                            </p>
                            <p className="text-[11px] text-[#8B8175]">{p.subcategory}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-3.5 font-mono text-[11px] text-[#8B8175]">
                        {skuDisplay}
                      </td>
                      <td className="p-3.5 uppercase text-[11px] text-[#44372D]">
                        {p.category} · {p.gender}
                      </td>
                      <td className="p-3.5 whitespace-nowrap">
                        <div className="font-semibold text-[#44372D]">
                          {formatINR(p.price)}
                        </div>
                        {p.originalPrice && p.originalPrice > p.price && (
                          <div className="text-[10px] text-[#8B8175] line-through">
                            {formatINR(p.originalPrice)}
                          </div>
                        )}
                      </td>
                      <td className="p-3.5">
                        <div className="text-[#44372D]">{prodColours.join(', ')}</div>
                        <div className="text-[10px] text-[#8B8175]">
                          {prodSizes.length > 0 ? prodSizes.join(', ') : 'No sizes'}
                        </div>
                      </td>
                      <td className="p-3.5 font-semibold text-[#44372D] whitespace-nowrap">
                        {totalStock} units
                      </td>
                      <td className="p-3.5">
                        <AdminBadge
                          variant={
                            p.status === 'active'
                              ? 'gold'
                              : p.status === 'archived'
                              ? 'danger'
                              : 'default'
                          }
                        >
                          {p.status}
                        </AdminBadge>
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            href={`/product/${p.slug}`}
                            target="_blank"
                            title="View Product"
                            className="p-1.5 border border-[#E6DED1] rounded-[4px] text-[#44372D] hover:border-[#C3A36B]"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            title="Edit Product"
                            onClick={() => openEditModal(p, false)}
                            className="p-1.5 border border-[#E6DED1] rounded-[4px] text-[#44372D] hover:border-[#C3A36B]"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Manage Variants"
                            onClick={() => openEditModal(p, true)}
                            className="p-1.5 border border-[#E6DED1] rounded-[4px] text-[#44372D] hover:border-[#C3A36B]"
                          >
                            <Layers className="w-3.5 h-3.5" />
                          </button>
                          <Link
                            href={`/admin/inventory?q=${encodeURIComponent(p.name)}`}
                            title="Manage Stock"
                            className="p-1.5 border border-[#E6DED1] rounded-[4px] text-[#44372D] hover:border-[#C3A36B]"
                          >
                            <Boxes className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            title={p.status === 'active' ? 'Deactivate' : 'Activate'}
                            onClick={() => handleToggleStatus(p)}
                            className="p-1.5 border border-[#E6DED1] rounded-[4px] text-[#44372D] hover:border-[#C3A36B]"
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Archive / Delete"
                            onClick={() => handleArchiveOrDelete(p)}
                            className="p-1.5 border border-[#E6DED1] rounded-[4px] text-[#9E3B33] hover:border-[#9E3B33]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="px-4 py-3 border-t border-[#E6DED1] flex items-center justify-between text-xs text-[#8B8175]">
            <span>
              Showing {pagedProducts.length} of {filtered.length} products
            </span>
            <div className="flex items-center gap-2">
              <AdminButton
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </AdminButton>
              <span>
                Page {page} / {totalPages}
              </span>
              <AdminButton
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </AdminButton>
            </div>
          </div>
        </AdminCard>
      )}

      {/* 9-Section Add / Edit Product & Variant Matrix Modal */}
      <AdminModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        eyebrow={editingId ? 'Edit Product' : 'New Footwear Listing'}
        title={editingId ? form.name || 'Update Product' : 'Create Product'}
        maxWidth="max-w-4xl"
      >
        <form onSubmit={handleSaveProduct} className="space-y-6 text-xs">
          {/* Section 1: Basic Information */}
          <section className="space-y-3">
            <h3 className="text-[10px] uppercase tracking-[0.2em] text-[#C3A36B] font-semibold border-b border-[#E6DED1] pb-1.5">
              1. Basic Information
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  Base SKU
                </label>
                <input
                  type="text"
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                  placeholder="LS-LOAFER-01"
                  className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  Category *
                </label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value as CategorySlug })
                  }
                  className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px] bg-[#FFFFFF]"
                >
                  <option value="shoes">Shoes</option>
                  <option value="slippers">Slippers</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  Gender *
                </label>
                <select
                  value={form.gender}
                  onChange={(e) =>
                    setForm({ ...form, gender: e.target.value as GenderSlug })
                  }
                  className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px] bg-[#FFFFFF]"
                >
                  <option value="unisex">Unisex</option>
                  <option value="men">Men</option>
                  <option value="women">Women</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  Subcategory *
                </label>
                <input
                  type="text"
                  required
                  value={form.subcategory}
                  onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  Description *
                </label>
                <textarea
                  rows={2}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
                />
              </div>
            </div>
          </section>

          {/* Section 2: Pricing */}
          <section className="space-y-3">
            <h3 className="text-[10px] uppercase tracking-[0.2em] text-[#C3A36B] font-semibold border-b border-[#E6DED1] pb-1.5">
              2. Pricing
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  Selling Price (INR) *
                </label>
                <input
                  type="number"
                  required
                  min={100}
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  MRP / Original Price (INR)
                </label>
                <input
                  type="number"
                  min={100}
                  value={form.originalPrice}
                  onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
                />
              </div>
              <div className="flex items-end pb-2 text-[#8B8175]">
                Calculated Discount:{' '}
                <strong className="ml-1 text-[#44372D]">
                  {Number(form.originalPrice) > Number(form.price)
                    ? `${Math.round(
                        ((Number(form.originalPrice) - Number(form.price)) /
                          Number(form.originalPrice)) *
                          100
                      )}%`
                    : '0%'}
                </strong>
              </div>
            </div>
          </section>

          {/* Section 3 & 4: Colours & Sizes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <section className="space-y-3">
              <h3 className="text-[10px] uppercase tracking-[0.2em] text-[#C3A36B] font-semibold border-b border-[#E6DED1] pb-1.5">
                3. Product Colours
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {colours.map((c) => (
                  <span
                    key={c}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#F5F1E9] border border-[#E6DED1] rounded-[4px]"
                  >
                    {c}
                    {colours.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setColours((prev) => prev.filter((x) => x !== c))}
                        aria-label={`Remove ${c}`}
                      >
                        <X className="w-3 h-3 text-[#8B8175]" />
                      </button>
                    )}
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newColourInput}
                  onChange={(e) => setNewColourInput(e.target.value)}
                  placeholder="Add colour (e.g. Black, Brown)"
                  className="flex-1 px-3 py-1.5 border border-[#E6DED1] rounded-[5px]"
                />
                <input
                  type="color"
                  value={form.colorHex}
                  onChange={(e) => setForm({ ...form, colorHex: e.target.value })}
                  aria-label="Primary colour swatch"
                  className="w-9 h-8 border border-[#E6DED1] rounded-[4px] p-0.5"
                />
                <AdminButton
                  type="button"
                  size="sm"
                  onClick={() => {
                    const val = newColourInput.trim();
                    if (val && !colours.includes(val)) {
                      setColours((prev) => [...prev, val]);
                      setNewColourInput('');
                    }
                  }}
                >
                  Add
                </AdminButton>
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="text-[10px] uppercase tracking-[0.2em] text-[#C3A36B] font-semibold border-b border-[#E6DED1] pb-1.5">
                4. Product Sizes
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {suggestedSizes.map((sz) => {
                  const active = sizes.includes(sz);
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() =>
                        setSizes((prev) =>
                          active ? prev.filter((x) => x !== sz) : [...prev, sz]
                        )
                      }
                      className={`px-2.5 py-1 rounded-[4px] border text-[11px] ${
                        active
                          ? 'bg-[#44372D] text-[#F5F1E9] border-[#44372D]'
                          : 'bg-[#FFFFFF] text-[#44372D] border-[#E6DED1]'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSizeInput}
                  onChange={(e) => setNewSizeInput(e.target.value)}
                  placeholder="Custom size (e.g. UK 12)"
                  className="flex-1 px-3 py-1.5 border border-[#E6DED1] rounded-[5px]"
                />
                <AdminButton
                  type="button"
                  size="sm"
                  onClick={() => {
                    const val = newSizeInput.trim();
                    if (val && !sizes.includes(val)) {
                      setSizes((prev) => [...prev, val]);
                      setNewSizeInput('');
                    }
                  }}
                >
                  Add Size
                </AdminButton>
              </div>
            </section>
          </div>

          {/* Section 5: Variant Matrix & Inventory */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6DED1] pb-1.5">
              <h3 className="text-[10px] uppercase tracking-[0.2em] text-[#C3A36B] font-semibold">
                5. Colour × Size Variants &amp; Inventory ({variants.length})
              </h3>
              <AdminButton type="button" size="sm" variant="gold" onClick={generateMatrix}>
                Generate / Sync Variant Matrix
              </AdminButton>
            </div>
            {editingId && !syncVariantsOnEdit && (
              <p className="text-[11px] text-[#8B8175]">
                Editing product metadata preserves existing variant stock automatically. Click
                &ldquo;Generate / Sync Variant Matrix&rdquo; or edit a row below only if you want
                to modify variants.
              </p>
            )}
            <div className="max-h-52 overflow-y-auto border border-[#E6DED1] rounded-[5px]">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-[#F5F1E9] border-b border-[#E6DED1] text-[#8B8175] uppercase">
                  <tr>
                    <th className="p-2.5">Colour</th>
                    <th className="p-2.5">Size</th>
                    <th className="p-2.5">Variant SKU</th>
                    <th className="p-2.5">Stock</th>
                    <th className="p-2.5">Active</th>
                    <th className="p-2.5"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DED1]/60">
                  {variants.map((v, idx) => (
                    <tr key={`${v.colour}-${v.size}-${idx}`}>
                      <td className="p-2">{v.colour}</td>
                      <td className="p-2 font-medium">{v.size}</td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={v.sku}
                          onChange={(e) => {
                            setSyncVariantsOnEdit(true);
                            setVariants((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, sku: e.target.value } : row
                              )
                            );
                          }}
                          className="w-32 px-2 py-1 border border-[#E6DED1] rounded-[4px] font-mono"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          min={0}
                          value={v.stock}
                          disabled={Boolean(v.id)}
                          title={
                            v.id
                              ? 'Use Inventory page to adjust live stock with audit trail'
                              : 'Initial stock'
                          }
                          onChange={(e) => {
                            setSyncVariantsOnEdit(true);
                            setVariants((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, stock: Number(e.target.value) } : row
                              )
                            );
                          }}
                          className="w-16 px-2 py-1 border border-[#E6DED1] rounded-[4px] disabled:bg-[#F5F1E9]"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="checkbox"
                          checked={v.isActive}
                          onChange={(e) => {
                            setSyncVariantsOnEdit(true);
                            setVariants((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, isActive: e.target.checked } : row
                              )
                            );
                          }}
                        />
                      </td>
                      <td className="p-2 text-right">
                        {variants.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              setSyncVariantsOnEdit(true);
                              setVariants((prev) => prev.filter((_, i) => i !== idx));
                            }}
                            aria-label="Remove variant"
                            className="text-[#9E3B33]"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Section 6: Product Images */}
          <section className="space-y-3">
            <h3 className="text-[10px] uppercase tracking-[0.2em] text-[#C3A36B] font-semibold border-b border-[#E6DED1] pb-1.5">
              6. Product Images
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                multiple
                className="hidden"
                onChange={(e) => handleUpload(e.target.files)}
              />
              <AdminButton
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Uploading...' : 'Upload Image(s)'}
              </AdminButton>
              <input
                type="text"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="Or paste image URL..."
                className="flex-1 min-w-[200px] px-3 py-2 border border-[#E6DED1] rounded-[5px]"
              />
              <AdminButton
                type="button"
                onClick={() => {
                  const val = imageUrlInput.trim();
                  if (val) {
                    setImages((prev) => [...prev, val]);
                    setImageUrlInput('');
                  }
                }}
              >
                Add URL
              </AdminButton>
            </div>
            {images.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {images.map((src, idx) => (
                  <div
                    key={`${idx}-${src.slice(0, 20)}`}
                    className="relative w-20 h-24 border border-[#E6DED1] rounded-[5px] overflow-hidden"
                  >
                    <img src={src} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
                    {idx > 0 && (
                      <button
                        type="button"
                        title="Set as primary"
                        onClick={() =>
                          setImages([src, ...images.filter((_, i) => i !== idx)])
                        }
                        className="absolute bottom-1 left-1 p-1 bg-[#FFFFFF]/90 rounded"
                      >
                        <Star className="w-3 h-3 text-[#C3A36B]" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1 right-1 p-0.5 bg-[#44372D] text-[#FFFFFF] rounded"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Section 7, 8 & 9: Merchandising, SEO & Publishing */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <section className="space-y-3">
              <h3 className="text-[10px] uppercase tracking-[0.2em] text-[#C3A36B] font-semibold border-b border-[#E6DED1] pb-1.5">
                7. Additional Information &amp; 9. Publishing
              </h3>
              <div className="flex flex-wrap gap-4">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isNewArrival}
                    onChange={(e) => setForm({ ...form, isNewArrival: e.target.checked })}
                  />
                  New Arrival
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isBestseller}
                    onChange={(e) => setForm({ ...form, isBestseller: e.target.checked })}
                  />
                  Bestseller
                </label>
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  Publishing Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as typeof form.status })
                  }
                  className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px] bg-[#FFFFFF]"
                >
                  <option value="active">Active (Visible in Storefront)</option>
                  <option value="draft">Draft (Hidden)</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="text-[10px] uppercase tracking-[0.2em] text-[#C3A36B] font-semibold border-b border-[#E6DED1] pb-1.5">
                8. SEO Metadata
              </h3>
              <input
                type="text"
                value={form.seoTitle}
                onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                placeholder="SEO Meta Title"
                className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
              />
              <input
                type="text"
                value={form.seoDescription}
                onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
                placeholder="SEO Meta Description"
                className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
              />
            </section>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E6DED1]">
            <AdminButton type="button" onClick={() => setModalOpen(false)}>
              Cancel
            </AdminButton>
            <AdminButton type="submit" variant="primary" disabled={saving || uploading}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Product'}
            </AdminButton>
          </div>
        </form>
      </AdminModal>
    </div>
  );
};
