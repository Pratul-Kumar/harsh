'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  User,
  Heart,
  ShoppingBag,
  Menu,
  X,
  ChevronDown,
  Loader2,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useStore } from '@/context/StoreContext';
import { createClient } from '@/lib/supabase/client';
import { formatINR } from '@/lib/utils/format';
import type { Product } from '@/types/ecommerce';

const DEFAULT_MARQUEE_TEXT =
  'DISCOVER EVERYDAY ELEGANCE  ✦  COMPLIMENTARY SHIPPING ON ORDERS ABOVE ₹999';

const SHOP_DROPDOWN = [
  { label: 'Shop All Footwear', href: '/shop', desc: 'Complete seasonal catalogue' },
  { label: "Men's Collection", href: '/men', desc: 'Loafers, Oxfords, sneakers & slides' },
  { label: "Women's Collection", href: '/women', desc: 'Slides, woven slippers & loafers' },
  { label: 'Shoes', href: '/shoes', desc: 'Formal, casual & everyday shoes' },
  { label: 'Slippers', href: '/slippers', desc: 'Everyday & comfort slippers' },
];

const CENTER_LINKS = [
  { label: 'HOME', href: '/' },
  { label: 'SHOES', href: '/shoes' },
  { label: 'SLIPPERS', href: '/slippers' },
  { label: 'OUR STORY', href: '/about' },
  { label: 'CONTACT', href: '/contact' },
];

export const Navbar: React.FC<{ announcementText?: string }> = ({
  announcementText,
}) => {
  const marqueeText = announcementText?.trim() || DEFAULT_MARQUEE_TEXT;
  const pathname = usePathname();
  const router = useRouter();
  const { cartCount, wishlist, setCartDrawerOpen } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const searchSeqRef = useRef(0);
  const [signedInName, setSignedInName] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;

    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setSignedInName(
          (data.user.user_metadata?.full_name as string)?.split(' ')[0] ||
            data.user.email?.split('@')[0] ||
            'Account'
        );
      } else {
        setSignedInName(null);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setSignedInName(
          (session.user.user_metadata?.full_name as string)?.split(' ')[0] ||
            session.user.email?.split('@')[0] ||
            'Account'
        );
      } else {
        setSignedInName(null);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
    setShopOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!searchOpen) return;
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setSearchLoading(false);
      setSearchError('');
      return;
    }

    const controller = new AbortController();
    const seq = ++searchSeqRef.current;
    setSearchLoading(true);
    setSearchError('');

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/products?q=${encodeURIComponent(trimmed)}&limit=6`,
          { signal: controller.signal }
        );
        if (!res.ok) {
          throw new Error('Search unavailable');
        }
        const data = await res.json();
        if (seq === searchSeqRef.current) {
          setSearchResults(Array.isArray(data.products) ? data.products : []);
        }
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        if (seq === searchSeqRef.current) {
          setSearchError('Unable to fetch search results. Please try again.');
        }
      } finally {
        if (seq === searchSeqRef.current) {
          setSearchLoading(false);
        }
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, searchOpen]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
    setSearchOpen(false);
    setSearchQuery('');
  };

  const isShopActive =
    pathname.startsWith('/shop') ||
    pathname.startsWith('/men') ||
    pathname.startsWith('/women');

  return (
    <header className="sticky top-0 z-50 w-full overflow-x-clip">
      {/* Moving Seamless Announcement Strip */}
      <div className="marquee-wrapper overflow-hidden bg-[#44372D] text-[#F5F1E9] py-2 select-none">
        <div className="marquee-track text-[10px] sm:text-[11px] tracking-[0.22em] uppercase font-medium">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="whitespace-nowrap px-10">
              {marqueeText}
            </span>
          ))}
        </div>
      </div>

      {/* Main Navigation */}
      <div
        className={`transition-all duration-300 border-b ${
          scrolled
            ? 'bg-[#F5F1E9]/96 backdrop-blur-md border-[#E6DED1] shadow-[0_6px_28px_rgba(68,55,45,0.06)]'
            : 'bg-[#F5F1E9]/90 backdrop-blur-xs border-[#E6DED1]/75'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-10 h-[72px] flex items-center justify-between gap-2 sm:gap-4">
          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            className="lg:hidden p-2 -ml-2 rounded-[var(--radius-button)] text-[#44372D] hover:text-[#C3A36B] transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X className="w-5 h-5" strokeWidth={1.5} />
            ) : (
              <Menu className="w-5 h-5" strokeWidth={1.5} />
            )}
          </button>

          {/* Left: Official LUMISOLE Logo */}
          <Link href="/" aria-label="LUMISOLE Home" className="shrink-0">
            <BrandLogo variant="header" />
          </Link>

          {/* Center: Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-7 xl:gap-9" aria-label="Main Navigation">
            <Link
              href="/"
              className={`group relative py-1.5 text-[11px] tracking-[0.2em] uppercase transition-colors ${
                pathname === '/'
                  ? 'text-[#44372D] font-semibold'
                  : 'text-[#8B8175] hover:text-[#44372D] font-medium'
              }`}
            >
              HOME
              <span
                className={`absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#C3A36B] rounded-full transition-transform duration-300 origin-left ${
                  pathname === '/' ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                }`}
              />
            </Link>

            {/* Shop Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setShopOpen(true)}
              onMouseLeave={() => setShopOpen(false)}
            >
              <Link
                href="/shop"
                className={`group relative inline-flex items-center gap-1 py-1.5 text-[11px] tracking-[0.2em] uppercase transition-colors ${
                  isShopActive
                    ? 'text-[#44372D] font-semibold'
                    : 'text-[#8B8175] hover:text-[#44372D] font-medium'
                }`}
              >
                SHOP
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    shopOpen ? 'rotate-180' : ''
                  }`}
                  strokeWidth={1.6}
                />
                <span
                  className={`absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#C3A36B] rounded-full transition-transform duration-300 origin-left ${
                    isShopActive || shopOpen ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                  }`}
                />
              </Link>

              <AnimatePresence>
                {shopOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute top-full left-1/2 -translate-x-1/2 pt-3 w-72 z-50"
                  >
                    <div className="bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-dropdown)] shadow-[0_18px_40px_rgba(68,55,45,0.10)] overflow-hidden py-1.5">
                      {SHOP_DROPDOWN.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          className="block px-5 py-3 hover:bg-[#F5F1E9]/70 transition-colors"
                        >
                          <span className="block text-xs tracking-[0.14em] uppercase font-medium text-[#44372D]">
                            {item.label}
                          </span>
                          <span className="block text-[11px] text-[#8B8175] mt-0.5">
                            {item.desc}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {CENTER_LINKS.slice(1).map((item) => {
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group relative py-1.5 text-[11px] tracking-[0.2em] uppercase transition-colors ${
                    active
                      ? 'text-[#44372D] font-semibold'
                      : 'text-[#8B8175] hover:text-[#44372D] font-medium'
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#C3A36B] rounded-full transition-transform duration-300 origin-left ${
                      active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                    }`}
                  />
                </Link>
              );
            })}
          </nav>

          {/* Right: Search, Account, Wishlist, Shopping Bag */}
          <div className="flex items-center gap-0.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen((p) => !p)}
              className="p-2.5 rounded-[var(--radius-button)] text-[#44372D] hover:text-[#C3A36B] transition-colors active:scale-95"
              aria-label="Search collection"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.5} />
            </button>

            <Link
              href={signedInName ? '/account' : '/login'}
              className="relative inline-flex items-center gap-1.5 p-2.5 rounded-[var(--radius-button)] text-[#44372D] hover:text-[#C3A36B] transition-colors active:scale-95"
              aria-label={signedInName ? `Account: ${signedInName}` : 'Sign in'}
              title={signedInName ? `Signed in as ${signedInName}` : 'Sign in'}
            >
              <User className="w-[18px] h-[18px]" strokeWidth={1.5} />
              {signedInName && (
                <>
                  <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-[#C3A36B]" />
                  <span className="hidden xl:inline text-[11px] tracking-[0.12em] uppercase font-medium">
                    {signedInName}
                  </span>
                </>
              )}
            </Link>

            <Link
              href="/account#wishlist"
              className="relative p-2.5 rounded-[var(--radius-button)] text-[#44372D] hover:text-[#C3A36B] transition-colors hidden sm:inline-flex active:scale-95"
              aria-label="Wishlist"
            >
              <Heart className="w-[18px] h-[18px]" strokeWidth={1.5} />
              {wishlist.length > 0 && (
                <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-[#C3A36B]" />
              )}
            </Link>

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              className="relative inline-flex items-center gap-1.5 p-2 rounded-[var(--radius-button)] text-[#44372D] hover:text-[#C3A36B] transition-colors active:scale-95"
              aria-label={`Shopping bag with ${cartCount} items`}
            >
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.5} />
              <motion.span
                key={cartCount}
                initial={{ scale: 0.72, opacity: 0.6 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#44372D] text-[#F5F1E9] text-[10px] font-medium flex items-center justify-center"
              >
                {cartCount}
              </motion.span>
            </button>
          </div>
        </div>

        {/* Search Overlay (fade + scale) */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.99 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="border-t border-[#E6DED1] bg-[#FFFFFF]"
            >
              <form
                onSubmit={handleSearch}
                className="max-w-3xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-2 sm:gap-3"
              >
                <div className="flex-1 flex items-center gap-2.5 bg-[#F5F1E9]/55 border border-[#E6DED1] rounded-[var(--radius-input)] px-3.5 py-2 focus-within:border-[#C3A36B] transition-colors">
                  {searchLoading ? (
                    <Loader2 className="w-4 h-4 text-[#C3A36B] animate-spin shrink-0" strokeWidth={1.6} />
                  ) : (
                    <Search className="w-4 h-4 text-[#8B8175] shrink-0" strokeWidth={1.5} />
                  )}
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search loafers, sneakers, slides, or colours..."
                    autoFocus
                    aria-label="Search footwear"
                    className="w-full bg-transparent text-sm text-[#44372D] placeholder:text-[#8B8175] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 sm:px-5 py-2.5 rounded-[var(--radius-button)] bg-[#44372D] text-[#F5F1E9] text-[11px] tracking-[0.16em] uppercase hover:bg-[#C3A36B] hover:text-[#44372D] transition-colors active:scale-[0.98] shrink-0"
                >
                  Search
                </button>
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="p-2 rounded-[var(--radius-button)] text-[#8B8175] hover:text-[#44372D]"
                  aria-label="Close search"
                >
                  <X className="w-4 h-4" />
                </button>
              </form>

              {searchQuery.trim().length > 0 && (
                <div className="max-w-3xl mx-auto px-4 sm:px-6 pb-4">
                  {searchError ? (
                    <p className="text-xs text-[#9E3B33] py-2">{searchError}</p>
                  ) : !searchLoading && searchResults.length === 0 ? (
                    <p className="text-xs text-[#8B8175] py-2">
                      No footwear matched &ldquo;{searchQuery.trim()}&rdquo;. Try loafers, slides, or sneakers.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      {searchResults.map((item) => (
                        <Link
                          key={item.id}
                          href={`/product/${item.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center gap-3 p-2 rounded-[6px] border border-[#E6DED1] hover:border-[#C3A36B] transition-colors bg-[#F5F1E9]/40"
                        >
                          <div className="relative w-11 h-13 shrink-0 rounded-[4px] overflow-hidden bg-[#EAE3D8]">
                            <Image
                              src={item.images[0]}
                              alt={item.name}
                              fill
                              sizes="44px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-[#44372D] truncate">
                              {item.name}
                            </p>
                            <p className="text-[11px] text-[#8B8175]">
                              {item.color} · {formatINR(item.price)}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.nav
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="lg:hidden overflow-hidden border-t border-[#E6DED1] bg-[#F5F1E9]"
              aria-label="Mobile Navigation"
            >
              <div className="px-6 py-5 space-y-1 max-h-[80vh] overflow-y-auto">
                {[
                  { label: 'Home', href: '/' },
                  { label: 'Shop All', href: '/shop' },
                  { label: "Men's Collection", href: '/men' },
                  { label: "Women's Collection", href: '/women' },
                  { label: 'Shoes', href: '/shoes' },
                  { label: 'Slippers', href: '/slippers' },
                  { label: 'Our Story', href: '/about' },
                  { label: 'Contact', href: '/contact' },
                  { label: 'Wishlist', href: '/account#wishlist' },
                ].map((item) => {
                  const active =
                    item.href === '/'
                      ? pathname === '/'
                      : pathname === item.href.split('#')[0];
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`block py-3.5 text-xs tracking-[0.2em] uppercase border-b border-[#E6DED1]/60 ${
                        active ? 'text-[#44372D] font-semibold' : 'text-[#8B8175]'
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
                <div className="pt-4 grid grid-cols-2 gap-3">
                  <Link
                    href="/login"
                    className="py-3.5 rounded-[var(--radius-button)] border border-[#44372D] text-center text-[11px] tracking-[0.16em] uppercase text-[#44372D]"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/cart"
                    className="py-3.5 rounded-[var(--radius-button)] bg-[#44372D] text-[#F5F1E9] text-center text-[11px] tracking-[0.16em] uppercase"
                  >
                    Bag ({cartCount})
                  </Link>
                </div>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
};
