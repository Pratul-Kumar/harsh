'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Boxes,
  ShoppingCart,
  Users,
  TicketPercent,
  MessageSquareQuote,
  LayoutTemplate,
  BarChart3,
  Settings,
  ShieldCheck,
  Menu,
  X,
  Bell,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Search,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { createClient } from '@/lib/supabase/client';

export const ADMIN_NAV_ITEMS = [
  { label: 'Overview', href: '/admin', icon: LayoutDashboard, exact: true },
  { label: 'Products', href: '/admin/products', icon: Package },
  { label: 'Categories', href: '/admin/categories', icon: FolderTree },
  { label: 'Inventory', href: '/admin/inventory', icon: Boxes },
  { label: 'Orders', href: '/admin/orders', icon: ShoppingCart },
  { label: 'Customers', href: '/admin/customers', icon: Users },
  { label: 'Coupons & Discounts', href: '/admin/coupons', icon: TicketPercent },
  { label: 'Reviews', href: '/admin/reviews', icon: MessageSquareQuote },
  { label: 'Homepage Management', href: '/admin/homepage', icon: LayoutTemplate },
  { label: 'Analytics & Reports', href: '/admin/analytics', icon: BarChart3 },
  { label: 'Settings', href: '/admin/settings', icon: Settings },
  { label: 'Admin Users & Permissions', href: '/admin/permissions', icon: ShieldCheck },
] as const;

interface AdminShellProps {
  adminEmail: string;
  lowStockAlertCount?: number;
  pendingOrderCount?: number;
  children: React.ReactNode;
}

export const AdminShell: React.FC<AdminShellProps> = ({
  adminEmail,
  lowStockAlertCount = 0,
  pendingOrderCount = 0,
  children,
}) => {
  const pathname = usePathname() || '/admin';
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickJump, setQuickJump] = useState('');

  const activeItem =
    ADMIN_NAV_ITEMS.find((item) =>
      'exact' in item && item.exact
        ? pathname === item.href
        : pathname === item.href || pathname.startsWith(`${item.href}/`)
    ) ?? ADMIN_NAV_ITEMS[0];

  const totalAlerts = lowStockAlertCount + pendingOrderCount;

  const handleSignOut = async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push('/login');
    router.refresh();
  };

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickJump.trim();
    if (!q) return;
    router.push(`/admin/products?q=${encodeURIComponent(q)}`);
    setQuickJump('');
  };

  const SidebarContent = (isMobile: boolean) => (
    <div className="flex flex-col h-full bg-[#FFFFFF] border-r border-[#E6DED1]">
      <div className="h-16 px-4 border-b border-[#E6DED1] flex items-center justify-between gap-2 shrink-0">
        <Link
          href="/admin"
          onClick={() => isMobile && setMobileOpen(false)}
          className="flex items-center gap-2 min-w-0"
        >
          {collapsed && !isMobile ? (
            <BrandLogo variant="emblem" />
          ) : (
            <BrandLogo variant="header" />
          )}
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="p-1.5 text-[#8B8175] hover:text-[#44372D]"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((p) => !p)}
            className="p-1.5 rounded-[4px] text-[#8B8175] hover:text-[#44372D] hover:bg-[#F5F1E9]"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label="Admin Navigation">
        {ADMIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            'exact' in item && item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => isMobile && setMobileOpen(false)}
              title={collapsed && !isMobile ? item.label : undefined}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-[5px] text-xs tracking-[0.06em] transition-colors ${
                active
                  ? 'bg-[#44372D] text-[#F5F1E9] font-semibold'
                  : 'text-[#44372D]/80 hover:bg-[#F5F1E9] hover:text-[#44372D]'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${active ? 'text-[#C3A36B]' : 'text-[#8B8175]'}`}
                strokeWidth={1.6}
              />
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#E6DED1] space-y-2 shrink-0">
        <Link
          href="/"
          className="flex items-center justify-center gap-2 px-3 py-2 rounded-[5px] border border-[#E6DED1] text-[11px] uppercase tracking-[0.14em] text-[#44372D] hover:border-[#C3A36B]"
        >
          <ExternalLink className="w-3.5 h-3.5 text-[#C3A36B] shrink-0" />
          {(!collapsed || isMobile) && <span>View Storefront</span>}
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F1E9] text-[#44372D] flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[260px]'
        }`}
      >
        {SidebarContent(false)}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#44372D]/45"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">
            {SidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Unified Top Header */}
        <header className="sticky top-0 z-40 h-16 bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#E6DED1] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-[5px] text-[#44372D] hover:bg-[#F5F1E9]"
              aria-label="Open admin menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-[#8B8175]">
                <Link href="/admin" className="hover:text-[#44372D]">
                  Admin
                </Link>
                {activeItem.href !== '/admin' && (
                  <>
                    <span>/</span>
                    <span className="text-[#C3A36B] font-semibold truncate">
                      {activeItem.label}
                    </span>
                  </>
                )}
              </div>
              <p className="text-sm font-medium text-[#44372D] truncate">
                {activeItem.label}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <form onSubmit={handleQuickSearch} className="hidden md:flex items-center">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-[5px] border border-[#E6DED1] bg-[#F5F1E9]/50 focus-within:border-[#C3A36B]">
                <Search className="w-3.5 h-3.5 text-[#8B8175]" />
                <input
                  type="search"
                  value={quickJump}
                  onChange={(e) => setQuickJump(e.target.value)}
                  placeholder="Search products or SKU..."
                  className="bg-transparent text-xs text-[#44372D] placeholder:text-[#8B8175] w-44 focus:outline-none"
                />
              </div>
            </form>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((p) => !p)}
                aria-label="Admin notifications"
                className="relative p-2 rounded-[5px] border border-[#E6DED1] text-[#44372D] hover:border-[#C3A36B]"
              >
                <Bell className="w-4 h-4" strokeWidth={1.6} />
                {totalAlerts > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#9E3B33] text-[#FFFFFF] text-[9px] font-semibold flex items-center justify-center">
                    {totalAlerts}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-[#FFFFFF] border border-[#E6DED1] rounded-[6px] shadow-xl p-4 space-y-2.5 z-50 text-xs">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-[#8B8175] font-semibold">
                    Operational Alerts
                  </p>
                  <Link
                    href="/admin/orders?status=Pending"
                    onClick={() => setNotifOpen(false)}
                    className="block p-2.5 rounded-[4px] bg-[#F5F1E9]/70 hover:bg-[#EAE3D8]"
                  >
                    <span className="font-semibold text-[#44372D]">
                      {pendingOrderCount} Pending Orders
                    </span>
                    <span className="block text-[11px] text-[#8B8175]">
                      Review and confirm incoming COD orders
                    </span>
                  </Link>
                  <Link
                    href="/admin/inventory?lowStock=true"
                    onClick={() => setNotifOpen(false)}
                    className="block p-2.5 rounded-[4px] bg-[#F5F1E9]/70 hover:bg-[#EAE3D8]"
                  >
                    <span className="font-semibold text-[#44372D]">
                      {lowStockAlertCount} Low / Out-of-Stock Variants
                    </span>
                    <span className="block text-[11px] text-[#8B8175]">
                      Replenish size &amp; colour variants
                    </span>
                  </Link>
                </div>
              )}
            </div>

            <div className="hidden sm:flex flex-col items-end leading-tight pl-2 border-l border-[#E6DED1]">
              <span className="text-[10px] uppercase tracking-[0.16em] text-[#C3A36B] font-semibold">
                Administrator
              </span>
              <span className="text-xs text-[#44372D] max-w-[160px] truncate">
                {adminEmail}
              </span>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[5px] border border-[#E6DED1] text-[11px] uppercase tracking-[0.12em] text-[#44372D] hover:border-[#44372D]"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
