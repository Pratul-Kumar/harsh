import { z } from 'zod';
import { requireAdmin, recordAuditLog } from '@/lib/auth/adminGuard';
import { productAdminSchema } from '@/lib/validations/schemas';
import { apiError, apiSuccess, logServerError } from '@/lib/utils/api';

function isValidImageUrl(val: string): boolean {
  const trimmed = val.trim();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/')
  );
}

const productPatchSchema = z.object({
  id: z.string().trim().min(1, 'Product ID is required').max(120),
  name: z.string().trim().min(2).max(120).optional(),
  category: z.enum(['shoes', 'slippers']).optional(),
  gender: z.enum(['men', 'women', 'unisex']).optional(),
  subcategory: z.string().trim().min(2).max(60).optional(),
  description: z.string().trim().min(10).max(2000).optional(),
  price: z.coerce.number().int().min(100).max(500000).optional(),
  originalPrice: z.coerce.number().int().min(100).max(500000).optional(),
  status: z.enum(['active', 'draft', 'archived']).optional(),
  isNewArrival: z.boolean().optional(),
  isBestseller: z.boolean().optional(),
  images: z
    .array(z.string().trim().refine(isValidImageUrl, 'Invalid image URL'))
    .min(1)
    .max(10)
    .optional(),
});

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return apiError(auth.error, auth.status);
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = productAdminSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        parsed.error.issues[0]?.message || 'Invalid product payload.',
        400
      );
    }

    const slug = `${parsed.data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${Date.now().toString(36)}`;

    const original = parsed.data.originalPrice ?? parsed.data.price;
    const discount =
      original > parsed.data.price
        ? Math.round(((original - parsed.data.price) / original) * 100)
        : 0;

    const images = (parsed.data.images ?? []).filter(isValidImageUrl);

    const { data, error } = await auth.admin
      .from('products')
      .insert({
        slug,
        name: parsed.data.name,
        category_slug: parsed.data.category,
        gender: parsed.data.gender,
        subcategory: parsed.data.subcategory,
        description: parsed.data.description,
        price: parsed.data.price,
        original_price: original,
        discount_percent: discount,
        color: parsed.data.color,
        color_hex: parsed.data.colorHex,
        status: parsed.data.status,
        is_new_arrival: parsed.data.isNewArrival,
        is_bestseller: parsed.data.isBestseller,
        is_sample: false,
      })
      .select()
      .single();

    if (error || !data) {
      logServerError('POST /api/admin/products', error);
      return apiError('Unable to create product.', 500);
    }

    if (images.length > 0) {
      await auth.admin.from('product_images').insert(
        images.map((url, idx) => ({
          product_id: data.id,
          url,
          alt_text: parsed.data.name,
          sort_order: idx,
        }))
      );
    }

    const defaultSizes =
      parsed.data.category === 'slippers'
        ? ['UK 5', 'UK 6', 'UK 7', 'UK 8', 'UK 9']
        : ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10'];

    const skuPrefix = slug.replace(/[^a-z0-9]/gi, '').slice(0, 6).toUpperCase();
    const { data: insertedVariants } = await auth.admin
      .from('product_variants')
      .insert(
        defaultSizes.map((sz) => ({
          product_id: data.id,
          size: sz,
          colour: parsed.data.color,
          sku: `LUM-${skuPrefix}-${sz.replace(/\s+/g, '')}`,
          stock: 10,
        }))
      )
      .select();

    const mappedVariants = (insertedVariants ?? []).map((v) => ({
      id: String(v.id),
      size: String(v.size),
      colour: v.colour ?? parsed.data.color,
      sku: String(v.sku ?? ''),
      stock: Number(v.stock ?? 10),
      reservedQuantity: 0,
      lowStockThreshold: 5,
      isActive: true,
    }));

    await recordAuditLog({
      admin: auth.admin,
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: 'product.create',
      entityType: 'product',
      entityId: data.id,
      details: { name: parsed.data.name, price: parsed.data.price },
    });

    return apiSuccess(
      {
        product: {
          id: data.id,
          slug: data.slug,
          name: data.name,
          category: parsed.data.category,
          gender: parsed.data.gender,
          subcategory: parsed.data.subcategory,
          description: parsed.data.description,
          details: [],
          images: images.length > 0 ? images : ['/images/products/shoe-loafer-espresso.jpg'],
          price: parsed.data.price,
          originalPrice: original,
          discountPercent: discount,
          color: parsed.data.color,
          colorHex: parsed.data.colorHex,
          variants: mappedVariants,
          status: parsed.data.status,
          isNewArrival: parsed.data.isNewArrival,
          isBestseller: parsed.data.isBestseller,
          popularityScore: 0,
          isSample: false,
          createdAt: data.created_at,
        },
      },
      201
    );
  } catch (err) {
    logServerError('POST /api/admin/products', err);
    return apiError('Invalid request body.', 400);
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return apiError(auth.error, auth.status);
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = productPatchSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        parsed.error.issues[0]?.message || 'Invalid product update payload.',
        400
      );
    }

    const { id, images, ...fields } = parsed.data;
    const updates: Record<string, unknown> = {};

    if (fields.name !== undefined) updates.name = fields.name;
    if (fields.category !== undefined) updates.category_slug = fields.category;
    if (fields.gender !== undefined) updates.gender = fields.gender;
    if (fields.subcategory !== undefined) updates.subcategory = fields.subcategory;
    if (fields.description !== undefined) updates.description = fields.description;
    if (fields.status !== undefined) updates.status = fields.status;
    if (fields.isNewArrival !== undefined) updates.is_new_arrival = fields.isNewArrival;
    if (fields.isBestseller !== undefined) updates.is_bestseller = fields.isBestseller;

    if (fields.price !== undefined) {
      updates.price = fields.price;
      const original = fields.originalPrice ?? fields.price;
      updates.original_price = original;
      updates.discount_percent =
        original > fields.price
          ? Math.round(((original - fields.price) / original) * 100)
          : 0;
    } else if (fields.originalPrice !== undefined) {
      updates.original_price = fields.originalPrice;
    }

    if (Object.keys(updates).length > 0) {
      updates.updated_at = new Date().toISOString();
      const { error: prodErr } = await auth.admin
        .from('products')
        .update(updates)
        .eq('id', id);

      if (prodErr) {
        logServerError('PATCH /api/admin/products update', prodErr);
        return apiError('Unable to update product details.', 500);
      }
    }

    if (images && images.length > 0) {
      await auth.admin.from('product_images').delete().eq('product_id', id);
      const { error: imgErr } = await auth.admin.from('product_images').insert(
        images.map((url, idx) => ({
          product_id: id,
          url,
          sort_order: idx,
        }))
      );

      if (imgErr) {
        logServerError('PATCH /api/admin/products images', imgErr);
        return apiError('Unable to update product images.', 500);
      }
    }

    await recordAuditLog({
      admin: auth.admin,
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: 'product.update',
      entityType: 'product',
      entityId: id,
      details: { updatedFields: Object.keys(updates), imageCount: images?.length },
    });

    return apiSuccess({ id, ...fields, ...(images ? { images } : {}) });
  } catch (err) {
    logServerError('PATCH /api/admin/products', err);
    return apiError('Invalid request body.', 400);
  }
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return apiError(auth.error, auth.status);
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return apiError('Product ID required.', 400);
  }

  const { error } = await auth.admin.from('products').delete().eq('id', id);
  if (error) {
    logServerError('DELETE /api/admin/products', error);
    return apiError('Unable to delete product.', 500);
  }

  await recordAuditLog({
    admin: auth.admin,
    actorId: auth.user.id,
    actorEmail: auth.user.email,
    action: 'product.delete',
    entityType: 'product',
    entityId: id,
  });

  return apiSuccess({ deleted: true });
}
