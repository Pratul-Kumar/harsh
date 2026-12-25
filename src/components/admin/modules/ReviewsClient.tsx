'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { MessageSquareQuote, Star } from 'lucide-react';
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminFeedbackBanner,
  AdminPageHeader,
} from '@/components/admin/ui/AdminPrimitives';

interface ReviewRow {
  id: string;
  product_name: string;
  customer_name: string;
  rating: number;
  title?: string;
  comment: string;
  status: 'pending' | 'approved' | 'hidden' | 'archived';
  created_at: string;
}

export const ReviewsClient: React.FC = () => {
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [tableMissing, setTableMissing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/reviews', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok) {
        setReviews(data.reviews ?? []);
        setTableMissing(Boolean(data.tableMissing));
      } else {
        setFeedback({ text: data.error || 'Failed to load reviews.', isError: true });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const moderate = async (id: string, status: ReviewRow['status']) => {
    const res = await fetch('/api/admin/reviews', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
      setFeedback({ text: `Review marked as ${status}.` });
    } else {
      setFeedback({ text: 'Unable to update review.', isError: true });
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Customer Feedback"
        title="Reviews Moderation"
        description="Approve, hide, or archive verified customer reviews while preserving original submissions."
      />
      <AdminFeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      {tableMissing && (
        <AdminCard className="p-4 border-[#C3A36B] text-xs text-[#44372D]">
          Note: Run <code>supabase/migrations/006_admin_overhaul.sql</code> in Supabase SQL
          Editor to enable the <code>product_reviews</code> table.
        </AdminCard>
      )}

      {loading ? (
        <AdminCard className="p-8 text-center text-xs text-[#8B8175]">
          Loading reviews...
        </AdminCard>
      ) : reviews.length === 0 ? (
        <AdminEmptyState
          icon={<MessageSquareQuote className="w-5 h-5" />}
          title="No Customer Reviews Yet"
          description="Submitted customer reviews will appear here for moderation."
        />
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <AdminCard key={r.id} className="p-5 flex flex-col sm:flex-row justify-between gap-4">
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-[#44372D]">{r.product_name}</span>
                  <span className="inline-flex items-center gap-0.5 text-[#C3A36B]">
                    {Array.from({ length: r.rating }).map((_, i) => (
                      <Star key={i} className="w-3 h-3 fill-current" />
                    ))}
                  </span>
                  <AdminBadge variant={r.status === 'approved' ? 'gold' : 'default'}>
                    {r.status}
                  </AdminBadge>
                </div>
                {r.title && <p className="font-medium text-[#44372D]">{r.title}</p>}
                <p className="text-[#8B8175]">{r.comment}</p>
                <p className="text-[11px] text-[#8B8175]">
                  By {r.customer_name} · {new Date(r.created_at).toLocaleDateString('en-IN')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <AdminButton size="sm" variant="primary" onClick={() => moderate(r.id, 'approved')}>
                  Approve
                </AdminButton>
                <AdminButton size="sm" onClick={() => moderate(r.id, 'hidden')}>
                  Hide
                </AdminButton>
                <AdminButton size="sm" variant="danger" onClick={() => moderate(r.id, 'archived')}>
                  Archive
                </AdminButton>
              </div>
            </AdminCard>
          ))}
        </div>
      )}
    </div>
  );
};
