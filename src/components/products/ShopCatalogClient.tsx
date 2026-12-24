'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { CategorySlug, GenderSlug, Product } from '@/types/ecommerce';
import { ProductCard } from './ProductCard';

interface ShopCatalogClientProps {
  products: Product[];
  initialCategory?: 'all' | CategorySlug;
  initialGender?: 'all' | GenderSlug;
  heading: string;
  subtitle: string;
}

type SortOption = 'newest' | 'price-asc' | 'price-desc' | 'popularity';

export const ShopCatalogClient: React.FC<ShopCatalogClientProps> = ({
  products,
  initialCategory = 'all',
  initialGender = 'all',
  heading,
  subtitle,
}) => {
  const searchParams = useSearchParams();
  const [category, setCategory] = useState<'all' | CategorySlug>(initialCategory);
  const [gender, setGender] = useState<'all' | GenderSlug>(initialGender);
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [priceRange, setPriceRange] = useState('all');
  const [size, setSize] = useState('all');
  const [color, setColor] = useState('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('popularity');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(12);

  useEffect(() => {
    const q = searchParams.get('q') ?? '';
    setSearch(q);
  }, [searchParams]);

  const allSizes = useMemo(() => {
    const s = new Set<string>();
    products.forEach((p) => p.variants.forEach((v) => s.add(v.size)));
    return Array.from(s).sort(
      (a, b) => parseInt(a.replace(/\D/g, ''), 10) - parseInt(b.replace(/\D/g, ''), 10)
    );
  }, [products]);

  const allColors = useMemo(() => {
    const map = new Map<string, string>();
    products.forEach((p) => map.set(p.color, p.colorHex));
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  }, [products]);

  const filtered = useMemo(() => {
    const list = products.filter((p) => {
      if (p.status !== 'active') return false;
      if (category !== 'all' && p.category !== category) return false;
      if (gender !== 'all' && p.gender !== gender && p.gender !== 'unisex') return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const hit =
          p.name.toLowerCase().includes(q) ||
          p.subcategory.toLowerCase().includes(q) ||
          p.color.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q);
        if (!hit) return false;
      }

      if (priceRange === 'under-3500' && p.price >= 3500) return false;
      if (priceRange === '3500-6000' && (p.price < 3500 || p.price > 6000)) return false;
      if (priceRange === 'above-6000' && p.price <= 6000) return false;

      if (size !== 'all') {
        const variant = p.variants.find((v) => v.size === size);
        if (!variant || (inStockOnly && variant.stock <= 0)) return false;
      }

      if (color !== 'all' && p.color !== color) return false;

      if (inStockOnly && !p.variants.some((v) => v.stock > 0)) return false;

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      if (sortBy === 'newest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      return b.popularityScore - a.popularityScore;
    });
  }, [products, category, gender, search, priceRange, size, color, inStockOnly, sortBy]);

  const resetFilters = () => {
    setCategory(initialCategory);
    setGender(initialGender);
    setSearch('');
    setPriceRange('all');
    setSize('all');
    setColor('all');
    setInStockOnly(false);
    setSortBy('popularity');
  };

  const hasFilters =
    category !== initialCategory ||
    gender !== initialGender ||
    search.trim() !== '' ||
    priceRange !== 'all' ||
    size !== 'all' ||
    color !== 'all' ||
    inStockOnly;

  return (
    <div className="min-h-screen bg-[#F5F1E9]">
      {/* Header */}
      <section className="bg-[#EAE3D8]/50 border-b border-[#E6DED1] py-14 lg:py-16">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 text-center max-w-2xl">
          <p className="text-[11px] tracking-[0.24em] uppercase text-[#C3A36B] font-semibold">
            LUMISOLE · Demonstration Inventory
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#44372D] mt-2">
            {heading}
          </h1>
          <p className="text-sm sm:text-base text-[#8B8175] mt-3 leading-relaxed">
            {subtitle}
          </p>
        </div>
      </section>

      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10">
        {/* Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#E6DED1]">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: 'All Footwear' },
              { id: 'shoes', label: 'Shoes' },
              { id: 'slippers', label: 'Slippers' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id as 'all' | CategorySlug)}
                className={`px-5 py-2.5 rounded-[var(--radius-button)] text-[11px] tracking-[0.16em] uppercase border transition-colors ${
                  category === tab.id
                    ? 'bg-[#44372D] text-[#F5F1E9] border-[#44372D] font-semibold'
                    : 'bg-[#FFFFFF] text-[#44372D] border-[#E6DED1] hover:border-[#C3A36B]'
                }`}
              >
                {tab.label}
              </button>
            ))}

            <span className="h-5 w-[1px] bg-[#E6DED1] mx-1 hidden sm:inline-block" />

            {[
              { id: 'all', label: 'All' },
              { id: 'men', label: 'Men' },
              { id: 'women', label: 'Women' },
            ].map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGender(g.id as 'all' | GenderSlug)}
                className={`px-4 py-2.5 rounded-[var(--radius-button)] text-[11px] tracking-[0.16em] uppercase border transition-colors ${
                  gender === g.id
                    ? 'bg-[#C3A36B] text-[#44372D] border-[#C3A36B] font-semibold'
                    : 'bg-[#FFFFFF] text-[#8B8175] border-[#E6DED1] hover:border-[#C3A36B] hover:text-[#44372D]'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-[#8B8175] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search collection..."
                className="w-full pl-10 pr-4 py-2.5 rounded-[var(--radius-input)] bg-[#FFFFFF] border border-[#E6DED1] text-sm text-[#44372D] placeholder:text-[#8B8175] focus:outline-none focus:border-[#C3A36B]"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort products"
              className="px-4 py-2.5 rounded-[var(--radius-input)] bg-[#FFFFFF] border border-[#E6DED1] text-xs tracking-[0.12em] uppercase text-[#44372D] focus:outline-none focus:border-[#C3A36B]"
            >
              <option value="popularity">Sort: Popularity</option>
              <option value="newest">Sort: Newest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>

            <button
              type="button"
              onClick={() => setFiltersOpen((p) => !p)}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-[var(--radius-button)] border text-[11px] tracking-[0.16em] uppercase transition-colors ${
                filtersOpen
                  ? 'bg-[#EAE3D8] border-[#44372D] text-[#44372D] font-semibold'
                  : 'bg-[#FFFFFF] border-[#E6DED1] text-[#44372D] hover:border-[#C3A36B]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
            </button>
          </div>
        </div>

        {/* Filter Panel */}
        {filtersOpen && (
          <div className="bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-modal)] mt-3 p-6 grid grid-cols-1 md:grid-cols-4 gap-6">
            <div>
              <p className="text-[11px] tracking-[0.16em] uppercase text-[#8B8175] font-semibold mb-2.5">
                Price Range
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: 'all', label: 'All' },
                  { value: 'under-3500', label: 'Under ₹3,500' },
                  { value: '3500-6000', label: '₹3,500 – ₹6,000' },
                  { value: 'above-6000', label: 'Above ₹6,000' },
                ].map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => setPriceRange(r.value)}
                    className={`px-3 py-1.5 text-xs border ${
                      priceRange === r.value
                        ? 'bg-[#44372D] text-[#F5F1E9] border-[#44372D]'
                        : 'bg-[#F5F1E9] text-[#44372D] border-[#E6DED1]'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[11px] tracking-[0.16em] uppercase text-[#8B8175] font-semibold mb-2.5">
                Size
              </p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSize('all')}
                  className={`px-2.5 py-1.5 text-xs border ${
                    size === 'all'
                      ? 'bg-[#44372D] text-[#F5F1E9] border-[#44372D]'
                      : 'bg-[#F5F1E9] text-[#44372D] border-[#E6DED1]'
                  }`}
                >
                  All
                </button>
                {allSizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSize(s)}
                    className={`px-2.5 py-1.5 text-xs border ${
                      size === s
                        ? 'bg-[#44372D] text-[#F5F1E9] border-[#44372D]'
                        : 'bg-[#F5F1E9] text-[#44372D] border-[#E6DED1]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[11px] tracking-[0.16em] uppercase text-[#8B8175] font-semibold mb-2.5">
                Colour
              </p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setColor('all')}
                  className={`px-2.5 py-1.5 text-xs border ${
                    color === 'all'
                      ? 'bg-[#44372D] text-[#F5F1E9] border-[#44372D]'
                      : 'bg-[#F5F1E9] text-[#44372D] border-[#E6DED1]'
                  }`}
                >
                  All
                </button>
                {allColors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setColor(c.name)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs border ${
                      color === c.name
                        ? 'bg-[#44372D] text-[#F5F1E9] border-[#44372D]'
                        : 'bg-[#F5F1E9] text-[#44372D] border-[#E6DED1]'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-[#44372D]/20"
                      style={{ backgroundColor: c.hex }}
                    />
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[11px] tracking-[0.16em] uppercase text-[#8B8175] font-semibold mb-2.5">
                Availability
              </p>
              <label className="inline-flex items-center gap-2.5 text-sm text-[#44372D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="accent-[#44372D] w-4 h-4"
                />
                In Stock Only
              </label>
            </div>
          </div>
        )}

        {/* Meta */}
        <div className="flex items-center justify-between py-5 text-xs tracking-[0.14em] uppercase text-[#8B8175]">
          <span>Showing {filtered.length} Styles</span>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-[#44372D] hover:text-[#C3A36B] font-medium"
            >
              <X className="w-3.5 h-3.5" />
              Reset Filters
            </button>
          )}
        </div>

        {/* Grid */}
        {filtered.length > 0 ? (
          <div className="pb-14 space-y-10">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
              {filtered.slice(0, visibleCount).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            {filtered.length > visibleCount && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 8)}
                  className="px-8 py-3.5 rounded-[var(--radius-button)] border border-[#44372D] text-[#44372D] text-[11px] tracking-[0.2em] uppercase font-medium hover:bg-[#44372D] hover:text-[#F5F1E9] transition-colors"
                >
                  Load More Styles ({filtered.length - visibleCount} remaining)
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-[#FFFFFF] border border-[#E6DED1] py-20 px-6 text-center max-w-md mx-auto my-8 space-y-4">
            <h2 className="font-serif text-2xl text-[#44372D]">No Styles Match</h2>
            <p className="text-sm text-[#8B8175]">
              Adjust your search or clear active filters to browse all LUMISOLE footwear.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-6 py-3 bg-[#44372D] text-[#F5F1E9] text-xs tracking-[0.16em] uppercase"
            >
              Reset Filters
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
