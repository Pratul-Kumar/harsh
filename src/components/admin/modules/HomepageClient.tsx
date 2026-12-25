'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import {
  AdminButton,
  AdminCard,
  AdminFeedbackBanner,
  AdminPageHeader,
} from '@/components/admin/ui/AdminPrimitives';

export const HomepageClient: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [tableMissing, setTableMissing] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);
  const [form, setForm] = useState({
    announcementText: '',
    heroEyebrow: '',
    heroHeadline: '',
    heroSubheadline: '',
    heroImage: '',
    storyHeadline: '',
    editorialHeadline: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/settings?scope=homepage', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.settings) {
        setForm(data.settings);
        setTableMissing(Boolean(data.tableMissing));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scope: 'homepage', settings: form }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ text: data.error || 'Unable to save homepage settings.', isError: true });
        return;
      }
      setFeedback({ text: 'Homepage configuration saved and storefront cache invalidated.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Editorial Storefront"
        title="Homepage Management"
        description="Manage announcement strip, hero banner headline, editorial copy, and campaign photography."
      />
      <AdminFeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      {tableMissing && (
        <AdminCard className="p-4 border-[#C3A36B] text-xs text-[#44372D]">
          Run <code>supabase/migrations/006_admin_overhaul.sql</code> in Supabase SQL Editor to
          enable persistent <code>store_settings</code> updates.
        </AdminCard>
      )}

      {loading ? (
        <AdminCard className="p-8 text-center text-xs text-[#8B8175]">
          Loading homepage configuration...
        </AdminCard>
      ) : (
        <AdminCard className="p-6">
          <form onSubmit={handleSave} className="space-y-4 text-xs">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                Announcement Bar Text
              </label>
              <input
                type="text"
                value={form.announcementText}
                onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
                className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  Hero Eyebrow
                </label>
                <input
                  type="text"
                  value={form.heroEyebrow}
                  onChange={(e) => setForm({ ...form, heroEyebrow: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  Hero Headline
                </label>
                <input
                  type="text"
                  value={form.heroHeadline}
                  onChange={(e) => setForm({ ...form, heroHeadline: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                Hero Subheadline
              </label>
              <textarea
                rows={2}
                value={form.heroSubheadline}
                onChange={(e) => setForm({ ...form, heroSubheadline: e.target.value })}
                className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                Hero Image Path / URL
              </label>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={form.heroImage}
                  onChange={(e) => setForm({ ...form, heroImage: e.target.value })}
                  className="flex-1 min-w-[200px] px-3 py-2 border border-[#E6DED1] rounded-[5px]"
                />
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploading(true);
                    try {
                      const fd = new FormData();
                      fd.append('file', file);
                      const res = await fetch('/api/admin/upload', {
                        method: 'POST',
                        body: fd,
                      });
                      const data = await res.json();
                      if (res.ok && data.url) {
                        setForm((prev) => ({ ...prev, heroImage: data.url }));
                        setFeedback({ text: 'Hero banner uploaded. Click Save to publish.' });
                      } else {
                        setFeedback({ text: data.error || 'Upload failed.', isError: true });
                      }
                    } finally {
                      setUploading(false);
                    }
                  }}
                />
                <AdminButton
                  type="button"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? 'Uploading...' : 'Upload Banner'}
                </AdminButton>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  Brand Story Headline
                </label>
                <input
                  type="text"
                  value={form.storyHeadline}
                  onChange={(e) => setForm({ ...form, storyHeadline: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8175] mb-1">
                  Editorial Campaign Headline
                </label>
                <input
                  type="text"
                  value={form.editorialHeadline}
                  onChange={(e) => setForm({ ...form, editorialHeadline: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E6DED1] rounded-[5px]"
                />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <AdminButton type="submit" variant="primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Homepage Configuration'}
              </AdminButton>
            </div>
          </form>
        </AdminCard>
      )}
    </div>
  );
};
