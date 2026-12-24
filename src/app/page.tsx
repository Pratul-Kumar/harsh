import React from 'react';
import Link from 'next/link';
import { ArrowRight, Star } from 'lucide-react';
import { SAMPLE_PRODUCTS } from '@/data/products';
import { ProductCard } from '@/components/products/ProductCard';
import { FadeUp, StaggerGrid, StaggerItem } from '@/components/animations/MotionPrimitives';
import { NewsletterForm } from '@/components/home/NewsletterForm';

const WHY_LUMISOLE = [
  {
    num: '01.',
    title: 'Premium Quality',
    description:
      'Carefully selected materials, clean finishing, and enduring silhouettes built for refined daily wear.',
  },
  {
    num: '02.',
    title: 'Everyday Comfort',
    description:
      'Thoughtfully contoured footbeds and balanced proportions designed to support your stride from morning to evening.',
  },
  {
    num: '03.',
    title: 'Timeless Design',
    description:
      'Restrained neutral palettes in ivory, espresso, and champagne tones that outlast fleeting seasonal trends.',
  },
  {
    num: '04.',
    title: 'Effortless Shopping',
    description:
      'Seamless size selection, transparent pricing, and attentive support from discovery to doorstep delivery.',
  },
];

const DEMO_EXPERIENCES = [
  {
    name: 'Ananya R.',
    city: 'Mumbai',
    quote:
      'The Aurelia Penny Loafer feels remarkably balanced right out of the box. The espresso tone pairs effortlessly with linen.',
  },
  {
    name: 'Kabir M.',
    city: 'New Delhi',
    quote:
      'Minimalist packaging, clean proportions, and the Velour Band Slide has become my daily staple.',
  },
  {
    name: 'Meera S.',
    city: 'Bengaluru',
    quote:
      'Finally a footwear house that understands quiet luxury without unnecessary logos or clutter.',
  },
];

export default function HomePage() {
  const signatureProducts = SAMPLE_PRODUCTS.filter((p) => p.isBestseller).slice(0, 8);
  const newArrivals = SAMPLE_PRODUCTS.filter((p) => p.isNewArrival).slice(0, 4);

  return (
    <div>
      {/* SECTION 03: HERO CAMPAIGN */}
      <section className="relative bg-[#F5F1E9] border-b border-[#E6DED1] overflow-hidden">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <FadeUp className="lg:col-span-5 space-y-7">
              <div className="inline-flex items-center gap-3 text-[11px] tracking-[0.26em] uppercase text-[#8B8175] font-medium">
                <span className="w-8 h-[1px] bg-[#C3A36B]" />
                International Footwear House
              </div>

              <h1 className="font-serif text-5xl sm:text-6xl lg:text-[72px] font-medium text-[#44372D] leading-[1.02] tracking-tight">
                Step Into Your Style.
              </h1>

              <p className="text-base sm:text-lg text-[#8B8175] leading-relaxed max-w-md">
                Where timeless design meets everyday comfort. Discover footwear thoughtfully designed for every step.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  href="/shop"
                  className="inline-flex items-center justify-center gap-2.5 px-7 py-4 bg-[#44372D] text-[#F5F1E9] text-[11px] tracking-[0.2em] uppercase font-medium hover:bg-[#C3A36B] hover:text-[#44372D] transition-colors duration-300"
                >
                  Explore the Collection
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </Link>
                <Link
                  href="/about"
                  className="inline-flex items-center justify-center px-7 py-4 border border-[#44372D] text-[#44372D] text-[11px] tracking-[0.2em] uppercase font-medium hover:bg-[#EAE3D8] transition-colors duration-300"
                >
                  Discover Our Story
                </Link>
              </div>
            </FadeUp>

            <FadeUp delay={0.12} className="lg:col-span-7">
              <div className="relative aspect-[4/3] sm:aspect-[16/11] lg:aspect-[5/4] overflow-hidden bg-[#EAE3D8] border border-[#E6DED1]">
                <img
                  src="/images/campaigns/hero-footwear.jpg"
                  alt="LUMISOLE editorial footwear campaign on travertine stone"
                  className="w-full h-full object-cover"
                />
              </div>
            </FadeUp>
          </div>
        </div>
      </section>

      {/* SECTION 04: SHOP BY CATEGORY */}
      <section className="py-20 lg:py-28 bg-[#EAE3D8]/50 border-b border-[#E6DED1]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <FadeUp className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-[11px] tracking-[0.24em] uppercase text-[#C3A36B] font-semibold">
                Curated Categories
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#44372D] mt-2">
                Shop by Category
              </h2>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase text-[#44372D] hover:text-[#C3A36B] transition-colors font-medium"
            >
              View All Footwear
              <ArrowRight className="w-4 h-4" />
            </Link>
          </FadeUp>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <FadeUp>
              <Link
                href="/shoes"
                className="group block bg-[#FFFFFF] border border-[#E6DED1] overflow-hidden transition-colors hover:border-[#C3A36B]"
              >
                <div className="aspect-[16/11] overflow-hidden bg-[#EAE3D8]">
                  <img
                    src="/images/campaigns/category-shoes.jpg"
                    alt="LUMISOLE Shoes Collection"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
                <div className="p-8 sm:p-10 flex items-end justify-between gap-4">
                  <div>
                    <h3 className="font-serif text-3xl text-[#44372D]">Shoes</h3>
                    <p className="text-sm text-[#8B8175] mt-1.5">
                      Premium footwear for every occasion.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-2 text-[11px] tracking-[0.18em] uppercase text-[#44372D] group-hover:text-[#C3A36B] font-semibold shrink-0">
                    Explore
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            </FadeUp>

            <FadeUp delay={0.1}>
              <Link
                href="/slippers"
                className="group block bg-[#FFFFFF] border border-[#E6DED1] overflow-hidden transition-colors hover:border-[#C3A36B]"
              >
                <div className="aspect-[16/11] overflow-hidden bg-[#EAE3D8]">
                  <img
                    src="/images/campaigns/category-slippers.jpg"
                    alt="LUMISOLE Slippers Collection"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
                <div className="p-8 sm:p-10 flex items-end justify-between gap-4">
                  <div>
                    <h3 className="font-serif text-3xl text-[#44372D]">Slippers</h3>
                    <p className="text-sm text-[#8B8175] mt-1.5">
                      Everyday comfort with effortless elegance.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-2 text-[11px] tracking-[0.18em] uppercase text-[#44372D] group-hover:text-[#C3A36B] font-semibold shrink-0">
                    Explore
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            </FadeUp>
          </div>

          {/* Men & Women Category Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8">
            <FadeUp>
              <Link
                href="/men"
                className="group relative block bg-[#FFFFFF] border border-[#E6DED1] overflow-hidden transition-colors hover:border-[#C3A36B]"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 items-center">
                  <div className="sm:col-span-5 aspect-square overflow-hidden bg-[#EAE3D8]">
                    <img
                      src="/images/products/shoe-loafer-espresso.jpg"
                      alt="LUMISOLE Men's Footwear"
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <div className="sm:col-span-7 p-8 flex flex-col justify-between gap-4">
                    <div>
                      <p className="text-[10px] tracking-[0.22em] uppercase text-[#C3A36B] font-semibold">
                        For Him
                      </p>
                      <h3 className="font-serif text-3xl text-[#44372D] mt-1">Men</h3>
                      <p className="text-sm text-[#8B8175] mt-1.5">
                        Tailored loafers, formal Oxfords, sneakers, and understated slides.
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-2 text-[11px] tracking-[0.18em] uppercase text-[#44372D] group-hover:text-[#C3A36B] font-semibold">
                      Shop Men
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </div>
              </Link>
            </FadeUp>

            <FadeUp delay={0.1}>
              <Link
                href="/women"
                className="group relative block bg-[#FFFFFF] border border-[#E6DED1] overflow-hidden transition-colors hover:border-[#C3A36B]"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 items-center">
                  <div className="sm:col-span-5 aspect-square overflow-hidden bg-[#EAE3D8]">
                    <img
                      src="/images/products/slipper-slide-gold.jpg"
                      alt="LUMISOLE Women's Footwear"
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <div className="sm:col-span-7 p-8 flex flex-col justify-between gap-4">
                    <div>
                      <p className="text-[10px] tracking-[0.22em] uppercase text-[#C3A36B] font-semibold">
                        For Her
                      </p>
                      <h3 className="font-serif text-3xl text-[#44372D] mt-1">Women</h3>
                      <p className="text-sm text-[#8B8175] mt-1.5">
                        Champagne slides, woven slippers, suede loafers, and everyday trainers.
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-2 text-[11px] tracking-[0.18em] uppercase text-[#44372D] group-hover:text-[#C3A36B] font-semibold">
                      Shop Women
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </div>
              </Link>
            </FadeUp>
          </div>
        </div>
      </section>

      {/* SECTION 05: SIGNATURE COLLECTION */}
      <section className="py-20 lg:py-28 bg-[#F5F1E9] border-b border-[#E6DED1]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <FadeUp className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-[11px] tracking-[0.24em] uppercase text-[#C3A36B] font-semibold">
                Best Sellers · Demonstration Inventory
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#44372D] mt-2">
                Signature Collection
              </h2>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase text-[#44372D] hover:text-[#C3A36B] transition-colors font-medium"
            >
              Shop All 16 Styles
              <ArrowRight className="w-4 h-4" />
            </Link>
          </FadeUp>

          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
            {signatureProducts.map((product) => (
              <StaggerItem key={product.id}>
                <ProductCard product={product} />
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* SECTION 06: NEW ARRIVALS */}
      <section className="py-20 lg:py-28 bg-[#EAE3D8]/40 border-b border-[#E6DED1]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <FadeUp className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-[11px] tracking-[0.24em] uppercase text-[#C3A36B] font-semibold">
              Seasonal Edit
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#44372D] mt-2">
              New Arrivals
            </h2>
            <p className="text-sm sm:text-base text-[#8B8175] mt-3 leading-relaxed">
              Fresh silhouettes sculpted in ivory, taupe, and deep espresso tones for effortless day-to-evening transitions.
            </p>
          </FadeUp>

          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
            {newArrivals.map((product) => (
              <StaggerItem key={product.id}>
                <ProductCard product={product} />
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* SECTION 07: BRAND STORY */}
      <section className="py-20 lg:py-28 bg-[#F5F1E9] border-b border-[#E6DED1]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <FadeUp className="lg:col-span-6">
              <div className="aspect-[4/3] overflow-hidden border border-[#E6DED1] bg-[#EAE3D8]">
                <img
                  src="/images/campaigns/brand-story.jpg"
                  alt="LUMISOLE brand atelier"
                  className="w-full h-full object-cover"
                />
              </div>
            </FadeUp>

            <FadeUp delay={0.1} className="lg:col-span-6 space-y-6">
              <p className="text-[11px] tracking-[0.24em] uppercase text-[#C3A36B] font-semibold">
                The Brand Story
              </p>
              <h2 className="font-serif text-4xl sm:text-5xl text-[#44372D] leading-tight">
                Elegance in Every Step.
              </h2>
              <p className="text-base sm:text-lg text-[#8B8175] leading-relaxed">
                LUMISOLE is built around the belief that great footwear should feel as beautiful as it looks. We bring together timeless aesthetics, thoughtful design and everyday comfort to create footwear that moves with you.
              </p>
              <div className="pt-2">
                <Link
                  href="/about"
                  className="inline-flex items-center gap-2.5 px-7 py-4 border border-[#44372D] text-[#44372D] text-[11px] tracking-[0.2em] uppercase font-medium hover:bg-[#44372D] hover:text-[#F5F1E9] transition-colors"
                >
                  Discover Our Story
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </FadeUp>
          </div>
        </div>
      </section>

      {/* SECTION 08: EDITORIAL CAMPAIGN */}
      <section className="relative bg-[#44372D] text-[#F5F1E9] overflow-hidden">
        <div className="relative min-h-[480px] lg:min-h-[580px] flex items-center">
          <img
            src="/images/campaigns/editorial-campaign.jpg"
            alt="Designed to Move With You — LUMISOLE Campaign"
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#44372D]/90 via-[#44372D]/55 to-transparent" />

          <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-20 w-full">
            <FadeUp className="max-w-xl space-y-6">
              <p className="text-[11px] tracking-[0.28em] uppercase text-[#C3A36B] font-semibold">
                Autumn / Resort Campaign
              </p>
              <h2 className="font-serif text-4xl sm:text-5xl lg:text-6xl leading-[1.06]">
                Designed to Move With You.
              </h2>
              <p className="text-sm sm:text-base text-[#EAE3D8]/85 leading-relaxed max-w-md">
                Architectural lines meet quiet comfort—crafted for unhurried mornings, gallery walks, and evenings that linger.
              </p>
              <Link
                href="/shoes"
                className="inline-flex items-center gap-2.5 px-7 py-4 bg-[#C3A36B] text-[#44372D] text-[11px] tracking-[0.2em] uppercase font-semibold hover:bg-[#F5F1E9] transition-colors"
              >
                View Campaign Edit
                <ArrowRight className="w-4 h-4" />
              </Link>
            </FadeUp>
          </div>
        </div>
      </section>

      {/* SECTION 09: WHY LUMISOLE */}
      <section className="py-20 lg:py-28 bg-[#FFFFFF] border-b border-[#E6DED1]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <FadeUp className="text-center max-w-xl mx-auto mb-16">
            <p className="text-[11px] tracking-[0.24em] uppercase text-[#C3A36B] font-semibold">
              The LUMISOLE Standard
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#44372D] mt-2">
              Why LUMISOLE
            </h2>
          </FadeUp>

          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {WHY_LUMISOLE.map((item) => (
              <StaggerItem key={item.num}>
                <div className="h-full p-8 bg-[#F5F1E9]/60 border border-[#E6DED1] space-y-4">
                  <span className="font-serif text-3xl text-[#C3A36B] block">
                    {item.num}
                  </span>
                  <h3 className="font-serif text-2xl text-[#44372D]">{item.title}</h3>
                  <p className="text-sm text-[#8B8175] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* SECTION 10: CUSTOMER EXPERIENCES (Clearly Marked Sample Content) */}
      <section className="py-20 lg:py-24 bg-[#EAE3D8]/45 border-b border-[#E6DED1]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <FadeUp className="text-center max-w-xl mx-auto mb-14 space-y-2">
            <p className="text-[10px] tracking-[0.24em] uppercase text-[#8B8175] font-semibold">
              Sample Demonstration Reviews
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#44372D]">
              Customer Experiences
            </h2>
            <p className="text-xs text-[#8B8175]">
              Illustrative sample experiences displayed until verified customer reviews are published.
            </p>
          </FadeUp>

          <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {DEMO_EXPERIENCES.map((item) => (
              <StaggerItem key={item.name}>
                <div className="h-full bg-[#FFFFFF] border border-[#E6DED1] p-8 flex flex-col justify-between gap-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex gap-1 text-[#C3A36B]">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>
                      <span className="text-[10px] tracking-[0.14em] uppercase text-[#8B8175]">
                        Sample
                      </span>
                    </div>
                    <p className="font-serif text-xl text-[#44372D] leading-relaxed">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                  </div>
                  <div className="pt-4 border-t border-[#E6DED1] text-xs tracking-[0.14em] uppercase text-[#8B8175]">
                    {item.name} · {item.city}
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* SECTION 11: NEWSLETTER */}
      <section className="py-20 lg:py-24 bg-[#F5F1E9]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-10 text-center space-y-6">
          <FadeUp>
            <p className="text-[11px] tracking-[0.24em] uppercase text-[#C3A36B] font-semibold">
              Private Dispatch
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#44372D] mt-2">
              Stay a Step Ahead.
            </h2>
            <p className="text-sm sm:text-base text-[#8B8175] mt-3 mb-8 max-w-md mx-auto leading-relaxed">
              Discover new collections, exclusive updates and a little more elegance in your inbox.
            </p>
            <NewsletterForm />
          </FadeUp>
        </div>
      </section>
    </div>
  );
}
