import React from 'react';
import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getLiveProducts } from '@/lib/products/catalogue';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { AdminShell } from '@/components/admin/AdminShell';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createServerSupabaseClient();
  const admin = createAdminSupabaseClient();

  if (!supabase || !admin) {
    return (
      <div className="min-h-screen bg-[#F5F1E9] flex items-center justify-center px-4 py-16">
        <div className="max-w-lg w-full bg-[#FFFFFF] border border-[#E6DED1] rounded-[6px] p-10 text-center space-y-5">
          <BrandLogo variant="emblem" className="mx-auto" />
          <ShieldAlert className="w-8 h-8 text-[#C3A36B] mx-auto" strokeWidth={1.4} />
          <p className="text-[11px] tracking-[0.22em] uppercase text-[#C3A36B] font-semibold">
            Protected Administration
          </p>
          <h1 className="font-serif text-3xl text-[#44372D]">
            Supabase Configuration Required
          </h1>
          <p className="text-sm text-[#8B8175] leading-relaxed">
            Configure <code className="text-[#44372D]">NEXT_PUBLIC_SUPABASE_URL</code>,{' '}
            <code className="text-[#44372D]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, and{' '}
            <code className="text-[#44372D]">SUPABASE_SERVICE_ROLE_KEY</code> on the server
            and sign in with a verified administrator account.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              href="/login"
              className="px-7 py-3.5 bg-[#44372D] text-[#F5F1E9] text-xs tracking-[0.18em] uppercase rounded-[5px]"
            >
              Sign In
            </Link>
            <Link
              href="/"
              className="px-7 py-3.5 border border-[#44372D] text-[#44372D] text-xs tracking-[0.18em] uppercase rounded-[5px]"
            >
              Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F5F1E9] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-[#FFFFFF] border border-[#E6DED1] rounded-[6px] p-10 text-center space-y-5">
          <BrandLogo variant="emblem" className="mx-auto" />
          <h1 className="font-serif text-3xl text-[#44372D]">Administrator Sign In</h1>
          <p className="text-sm text-[#8B8175]">
            Only authenticated administrators can access the LUMISOLE Admin Console.
          </p>
          <Link
            href="/login"
            className="inline-block px-7 py-3.5 bg-[#44372D] text-[#F5F1E9] text-xs tracking-[0.18em] uppercase rounded-[5px]"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  const { data: profile } = await admin
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-[#F5F1E9] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-[#FFFFFF] border border-[#E6DED1] rounded-[6px] p-10 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-[#9E3B33] mx-auto" strokeWidth={1.4} />
          <h1 className="font-serif text-3xl text-[#44372D]">Access Restricted</h1>
          <p className="text-sm text-[#8B8175]">
            Your account ({user.email}) does not have administrator privileges.
          </p>
          <Link
            href="/"
            className="inline-block px-7 py-3.5 border border-[#44372D] text-[#44372D] text-xs tracking-[0.18em] uppercase rounded-[5px]"
          >
            Return to Storefront
          </Link>
        </div>
      </div>
    );
  }

  const [{ count: pendingOrderCount }, liveProducts] = await Promise.all([
    admin
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('order_status', 'Pending'),
    getLiveProducts(),
  ]);

  const lowStockAlertCount = liveProducts.reduce(
    (sum, p) =>
      sum +
      p.variants.filter((v) => v.stock <= (v.lowStockThreshold ?? 5)).length,
    0
  );

  return (
    <AdminShell
      adminEmail={user.email ?? 'Admin'}
      lowStockAlertCount={lowStockAlertCount}
      pendingOrderCount={pendingOrderCount ?? 0}
    >
      {children}
    </AdminShell>
  );
}
