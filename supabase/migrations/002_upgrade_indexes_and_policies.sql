-- ============================================================================
-- LUMISOLE — Upgrade Migration 002
-- Adds gender column, duplicate-payment unique index, auto-profile trigger
-- ============================================================================

-- 1. Add gender classification to products (non-destructive)
alter table public.products
  add column if not exists gender text not null default 'unisex'
  check (gender in ('men', 'women', 'unisex'));

create index if not exists idx_products_gender on public.products(gender);

-- 2. Duplicate payment protection (idempotency on provider_payment_id)
create unique index if not exists idx_payments_unique_provider_payment
  on public.payments(provider_payment_id)
  where provider_payment_id is not null;

-- 3. Auto-create profile row whenever a new auth.users account is created
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, mobile, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'mobile', ''),
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
