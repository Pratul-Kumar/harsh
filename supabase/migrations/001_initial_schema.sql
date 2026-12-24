-- ============================================================================
-- LUMISOLE — International Premium Footwear E-Commerce Schema (Supabase/PostgreSQL)
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  mobile text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  image_url text,
  created_at timestamptz not null default now()
);

-- 3. Products
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category_id uuid references public.categories(id) on delete set null,
  category_slug text not null check (category_slug in ('shoes', 'slippers')),
  subcategory text not null,
  description text not null,
  price integer not null check (price >= 0),
  original_price integer check (original_price is null or original_price >= price),
  discount_percent integer not null default 0 check (discount_percent between 0 and 95),
  color text not null,
  color_hex text not null default '#44372D',
  status text not null default 'active' check (status in ('active', 'draft', 'archived')),
  is_new_arrival boolean not null default false,
  is_bestseller boolean not null default false,
  is_sample boolean not null default true,
  popularity_score integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category_slug on public.products(category_slug);
create index if not exists idx_products_status on public.products(status);

-- 4. Product Images
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  alt_text text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_images_product_id on public.product_images(product_id);

-- 5. Product Variants (Sizes & Inventory)
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null,
  sku text unique,
  stock integer not null default 0 check (stock >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(product_id, size)
);

create index if not exists idx_product_variants_product_id on public.product_variants(product_id);

-- 6. Cart Items (for authenticated server-persisted carts)
create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null,
  quantity integer not null default 1 check (quantity > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, product_id, size)
);

-- 7. Wishlists
create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(user_id, product_id)
);

-- 8. Addresses
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  full_name text not null,
  mobile text not null,
  house_flat text not null,
  street text not null,
  city text not null,
  state text not null,
  pin_code text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

-- 9. Coupons
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type text not null check (discount_type in ('percentage', 'fixed')),
  discount_value integer not null check (discount_value > 0),
  min_order_amount integer not null default 0,
  is_active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

-- 10. Orders
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_mobile text not null,
  shipping_address jsonb not null,
  subtotal integer not null check (subtotal >= 0),
  shipping_fee integer not null default 0 check (shipping_fee >= 0),
  discount_amount integer not null default 0 check (discount_amount >= 0),
  coupon_code text,
  total_amount integer not null check (total_amount >= 0),
  payment_method text not null check (payment_method in ('cod', 'upi', 'razorpay')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  order_status text not null default 'Pending' check (order_status in ('Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_user_id on public.orders(user_id);
create index if not exists idx_orders_order_number on public.orders(order_number);

-- 11. Order Items
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  size text not null,
  color text not null,
  unit_price integer not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0),
  image_url text,
  created_at timestamptz not null default now()
);

create index if not exists idx_order_items_order_id on public.order_items(order_id);

-- 12. Payments
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null check (provider in ('razorpay', 'cod', 'upi')),
  provider_order_id text,
  provider_payment_id text,
  provider_signature text,
  amount integer not null check (amount >= 0),
  currency text not null default 'INR',
  status text not null default 'created' check (status in ('created', 'verified', 'failed', 'refunded')),
  raw_payload jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_payments_order_id on public.payments(order_id);

-- 13. Newsletter Subscribers
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  subscribed_at timestamptz not null default now()
);

-- ============================================================================
-- Helper function for admin check
-- ============================================================================
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.cart_items enable row level security;
alter table public.wishlists enable row level security;
alter table public.addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.coupons enable row level security;
alter table public.newsletter_subscribers enable row level security;

-- Public catalogue read policies
create policy "Public can read categories" on public.categories for select using (true);
create policy "Public can read active products" on public.products for select using (status = 'active' or public.is_admin());
create policy "Public can read product images" on public.product_images for select using (true);
create policy "Public can read product variants" on public.product_variants for select using (true);
create policy "Public can read active coupons" on public.coupons for select using (is_active = true or public.is_admin());

-- Admin write policies for catalogue
create policy "Admins manage categories" on public.categories for all using (public.is_admin());
create policy "Admins manage products" on public.products for all using (public.is_admin());
create policy "Admins manage product images" on public.product_images for all using (public.is_admin());
create policy "Admins manage product variants" on public.product_variants for all using (public.is_admin());
create policy "Admins manage coupons" on public.coupons for all using (public.is_admin());

-- Customer own-data policies
create policy "Users read own profile" on public.profiles for select using (auth.uid() = id or public.is_admin());
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id);
create policy "Users manage own cart" on public.cart_items for all using (auth.uid() = user_id);
create policy "Users manage own wishlists" on public.wishlists for all using (auth.uid() = user_id);
create policy "Users manage own addresses" on public.addresses for all using (auth.uid() = user_id);

-- Orders & Order Items
create policy "Users read own orders" on public.orders for select using (auth.uid() = user_id or public.is_admin());
create policy "Admins update orders" on public.orders for update using (public.is_admin());
create policy "Users read own order items" on public.order_items for select using (
  exists (
    select 1 from public.orders o
    where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
  )
);

-- Payments: Admins only for direct read; server service_role writes verified payments
create policy "Admins read payments" on public.payments for select using (public.is_admin());

-- Newsletter: Anyone can subscribe, only admins can list
create policy "Anyone can subscribe to newsletter" on public.newsletter_subscribers for insert with check (true);
create policy "Admins read newsletter subscribers" on public.newsletter_subscribers for select using (public.is_admin());
