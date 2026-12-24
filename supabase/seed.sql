-- ============================================================================
-- LUMISOLE — Initial Seed Data (Categories, Coupons & 16 Sample Products)
-- Run AFTER 001_initial_schema.sql and 002_upgrade_indexes_and_policies.sql
-- ============================================================================

-- 1. Categories
insert into public.categories (slug, name, description, image_url)
values
  ('shoes', 'Shoes', 'Premium footwear for every occasion.', '/images/campaigns/category-shoes.jpg'),
  ('slippers', 'Slippers', 'Everyday comfort with effortless elegance.', '/images/campaigns/category-slippers.jpg')
on conflict (slug) do nothing;

-- 2. Coupons
insert into public.coupons (code, discount_type, discount_value, min_order_amount, is_active)
values
  ('LUMISOLE10', 'percentage', 10, 2000, true),
  ('WELCOME500', 'fixed', 500, 3500, true)
on conflict (code) do nothing;

-- 3. Sample Products (8 Shoes + 8 Slippers)
insert into public.products (slug, name, category_slug, gender, subcategory, description, price, original_price, discount_percent, color, color_hex, status, is_new_arrival, is_bestseller, is_sample, popularity_score)
values
  ('aurelia-penny-loafer', 'Aurelia Penny Loafer', 'shoes', 'men', 'Formal Shoes', 'A refined penny loafer with clean hand-finished proportions, designed to anchor tailored trousers and relaxed linen alike.', 6490, 7990, 19, 'Dark Espresso', '#44372D', 'active', false, true, true, 98),
  ('solstice-leather-sneaker', 'Solstice Low-Top Sneaker', 'shoes', 'unisex', 'Sneakers', 'Architectural minimalism in warm ivory. Designed with clean tonal lines and a featherlight cupsole for effortless city movement.', 5490, 6490, 15, 'Ivory', '#F5F1E9', 'active', true, true, true, 96),
  ('verona-oxford-derby', 'Verona Oxford Derby', 'shoes', 'men', 'Formal Shoes', 'Classic closed-lacing Oxford silhouette with subtle burnished edges—crafted for evening occasions and boardroom poise.', 6990, 8490, 18, 'Burnished Cognac', '#8E5533', 'active', false, true, true, 92),
  ('monarch-suede-loafer', 'Monarch Suede Loafer', 'shoes', 'women', 'Casual Shoes', 'Soft warm-taupe finish paired with a flexible natural crepe-style sole for unhurried weekends and travel.', 5790, 6790, 15, 'Warm Taupe', '#9E9183', 'active', true, true, true, 90),
  ('celeste-double-monk', 'Celeste Double Monk', 'shoes', 'men', 'Formal Shoes', 'Distinguished by brushed champagne-gold hardware and a sleek profile, bringing quiet confidence to formal dressing.', 7290, 8590, 15, 'Burnished Cognac', '#8E5533', 'active', true, false, true, 84),
  ('serene-everyday-trainer', 'Serene Everyday Trainer', 'shoes', 'women', 'Sneakers', 'Understated court-inspired proportions with cloud-soft underfoot cushioning for seamless all-day wear.', 4990, 5990, 17, 'Ivory', '#F5F1E9', 'active', false, false, true, 82),
  ('atelier-driving-moc', 'Atelier Driving Moccasin', 'shoes', 'men', 'Everyday Shoes', 'Supple slip-on moccasin with a segmented sole engineered for effortless transitions from morning errands to evening dinners.', 4790, 5490, 13, 'Warm Taupe', '#9E9183', 'active', false, false, true, 78),
  ('lumiere-classic-loafer', 'Lumière Classic Loafer', 'shoes', 'women', 'Everyday Shoes', 'A timeless everyday slip-on in deep espresso tones, proportioned for effortless elegance from desk to dinner.', 5990, 6990, 14, 'Dark Espresso', '#44372D', 'active', true, false, true, 86),
  ('velour-band-slide', 'Velour Band Slide', 'slippers', 'women', 'Premium Slippers', 'A luminous champagne-gold single-band slide with an anatomically contoured footbed for effortless resort and city elegance.', 3290, 3990, 18, 'Champagne Gold', '#C3A36B', 'active', true, true, true, 97),
  ('oasis-woven-slipper', 'Oasis Woven Slipper', 'slippers', 'women', 'Casual Slippers', 'Intricately woven warm-tan straps meet a softly squared toe bed, bringing artisanal texture to warm-weather dressing.', 3490, 4190, 17, 'Burnished Cognac', '#8E5533', 'active', false, true, true, 93),
  ('cloudstep-comfort-slipper', 'Cloudstep Comfort Slipper', 'slippers', 'unisex', 'Comfort Slippers', 'Plush ivory texture and cushioned underfoot support designed for serene mornings at home and effortless indoor-outdoor wear.', 2990, 3590, 17, 'Ivory', '#F5F1E9', 'active', true, true, true, 95),
  ('riva-cross-strap-slide', 'Riva Cross-Strap Slide', 'slippers', 'men', 'Everyday Slippers', 'Crisp dark espresso crossover straps accented with subtle champagne-gold hardware for polished everyday ease.', 3190, 3790, 16, 'Dark Espresso', '#44372D', 'active', false, true, true, 91),
  ('palazzo-gold-buckle-slide', 'Palazzo Buckle Slide', 'slippers', 'women', 'Premium Slippers', 'Minimalist wide-strap mule slippers crowned with a champagne-gold accent—crafted for warm evenings and understated luxury.', 3690, 4390, 16, 'Champagne Gold', '#C3A36B', 'active', true, false, true, 85),
  ('sienna-lounge-slipper', 'Sienna Lounge Slipper', 'slippers', 'women', 'Comfort Slippers', 'Softly sculpted open-back lounge slippers in warm ivory, offering breathable all-season comfort.', 2790, 3290, 15, 'Ivory', '#F5F1E9', 'active', false, false, true, 80),
  ('solis-everyday-slide', 'Solis Everyday Slide', 'slippers', 'men', 'Everyday Slippers', 'A clean, contoured everyday slide in matte espresso with a featherlight sole built for daily convenience.', 2490, 2990, 17, 'Dark Espresso', '#44372D', 'active', false, false, true, 83),
  ('lyra-braided-resort-slide', 'Lyra Braided Resort Slide', 'slippers', 'women', 'Casual Slippers', 'Sun-drenched braided tan straps paired with a softly padded footbed—designed for getaways and relaxed afternoons.', 3390, 3990, 15, 'Burnished Cognac', '#8E5533', 'active', true, false, true, 87)
on conflict (slug) do nothing;
