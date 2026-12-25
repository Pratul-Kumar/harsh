-- ============================================================================
-- LUMISOLE — Migration 005: Dynamic Inventory, COD Payment Status & Cancellation
-- Additive & idempotent: safe to run on existing production databases.
-- ============================================================================

-- 1. Extend product_variants with reservation, low-stock threshold, colour, and active flag
ALTER TABLE public.product_variants
  ADD COLUMN IF NOT EXISTS colour TEXT,
  ADD COLUMN IF NOT EXISTS reserved_quantity INTEGER NOT NULL DEFAULT 0 CHECK (reserved_quantity >= 0),
  ADD COLUMN IF NOT EXISTS low_stock_threshold INTEGER NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE public.product_variants
  DROP CONSTRAINT IF EXISTS product_variants_reserved_lte_stock;

ALTER TABLE public.product_variants
  ADD CONSTRAINT product_variants_reserved_lte_stock
  CHECK (reserved_quantity <= stock);

-- 2. Inventory Movements Ledger
CREATE TABLE IF NOT EXISTS public.inventory_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  size TEXT NOT NULL,
  movement_type TEXT NOT NULL CHECK (
    movement_type IN ('restock', 'deduction', 'adjustment', 'cancellation_restore', 'initial')
  ),
  quantity INTEGER NOT NULL,
  previous_quantity INTEGER NOT NULL CHECK (previous_quantity >= 0),
  new_quantity INTEGER NOT NULL CHECK (new_quantity >= 0),
  reference_type TEXT,
  reference_id TEXT,
  reason TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_inventory_movements_variant_id
  ON public.inventory_movements(variant_id);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_created_at
  ON public.inventory_movements(created_at DESC);

-- Prevent duplicate stock deduction or restoration for the same order & variant
CREATE UNIQUE INDEX IF NOT EXISTS idx_inventory_movements_unique_order_ref
  ON public.inventory_movements(variant_id, movement_type, reference_type, reference_id)
  WHERE reference_type IN ('order', 'cancellation') AND reference_id IS NOT NULL;

ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage inventory movements" ON public.inventory_movements;
CREATE POLICY "Admins manage inventory movements"
  ON public.inventory_movements
  FOR ALL
  USING (public.is_admin());

-- 3. Extend orders for COD pending_collection, cancellation metadata, and collection tracking
ALTER TABLE public.orders
  DROP CONSTRAINT IF EXISTS orders_payment_status_check;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_payment_status_check
  CHECK (payment_status IN ('pending', 'pending_collection', 'paid', 'failed', 'refunded'));

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS cancellation_reason TEXT,
  ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cancelled_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS cancelled_by_role TEXT,
  ADD COLUMN IF NOT EXISTS stock_restored BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS cod_collected_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cod_collected_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;

-- 4. Order Status History
CREATE TABLE IF NOT EXISTS public.order_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  changed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  changed_by_email TEXT,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_status_history_order_id
  ON public.order_status_history(order_id, created_at DESC);

ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own order status history" ON public.order_status_history;
CREATE POLICY "Users read own order status history"
  ON public.order_status_history
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "Admins manage order status history" ON public.order_status_history;
CREATE POLICY "Admins manage order status history"
  ON public.order_status_history
  FOR ALL
  USING (public.is_admin());

-- 5. Atomic COD Order Creation + Variant Stock Deduction RPC
CREATE OR REPLACE FUNCTION public.place_cod_order_atomic(
  p_order_number TEXT,
  p_user_id UUID,
  p_customer_name TEXT,
  p_customer_email TEXT,
  p_customer_mobile TEXT,
  p_shipping_address JSONB,
  p_subtotal INTEGER,
  p_shipping_fee INTEGER,
  p_discount_amount INTEGER,
  p_coupon_code TEXT,
  p_total_amount INTEGER,
  p_idempotency_key TEXT,
  p_items JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing_order RECORD;
  v_order_id UUID;
  v_item JSONB;
  v_variant RECORD;
  v_qty INTEGER;
  v_prod_id UUID;
BEGIN
  IF p_idempotency_key IS NOT NULL AND length(trim(p_idempotency_key)) > 0 THEN
    SELECT id, order_number INTO v_existing_order
    FROM public.orders
    WHERE idempotency_key = p_idempotency_key
    LIMIT 1;

    IF FOUND THEN
      RETURN jsonb_build_object('ok', true, 'duplicate', true, 'order_id', v_existing_order.id, 'order_number', v_existing_order.order_number);
    END IF;
  END IF;

  INSERT INTO public.orders (
    order_number,
    user_id,
    customer_name,
    customer_email,
    customer_mobile,
    shipping_address,
    subtotal,
    shipping_fee,
    discount_amount,
    coupon_code,
    total_amount,
    payment_method,
    payment_status,
    order_status,
    idempotency_key
  ) VALUES (
    p_order_number,
    p_user_id,
    p_customer_name,
    p_customer_email,
    p_customer_mobile,
    p_shipping_address,
    p_subtotal,
    p_shipping_fee,
    p_discount_amount,
    p_coupon_code,
    p_total_amount,
    'cod',
    'pending_collection',
    'Pending',
    NULLIF(trim(COALESCE(p_idempotency_key, '')), '')
  )
  RETURNING id INTO v_order_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'quantity')::INTEGER;
    IF v_qty IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Invalid item quantity';
    END IF;

    v_prod_id := NULL;
    BEGIN
      v_prod_id := (v_item->>'product_id')::UUID;
    EXCEPTION WHEN invalid_text_representation THEN
      v_prod_id := NULL;
    END;

    IF v_prod_id IS NOT NULL THEN
      SELECT pv.id, pv.stock, pv.reserved_quantity, p.name AS product_name
      INTO v_variant
      FROM public.product_variants pv
      JOIN public.products p ON p.id = pv.product_id
      WHERE pv.product_id = v_prod_id AND pv.size = (v_item->>'size')
      FOR UPDATE OF pv;

      IF FOUND THEN
        IF (v_variant.stock - v_variant.reserved_quantity) < v_qty THEN
          RAISE EXCEPTION 'Insufficient stock for % (%)', v_variant.product_name, (v_item->>'size');
        END IF;

        UPDATE public.product_variants
        SET stock = stock - v_qty, updated_at = now()
        WHERE id = v_variant.id;

        INSERT INTO public.inventory_movements (
          variant_id, product_id, product_name, size, movement_type,
          quantity, previous_quantity, new_quantity, reference_type, reference_id, reason
        ) VALUES (
          v_variant.id, v_prod_id, v_variant.product_name, (v_item->>'size'), 'deduction',
          -v_qty, v_variant.stock, v_variant.stock - v_qty, 'order', v_order_id::TEXT,
          'COD order placement'
        );
      END IF;
    END IF;

    INSERT INTO public.order_items (
      order_id, product_id, product_name, size, color, unit_price, quantity, image_url
    ) VALUES (
      v_order_id,
      v_prod_id,
      v_item->>'product_name',
      v_item->>'size',
      COALESCE(v_item->>'color', ''),
      (v_item->>'unit_price')::INTEGER,
      v_qty,
      v_item->>'image_url'
    );
  END LOOP;

  INSERT INTO public.order_status_history (order_id, previous_status, new_status, changed_by, changed_by_email, note)
  VALUES (v_order_id, NULL, 'Pending', p_user_id, p_customer_email, 'COD order placed');

  RETURN jsonb_build_object('ok', true, 'duplicate', false, 'order_id', v_order_id, 'order_number', p_order_number);
END;
$$;

-- 6. Atomic Order Cancellation + Exact Variant Stock Restoration RPC
CREATE OR REPLACE FUNCTION public.cancel_order_atomic(
  p_order_id UUID,
  p_actor_id UUID,
  p_actor_email TEXT,
  p_actor_role TEXT,
  p_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order RECORD;
  v_item RECORD;
  v_variant RECORD;
BEGIN
  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'status', 404, 'error', 'Order not found.');
  END IF;

  IF p_actor_role <> 'admin' AND (v_order.user_id IS NULL OR v_order.user_id <> p_actor_id) THEN
    RETURN jsonb_build_object('ok', false, 'status', 403, 'error', 'You are not authorized to cancel this order.');
  END IF;

  IF v_order.order_status = 'Cancelled' THEN
    RETURN jsonb_build_object('ok', true, 'already_cancelled', true, 'stock_restored', v_order.stock_restored);
  END IF;

  IF v_order.order_status NOT IN ('Pending', 'Confirmed', 'Processing', 'Processed') THEN
    RETURN jsonb_build_object('ok', false, 'status', 409, 'error', 'Order cannot be cancelled after dispatch.');
  END IF;

  IF NOT v_order.stock_restored THEN
    FOR v_item IN
      SELECT * FROM public.order_items WHERE order_id = p_order_id
    LOOP
      IF v_item.product_id IS NOT NULL THEN
        SELECT id, stock INTO v_variant
        FROM public.product_variants
        WHERE product_id = v_item.product_id AND size = v_item.size
        FOR UPDATE;

        IF FOUND THEN
          UPDATE public.product_variants
          SET stock = stock + v_item.quantity, updated_at = now()
          WHERE id = v_variant.id;

          INSERT INTO public.inventory_movements (
            variant_id, product_id, product_name, size, movement_type,
            quantity, previous_quantity, new_quantity, reference_type, reference_id,
            reason, created_by, created_by_email
          ) VALUES (
            v_variant.id, v_item.product_id, v_item.product_name, v_item.size, 'cancellation_restore',
            v_item.quantity, v_variant.stock, v_variant.stock + v_item.quantity, 'cancellation', p_order_id::TEXT,
            p_reason, p_actor_id, p_actor_email
          )
          ON CONFLICT DO NOTHING;
        END IF;
      END IF;
    END LOOP;
  END IF;

  UPDATE public.orders
  SET
    order_status = 'Cancelled',
    cancellation_reason = p_reason,
    cancelled_at = now(),
    cancelled_by = p_actor_id,
    cancelled_by_role = p_actor_role,
    stock_restored = true,
    updated_at = now()
  WHERE id = p_order_id;

  INSERT INTO public.order_status_history (order_id, previous_status, new_status, changed_by, changed_by_email, note)
  VALUES (p_order_id, v_order.order_status, 'Cancelled', p_actor_id, p_actor_email, p_reason);

  RETURN jsonb_build_object('ok', true, 'already_cancelled', false, 'stock_restored', true);
END;
$$;
