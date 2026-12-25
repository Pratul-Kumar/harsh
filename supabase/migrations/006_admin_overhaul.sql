-- ============================================================================
-- LUMISOLE — Migration 006: Complete Admin Dashboard Overhaul
-- Additive & idempotent: safe to run on existing production databases.
-- Preserves all existing products, variants, orders, and customers.
-- ============================================================================

-- 1. Extend categories with active flag & sort order
ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;

-- 2. Extend products with base SKU and SEO fields
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS sku TEXT,
  ADD COLUMN IF NOT EXISTS seo_title TEXT,
  ADD COLUMN IF NOT EXISTS seo_description TEXT,
  ADD COLUMN IF NOT EXISTS seo_keywords TEXT;

-- 3. Allow distinct Colour + Size variant inventory records per product
UPDATE public.product_variants pv
SET colour = COALESCE(pv.colour, p.color, 'Default')
FROM public.products p
WHERE pv.product_id = p.id AND pv.colour IS NULL;

ALTER TABLE public.product_variants
  ALTER COLUMN colour SET DEFAULT 'Default';

ALTER TABLE public.product_variants
  DROP CONSTRAINT IF EXISTS product_variants_product_id_size_key;

CREATE UNIQUE INDEX IF NOT EXISTS idx_product_variants_product_colour_size
  ON public.product_variants(product_id, COALESCE(colour, 'Default'), size);

-- 4. Extend coupons with usage limits & counters
ALTER TABLE public.coupons
  ADD COLUMN IF NOT EXISTS max_uses INTEGER CHECK (max_uses IS NULL OR max_uses > 0),
  ADD COLUMN IF NOT EXISTS used_count INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0);

-- 5. Product Reviews table for moderation
CREATE TABLE IF NOT EXISTS public.product_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  product_name TEXT NOT NULL,
  customer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title TEXT,
  comment TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'hidden', 'archived')),
  moderated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  moderated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_reviews_product_id ON public.product_reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_product_reviews_status ON public.product_reviews(status);

ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read approved reviews" ON public.product_reviews;
CREATE POLICY "Public read approved reviews"
  ON public.product_reviews
  FOR SELECT
  USING (status = 'approved' OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage reviews" ON public.product_reviews;
CREATE POLICY "Admins manage reviews"
  ON public.product_reviews
  FOR ALL
  USING (public.is_admin());

-- 6. Store & Homepage Settings key-value table
CREATE TABLE IF NOT EXISTS public.store_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read storefront settings" ON public.store_settings;
CREATE POLICY "Public read storefront settings"
  ON public.store_settings
  FOR SELECT
  USING (key IN ('homepage', 'store_public') OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage store settings" ON public.store_settings;
CREATE POLICY "Admins manage store settings"
  ON public.store_settings
  FOR ALL
  USING (public.is_admin());
