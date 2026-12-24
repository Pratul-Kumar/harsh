'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  User,
  Heart,
  ShoppingBag,
  Menu,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useStore } from '@/context/StoreContext';

const NAV_ITEMS = [
  { label: 'HOME', href: '/' },
  { label: 'SHOP', href: '/shop' },
  { label: 'MEN', href: '/men' },
  { label: 'WOMEN', href: '/women' },
  { label: 'SHOES', href: '/shoes' },
  { label: 'SLIPPERS', href: '/slippers' },
  { label: 'OUR STORY', href: '/about' },
  { label: 'CONTACT', href: '/contact' },
];

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { cartCount, wishlist, setCartDrawerOpen } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
    setSearchOpen(false);
    setSearchQuery('');
  };

  return (
    <header className="sticky top-0 z-50 w-full">
      {/* SECTION 01: Announcement Bar */}
      <div className="bg-[#44372D] text-[#F5F1E9] text-[10px] sm:text-[11px] tracking-[0.22em] uppercase py-2.5 px-4 text-center font-medium">
        Discover Everyday Elegance | Complimentary Shipping on Orders Above ₹999
      </div>

      {/* SECTION 02: Sticky Navigation */}
      <div
        className={`transition-all duration-300 border-b ${
          scrolled
            ? 'bg-[#F5F1E9]/95 backdrop-blur-md border-[#E6DED1] shadow-[0_6px_28px_rgba(68,55,45,0.06)]'
            : 'bg-[#F5F1E9] border-[#E6DED1]/80'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-20 flex items-center justify-between gap-4">
          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            className="lg:hidden p-2 -ml-2 text-[#44372D] hover:text-[#C3A36B] transition-colors"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" strokeWidth={1.5} /> : <Menu className="w-5 h-5" strokeWidth={1.5} />}
          </button>

          {/* Left: Official LUMISOLE Logo */}
          <Link href="/" aria-label="LUMISOLE Home" className="shrink-0">
            <BrandLogo variant="header" />
          </Link>

          {/* Center: Navigation Links */}
          <nav className="hidden lg:flex items-center gap-8" aria-label="Main Navigation">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative py-1.5 text-[11px] tracking-[0.2em] uppercase transition-colors duration-200 ${
                    active
                      ? 'text-[#44372D] font-semibold'
                      : 'text-[#8B8175] hover:text-[#44372D] font-medium'
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#C3A36B] transition-transform duration-300 origin-left ${
                      active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                    }`}
                  />
                </Link>
              );
            })}
          </nav>

          {/* Right: Search, Account, Wishlist, Shopping Bag */}
          <div className="flex items-center gap-1 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setSearchOpen((p) => !p)}
              className="p-2 text-[#44372D] hover:text-[#C3A36B] transition-colors"
              aria-label="Search collection"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.5} />
            </button>

            <Link
              href="/account"
              className="p-2 text-[#44372D] hover:text-[#C3A36B] transition-colors"
              aria-label="Customer Account"
            >
              <User className="w-[18px] h-[18px]" strokeWidth={1.5} />
            </Link>

            <Link
              href="/account#wishlist"
              className="relative p-2 text-[#44372D] hover:text-[#C3A36B] transition-colors hidden sm:inline-flex"
              aria-label="Wishlist"
            >
              <Heart className="w-[18px] h-[18px]" strokeWidth={1.5} />
              {wishlist.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#C3A36B]" />
              )}
            </Link>

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              className="relative inline-flex items-center gap-1.5 p-2 text-[#44372D] hover:text-[#C3A36B] transition-colors"
              aria-label={`Shopping bag with ${cartCount} items`}
            >
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.5} />
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#44372D] text-[#F5F1E9] text-[10px] font-medium flex items-center justify-center">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden border-t border-[#E6DED1] bg-[#FFFFFF]"
            >
              <form
                onSubmit={handleSearch}
                className="max-w-3xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-3"
              >
                <Search className="w-4 h-4 text-[#8B8175] shrink-0" strokeWidth={1.5} />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search loafers, sneakers, slides, or colours..."
                  autoFocus
                  className="w-full bg-transparent text-sm text-[#44372D] placeholder:text-[#8B8175] focus:outline-none py-1"
                />
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#44372D] text-[#F5F1E9] text-[11px] tracking-[0.16em] uppercase hover:bg-[#C3A36B] hover:text-[#44372D] transition-colors shrink-0"
                >
                  Search
                </button>
              </form>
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
              transition={{ duration: 0.3 }}
              className="lg:hidden overflow-hidden border-t border-[#E6DED1] bg-[#F5F1E9]"
              aria-label="Mobile Navigation"
            >
              <div className="px-6 py-5 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const active =
                    item.href === '/'
                      ? pathname === '/'
                      : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`block py-3 text-xs tracking-[0.2em] uppercase border-b border-[#E6DED1]/60 ${
                        active ? 'text-[#44372D] font-semibold' : 'text-[#8B8175]'
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
                <div className="pt-4 flex gap-3">
                  <Link
                    href="/login"
                    className="flex-1 py-3 border border-[#44372D] text-center text-[11px] tracking-[0.16em] uppercase text-[#44372D]"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/cart"
                    className="flex-1 py-3 bg-[#44372D] text-[#F5F1E9] text-center text-[11px] tracking-[0.16em] uppercase"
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
