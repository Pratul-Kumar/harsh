import React from 'react';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { ShieldAlert } from 'lucide-react';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getDemoOrders, getDemoProducts } from '@/data/store';
import { AdminDashboardClient } from '@/components/admin/AdminDashboardClient';
import { AdminLoginForm } from '@/components/admin/AdminLoginForm';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const supabase = await createServerSupabaseClient();
  const admin = createAdminSupabaseClient();

  if (!supabase || !admin) {
    const cookieStore = await cookies();
    const isDemoAdmin = cookieStore.get('lumisole_admin_demo')?.value === '1';

    if (!isDemoAdmin) {
      return <AdminLoginForm />;
    }

    return (
      <AdminDashboardClient
        initialProducts={getDemoProducts()}
        initialOrders={getDemoOrders()}
        adminEmail="test@12"
        demoMode
      />
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="min-h-[75vh] bg-[#F5F1E9] flex items-center justify-center px-4 py-16">
        <div className="max-w-md bg-[#FFFFFF] border border-[#E6DED1] p-10 text-center space-y-5">
          <ShieldAlert className="w-10 h-10 text-[#C3A36B] mx-auto" strokeWidth={1.4} />
          <h1 className="font-serif text-3xl text-[#44372D]">Sign In Required</h1>
          <p className="text-sm text-[#8B8175]">
            Only authenticated administrators can access the LUMISOLE Admin Dashboard.
          </p>
          <Link
            href="/login"
            className="inline-block px-7 py-3.5 bg-[#44372D] text-[#F5F1E9] text-xs tracking-[0.18em] uppercase"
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
      <div className="min-h-[75vh] bg-[#F5F1E9] flex items-center justify-center px-4 py-16">
        <div className="max-w-md bg-[#FFFFFF] border border-[#E6DED1] p-10 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-[#9E3B33] mx-auto" strokeWidth={1.4} />
          <h1 className="font-serif text-3xl text-[#44372D]">Access Restricted</h1>
          <p className="text-sm text-[#8B8175]">
            Your account ({user.email}) does not have administrator privileges.
          </p>
          <Link
            href="/"
            className="inline-block px-7 py-3.5 border border-[#44372D] text-[#44372D] text-xs tracking-[0.18em] uppercase"
          >
            Return to Storefront
          </Link>
        </div>
      </div>
    );
  }

  const { data: ordersData } = await admin
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false });

  return (
    <AdminDashboardClient
      initialProducts={getDemoProducts()}
      initialOrders={(ordersData as never[]) ?? []}
      adminEmail={user.email ?? 'Admin'}
    />
  );
}
