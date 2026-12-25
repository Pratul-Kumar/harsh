import { z } from 'zod';
import { requireAdmin, recordAuditLog } from '@/lib/auth/adminGuard';
import { getLiveProducts } from '@/lib/products/catalogue';
import { invalidateStorefrontCache } from '@/lib/cache/redis';
import {
  adjustDemoVariantStock,
  getDemoInventoryMovements,
} from '@/lib/inventory/storeInventory';
import { apiError, apiSuccess, logServerError } from '@/lib/utils/api';

const adjustSchema = z
  .object({
    productId: z.string().trim().min(1).max(120),
    size: z.string().trim().min(1).max(30),
    action: z.enum(['add', 'reduce', 'set', 'threshold']),
    quantity: z.coerce.number().int().max(100000).optional(),
    lowStockThreshold: z.coerce.number().int().min(0).max(1000).optional(),
    reason: z.string().trim().max(200).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.action === 'reduce' && (!data.reason || data.reason.trim().length < 2)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'A reason is required when reducing stock.',
        path: ['reason'],
      });
    }
  });

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return apiError(auth.error, auth.status);
  }

  try {
    const { data: dbVariants, error: varErr } = await auth.admin
      .from('product_variants')
      .select('*, products(name, category_slug, color, product_images(url, sort_order))')
      .order('product_id');

    const { data: dbMovements } = await auth.admin
      .from('inventory_movements')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    if (!varErr && dbVariants && dbVariants.length > 0) {
      const variants = dbVariants.map((v) => {
        const prod = Array.isArray(v.products) ? v.products[0] : v.products;
        const imgs = Array.isArray(prod?.product_images) ? prod.product_images : [];
        const sortedImgs = [...imgs].sort(
          (a: { sort_order?: number }, b: { sort_order?: number }) =>
            (a.sort_order ?? 0) - (b.sort_order ?? 0)
        );
        const stock = Number(v.stock ?? 0);
        const reserved = Number(v.reserved_quantity ?? 0);
        const threshold = Number(v.low_stock_threshold ?? 5);
        return {
          id: String(v.id),
          productId: String(v.product_id),
          productName: prod?.name ?? 'Product',
          productImage: sortedImgs[0]?.url ?? '/images/products/shoe-loafer-espresso.jpg',
          category: prod?.category_slug ?? 'shoes',
          color: v.colour ?? prod?.color ?? '',
          size: String(v.size),
          sku: String(v.sku ?? ''),
          stock,
          reservedQuantity: reserved,
          availableStock: Math.max(0, stock - reserved),
          lowStockThreshold: threshold,
          isActive: Boolean(v.is_active ?? true),
        };
      });

      const movements = (dbMovements ?? []).map((m) => ({
        id: String(m.id),
        variantId: m.variant_id ? String(m.variant_id) : undefined,
        productId: m.product_id ? String(m.product_id) : undefined,
        productName: String(m.product_name ?? ''),
        size: String(m.size ?? ''),
        movementType: m.movement_type,
        quantity: Number(m.quantity ?? 0),
        previousQuantity: Number(m.previous_quantity ?? 0),
        newQuantity: Number(m.new_quantity ?? 0),
        referenceType: m.reference_type ?? undefined,
        referenceId: m.reference_id ?? undefined,
        reason: m.reason ?? undefined,
        createdByEmail: m.created_by_email ?? undefined,
        createdAt: String(m.created_at ?? new Date().toISOString()),
      }));

      return apiSuccess({ variants, movements });
    }

    // Fallback to live products (which merge Supabase product IDs with sample variants)
    const products = await getLiveProducts();
    const variants = products.flatMap((p) =>
      p.variants.map((v) => {
        const reserved = v.reservedQuantity ?? 0;
        const threshold = v.lowStockThreshold ?? 5;
        return {
          id: v.id ?? `${p.id}-${v.size}`,
          productId: p.id,
          productName: p.name,
          productImage: p.images[0] ?? '/images/products/shoe-loafer-espresso.jpg',
          category: p.category,
          color: v.colour ?? p.color,
          size: v.size,
          sku: v.sku,
          stock: v.stock,
          reservedQuantity: reserved,
          availableStock: Math.max(0, v.stock - reserved),
          lowStockThreshold: threshold,
          isActive: v.isActive ?? true,
        };
      })
    );

    const movements = (dbMovements ?? []).map((m) => ({
      id: String(m.id),
      variantId: m.variant_id ? String(m.variant_id) : undefined,
      productId: m.product_id ? String(m.product_id) : undefined,
      productName: String(m.product_name ?? ''),
      size: String(m.size ?? ''),
      movementType: m.movement_type,
      quantity: Number(m.quantity ?? 0),
      previousQuantity: Number(m.previous_quantity ?? 0),
      newQuantity: Number(m.new_quantity ?? 0),
      referenceType: m.reference_type ?? undefined,
      referenceId: m.reference_id ?? undefined,
      reason: m.reason ?? undefined,
      createdByEmail: m.created_by_email ?? undefined,
      createdAt: String(m.created_at ?? new Date().toISOString()),
    }));

    return apiSuccess({
      variants,
      movements: movements.length > 0 ? movements : getDemoInventoryMovements(),
    });
  } catch (err) {
    logServerError('GET /api/admin/inventory', err);
    return apiError('Unable to load inventory.', 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return apiError(auth.error, auth.status);
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = adjustSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        parsed.error.issues[0]?.message || 'Invalid stock adjustment payload.',
        400
      );
    }

    const { productId, size, action, quantity, lowStockThreshold } = parsed.data;
    const reason =
      parsed.data.reason?.trim() ||
      (action === 'add'
        ? 'Stock replenishment'
        : action === 'set'
        ? 'Stock count reconciliation'
        : 'Threshold update');

    // Check if product_variants row exists in Supabase; if missing, auto-seed from live/sample product
    let { data: variantRow } = await auth.admin
      .from('product_variants')
      .select('*, products(name)')
      .eq('product_id', productId)
      .eq('size', size)
      .maybeSingle();

    if (!variantRow) {
      const liveProd = (await getLiveProducts()).find((p) => p.id === productId);
      const sampleVar = liveProd?.variants.find((v) => v.size === size);
      if (liveProd && sampleVar) {
        const { data: seeded } = await auth.admin
          .from('product_variants')
          .upsert(
            {
              product_id: productId,
              size,
              sku: sampleVar.sku,
              stock: sampleVar.stock,
            },
            { onConflict: 'product_id,size' }
          )
          .select('*, products(name)')
          .maybeSingle();
        if (seeded) {
          variantRow = seeded;
        }
      }
    }

    if (variantRow) {
      const currentStock = Number(variantRow.stock ?? 0);
      const reserved = Number(variantRow.reserved_quantity ?? 0);
      const prodObj = Array.isArray(variantRow.products)
        ? variantRow.products[0]
        : variantRow.products;
      const productName = prodObj?.name ?? 'Product';

      if (action === 'threshold') {
        const nextThreshold = Math.max(0, lowStockThreshold ?? 5);
        const { error: thrErr } = await auth.admin
          .from('product_variants')
          .update({ low_stock_threshold: nextThreshold, updated_at: new Date().toISOString() })
          .eq('id', variantRow.id);
        if (thrErr) {
          return apiError('Unable to update low-stock threshold.', 500);
        }
        return apiSuccess({ newStock: currentStock, lowStockThreshold: nextThreshold });
      }

      const qty = quantity ?? 0;
      if (qty < 0) {
        return apiError('Quantity cannot be negative.', 400);
      }

      let nextStock = currentStock;
      let delta = 0;
      let movementType: 'restock' | 'adjustment' = 'adjustment';

      if (action === 'add') {
        if (qty <= 0) return apiError('Quantity to add must be greater than zero.', 400);
        nextStock = currentStock + qty;
        delta = qty;
        movementType = 'restock';
      } else if (action === 'reduce') {
        if (qty <= 0) return apiError('Quantity to reduce must be greater than zero.', 400);
        nextStock = currentStock - qty;
        delta = -qty;
      } else {
        nextStock = qty;
        delta = nextStock - currentStock;
      }

      if (nextStock < 0) {
        return apiError('Stock cannot be negative.', 400);
      }
      if (nextStock < reserved) {
        return apiError(`Stock cannot be less than reserved quantity (${reserved}).`, 400);
      }

      // Optimistic concurrency check: ensure stock hasn't changed concurrently
      const { data: updatedRow, error: updErr } = await auth.admin
        .from('product_variants')
        .update({ stock: nextStock, updated_at: new Date().toISOString() })
        .eq('id', variantRow.id)
        .eq('stock', currentStock)
        .select('id, stock')
        .maybeSingle();

      if (updErr || !updatedRow) {
        logServerError('POST /api/admin/inventory update', updErr);
        return apiError('Concurrent stock update detected or database error. Please retry.', 409);
      }

      await auth.admin.from('inventory_movements').insert({
        variant_id: variantRow.id,
        product_id: productId,
        product_name: productName,
        size,
        movement_type: movementType,
        quantity: delta,
        previous_quantity: currentStock,
        new_quantity: nextStock,
        reference_type: 'manual',
        reason,
        created_by: auth.user.id,
        created_by_email: auth.user.email ?? null,
      });

      await recordAuditLog({
        admin: auth.admin,
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: `inventory.${action}`,
        entityType: 'product_variant',
        entityId: String(variantRow.id),
        details: { productId, size, previous: currentStock, next: nextStock, reason },
      });

      await invalidateStorefrontCache();

      return apiSuccess({
        newStock: nextStock,
        lowStockThreshold: Number(variantRow.low_stock_threshold ?? 5),
      });
    }

    // Fallback to in-memory catalogue variants when Supabase product_variants aren't seeded
    const demoRes = adjustDemoVariantStock({
      productId,
      size,
      action,
      quantity,
      lowStockThreshold,
      reason,
      actorEmail: auth.user.email ?? undefined,
    });

    if (!demoRes.ok) {
      return apiError(demoRes.error, 400);
    }

    await recordAuditLog({
      admin: auth.admin,
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: `inventory.${action}`,
      entityType: 'product_variant',
      entityId: `${productId}:${size}`,
      details: { productId, size, next: demoRes.newStock, reason },
    });

    await invalidateStorefrontCache();

    return apiSuccess({
      newStock: demoRes.newStock,
      lowStockThreshold: demoRes.lowStockThreshold,
    });
  } catch (err) {
    logServerError('POST /api/admin/inventory', err);
    return apiError('Invalid inventory request.', 400);
  }
}
