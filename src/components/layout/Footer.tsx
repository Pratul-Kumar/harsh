import React from 'react';
import Link from 'next/link';
import { BrandLogo } from '@/components/ui/BrandLogo';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#44372D] text-[#F5F1E9] border-t border-[#C3A36B]/25">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-8">
          {/* Brand */}
          <div className="lg:col-span-4 space-y-5">
            <BrandLogo variant="footer" showTagline />
            <p className="text-sm text-[#EAE3D8]/80 leading-relaxed max-w-sm">
              LUMISOLE is an international footwear house dedicated to timeless proportions, quiet luxury, and everyday comfort.
            </p>
            <div className="pt-1 flex items-center gap-4 text-xs tracking-[0.16em] uppercase">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#C3A36B] hover:text-[#F5F1E9] transition-colors"
              >
                Instagram
              </a>
              <span className="text-[#EAE3D8]/30">·</span>
              <Link
                href="/contact"
                className="text-[#EAE3D8]/85 hover:text-[#C3A36B] transition-colors"
              >
                Customer Support
              </Link>
            </div>
          </div>

          {/* Collections */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="font-serif text-lg text-[#C3A36B]">Collections</h3>
            <ul className="space-y-2.5 text-sm text-[#EAE3D8]/80">
              <li>
                <Link href="/men" className="hover:text-[#C3A36B] transition-colors">
                  Men&apos;s Collection
                </Link>
              </li>
              <li>
                <Link href="/women" className="hover:text-[#C3A36B] transition-colors">
                  Women&apos;s Collection
                </Link>
              </li>
              <li>
                <Link href="/shoes" className="hover:text-[#C3A36B] transition-colors">
                  Shop Shoes
                </Link>
              </li>
              <li>
                <Link href="/slippers" className="hover:text-[#C3A36B] transition-colors">
                  Shop Slippers
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-[#C3A36B] transition-colors">
                  Shop All
                </Link>
              </li>
            </ul>
          </div>

          {/* Brand */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="font-serif text-lg text-[#C3A36B]">The House</h3>
            <ul className="space-y-2.5 text-sm text-[#EAE3D8]/80">
              <li>
                <Link href="/about" className="hover:text-[#C3A36B] transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#C3A36B] transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/account" className="hover:text-[#C3A36B] transition-colors">
                  My Account
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-[#C3A36B] transition-colors">
                  Admin Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Policies */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="font-serif text-lg text-[#C3A36B]">Client Care &amp; Policies</h3>
            <ul className="space-y-2.5 text-sm text-[#EAE3D8]/80">
              <li>
                <Link href="/policies/shipping" className="hover:text-[#C3A36B] transition-colors">
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link href="/policies/returns" className="hover:text-[#C3A36B] transition-colors">
                  Return &amp; Refund Policy
                </Link>
              </li>
              <li>
                <Link href="/policies/privacy" className="hover:text-[#C3A36B] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/policies/terms" className="hover:text-[#C3A36B] transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 pt-8 border-t border-[#EAE3D8]/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#EAE3D8]/60 tracking-wider">
          <p>© {new Date().getFullYear()} LUMISOLE. All rights reserved.</p>
          <p className="uppercase tracking-[0.22em] text-[#C3A36B]">
            Elegance in Every Step.
          </p>
        </div>
      </div>
    </footer>
  );
};
