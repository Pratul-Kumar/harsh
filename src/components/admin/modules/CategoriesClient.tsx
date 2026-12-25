'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { FolderTree, Plus } from 'lucide-react';
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminFeedbackBanner,
  AdminModal,
  AdminPageHeader,
} from '@/components/admin/ui/AdminPrimitives';

interface CategoryRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  isActive: boolean;
  sortOrder: number;
  productCount: number;
}

export const CategoriesClient: React.FC = () => {
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    slug: '',
    description: '',
    imageUrl: '',
    isActive: true,
    sortOrder: '0',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/categories', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok) setCategories(data.categories ?? []);
      else setFeedback({ text: data.error || 'Failed to load categories.', isError: true });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = editingId ? 'PATCH' : 'POST';
    const res = await fetch('/api/admin/categories', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...(editingId ? { id: editingId } : {}),
        name: form.name,
        slug: form.slug,
        description: form.description,
        imageUrl: form.imageUrl,
        isActive: form.isActive,
        sortOrder: Number(form.sortOrder) || 0,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ text: data.error || 'Unable to save category.', isError: true });
      return;
    }
    setModalOpen(false);
    setFeedback({ text: editingId ? 'Category updated.' : 'Category created.' });
    await load();
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Taxonomy & Merchandising"
        title="Categories"
        description="Organize footwear collections, category imagery, active visibility, and live product counts."
        actions={
          <AdminButton
            variant="primary"
            onClick={() => {
              setEditingId(null);
              setForm({
                name: '',
                slug: '',
                description: '',
                imageUrl: '',
                isActive: true,
                sortOrder: '0',
              });
              setModalOpen(true);
            }}
          >
            <Plus className="w-3.5 h-3.5" /> Add Category
          </AdminButton>
        }
      />
      <AdminFeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      {loading ? (
        <AdminCard className="p-8 text-center text-xs text-[#8B8175]">
          Loading categories...
        </AdminCard>
      ) : categories.length === 0 ? (
        <AdminEmptyState
          icon={<FolderTree className="w-5 h-5" />}
          title="No Categories Yet"
          description="Create your primary footwear categories (Shoes, Slippers, Loafers) to organize the catalogue."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((cat) => (
            <AdminCard key={cat.id} className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  {cat.imageUrl && (
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      className="w-12 h-12 object-cover rounded-[4px] border border-[#E6DED1]"
                    />
                  )}
                  <div>
                    <h3 className="font-serif text-xl text-[#44372D]">{cat.name}</h3>
                    <p className="text-[11px] font-mono text-[#8B8175]">/{cat.slug}</p>
                  </div>
                </div>
                <AdminBadge variant={cat.isActive ? 'gold' : 'default'}>
                  {cat.isActive ? 'Active' : 'Inactive'}
                </AdminBadge>
              </div>
              <p className="text-xs text-[#8B8175] line-clamp-2">
                {cat.description || 'No description added.'}
              </p>
              <div className="flex items-center justify-between pt-2 border-t border-[#E6DED1] text-xs">
                <span className="font-medium text-[#44372D]">
                  {cat.productCount} products
                </span>
                <AdminButton
                  size="sm"
                  onClick={() => {
                    setEditingId(cat.id);
                    setForm({
                      name: cat.name,
                      slug: cat.slug,
                      description: cat.description,
                      imageUrl: cat.imageUrl,
                      isActive: cat.isActive,
                      sortOrder: String(cat.sortOrder),
                    });
                    setModalOpen(true);
                  }}
                >
                  Edit
                </AdminButton>
              </div>
            </AdminCard>
          ))}
        </div>
      )}

      <AdminModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        eyebrow="Category Configuration"
        title={editingId ? 'Edit Category' : 'Add Category'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
              Category Name *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
            />
          </div>
          {!editingId && (
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                Slug *
              </label>
              <input
                type="text"
                required
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })}
                placeholder="e.g. loafers"
                className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
              />
            </div>
          )}
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
              Image URL
            </label>
            <input
              type="text"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              placeholder="/images/campaigns/category-shoes.jpg"
              className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
            />
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />
            Active in Storefront
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <AdminButton type="button" onClick={() => setModalOpen(false)}>
              Cancel
            </AdminButton>
            <AdminButton type="submit" variant="primary">
              Save Category
            </AdminButton>
          </div>
        </form>
      </AdminModal>
    </div>
  );
};
