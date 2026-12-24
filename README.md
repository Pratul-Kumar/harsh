# LUMISOLE — International Premium Footwear E-Commerce

**Tagline:** Elegance in Every Step.

A full-stack luxury footwear e-commerce flagship built with **Next.js App Router, React, TypeScript, Tailwind CSS, Framer Motion, Supabase (PostgreSQL, Auth, Storage), Razorpay, Zod, and Lucide React**, ready for **Vercel** deployment.

## Architecture Overview

- **Brand Identity**: Preserves the exact uploaded LUMISOLE LS emblem at `public/brand/lumisole-logo.jpg` and pairs it with Cormorant Garamond & Manrope typography over `#F5F1E9` (Ivory), `#EAE3D8` (Warm Beige), `#C3A36B` (Champagne Gold), and `#44372D` (Espresso).
- **Storefront**: 12-section editorial homepage, category pages (`/shoes`, `/slippers`, `/shop`) with multi-faceted filtering & sorting, product detail pages (`/product/[slug]`) with mandatory size selection, stock validation, image zoom, and PIN delivery checker.
- **Shopping Bag & Checkout**: Persistent slide-out `CartDrawer` and `/cart` page with coupon support (`LUMISOLE10`, `WELCOME500`), plus `/checkout` with Cash on Delivery and server-verified Razorpay integration.
- **Authentication & Account**: Split-screen `/login`, `/register`, `/forgot-password`, `/reset-password`, and `/account` powered by Supabase Auth.
- **Protected Admin Dashboard**: `/admin` protected server-side via Supabase Auth + `profiles.role = 'admin'`, plus `/api/admin/orders` and `/api/admin/products`.

## Setup & Vercel Deployment

1. Copy `.env.example` to `.env.local` and configure:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_SITE_URL`
   - `RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET`
   - `RAZORPAY_WEBHOOK_SECRET`
   - `NEXT_PUBLIC_RAZORPAY_KEY_ID`
2. Run `supabase/migrations/001_initial_schema.sql` in your Supabase SQL Editor.
3. Run locally:
   ```bash
   npm install
   npm run dev
   ```
4. Deploy to Vercel and add the same environment variables in Vercel Project Settings.

> Note: When Supabase or Razorpay credentials are not yet configured, the storefront runs in demonstration mode with 16 clearly marked sample products (`isSample: true`). Online payments and admin mutations remain strictly gated until configured.
