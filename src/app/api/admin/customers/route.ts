import { requireAdmin } from '@/lib/auth/adminGuard';
import { apiError, apiSuccess, logServerError } from '@/lib/utils/api';

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return apiError(auth.error, auth.status);

  try {
    const url = new URL(request.url);
    const q = url.searchParams.get('q')?.trim().toLowerCase() ?? '';
    const rawLimit = Number(url.searchParams.get('limit') ?? 50);
    const limit = Number.isFinite(rawLimit)
      ? Math.max(1, Math.min(Math.floor(rawLimit), 100))
      : 50;

    // Fetch profiles and batch-fetch orders in 2 queries (zero N+1)
    const [{ data: profiles, error: profErr }, { data: orders, error: ordErr }] =
      await Promise.all([
        auth.admin
          .from('profiles')
          .select('id, email, full_name, mobile, role, created_at')
          .order('created_at', { ascending: false })
          .limit(limit),
        auth.admin
          .from('orders')
          .select('id, order_number, user_id, customer_email, total_amount, order_status, created_at')
          .order('created_at', { ascending: false }),
      ]);

    if (profErr || ordErr) {
      logServerError('GET /api/admin/customers', profErr || ordErr);
      return apiError('Unable to load customers.', 500);
    }

    const ordersByUser = new Map<
      string,
      Array<{
        id: string;
        orderNumber: string;
        totalAmount: number;
        orderStatus: string;
        createdAt: string;
      }>
    >();

    for (const o of orders ?? []) {
      const key = String(o.user_id || o.customer_email || '').toLowerCase();
      if (!key) continue;
      const list = ordersByUser.get(key) ?? [];
      list.push({
        id: String(o.id),
        orderNumber: String(o.order_number),
        totalAmount: Number(o.total_amount ?? 0),
        orderStatus: String(o.order_status ?? 'Pending'),
        createdAt: String(o.created_at),
      });
      ordersByUser.set(key, list);
    }

    let customers = (profiles ?? []).map((p) => {
      const byId = ordersByUser.get(String(p.id).toLowerCase()) ?? [];
      const byEmail =
        byId.length > 0
          ? byId
          : ordersByUser.get(String(p.email).toLowerCase()) ?? [];
      const validOrders = byEmail.filter((o) => o.orderStatus !== 'Cancelled');
      const totalSpent = validOrders.reduce((s, o) => s + o.totalAmount, 0);
      return {
        id: String(p.id),
        email: String(p.email),
        fullName: p.full_name || 'Customer',
        mobile: p.mobile || '—',
        role: p.role || 'customer',
        createdAt: String(p.created_at),
        totalOrders: byEmail.length,
        totalSpent,
        orders: byEmail.slice(0, 10),
      };
    });

    if (q) {
      customers = customers.filter(
        (c) =>
          c.fullName.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.mobile.includes(q)
      );
    }

    return apiSuccess({ customers });
  } catch (err) {
    logServerError('GET /api/admin/customers', err);
    return apiError('Unable to load customers.', 500);
  }
}
