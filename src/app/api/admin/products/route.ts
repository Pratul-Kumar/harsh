import { z } from 'zod';
import { requireAdmin, recordAuditLog } from '@/lib/auth/adminGuard';
import { productAdminSchema } from '@/lib/validations/schemas';
import { invalidateStorefrontCache } from '@/lib/cache/redis';
import { getLiveProducts } from '@/lib/products/catalogue';
import { apiError, apiSuccess, logServerError } from '@/lib/utils/api';

function isValidImageUrl(val: string): boolean {
  const trimmed = val.trim();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/')
  );
}

const variantInputSchema = z.object({
  id: z.string().trim().optional(),
  colour: z.string().trim().min(1).max(60).default('Default'),
  size: z.string().trim().min(1).max(30),
  sku: z.string().trim().min(1).max(60),
  stock: z.coerce.number().int().min(0).max(100000).default(0),
  isActive: z.boolean().default(true),
});

const productCreateSchema = productAdminSchema.extend({
  sku: z.string().trim().max(60).optional(),
  seoTitle: z.string().trim().max(120).optional(),
  seoDescription: z.string().trim().max(300).optional(),
  seoKeywords: z.string().trim().max(200).optional(),
  variants: z.array(variantInputSchema).max(60).optional(),
});

const productPatchSchema = z.object({
  id: z.string().trim().min(1).max(120).optional(),
  bulkIds: z.array(z.string().trim().min(1)).max(100).optional(),
  name: z.string().trim().min(2).max(120).optional(),
  sku: z.string().trim().max(60).optional(),
  category: z.enum(['shoes', 'slippers']).optional(),
  gender: z.enum(['men', 'women', 'unisex']).optional(),
  subcategory: z.string().trim().min(2).max(60).optional(),
  description: z.string().trim().min(10).max(2000).optional(),
  price: z.coerce.number().int().min(100).max(500000).optional(),
  originalPrice: z.coerce.number().int().min(100).max(500000).optional(),
  color: z.string().trim().min(2).max(60).optional(),
  colorHex: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  status: z.enum(['active', 'draft', 'archived']).optional(),
  isNewArrival: z.boolean().optional(),
  isBestseller: z.boolean().optional(),
  seoTitle: z.string().trim().max(120).optional(),
  seoDescription: z.string().trim().max(300).optional(),
  seoKeywords: z.string().trim().max(200).optional(),
  images: z
    .array(z.string().trim().refine(isValidImageUrl, 'Invalid image URL'))
    .min(1)
    .max(10)
    .optional(),
  variants: z.array(variantInputSchema).min(1).max(80).optional(),
});

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return apiError(auth.error, auth.status);

  const products = await getLiveProducts();
  return apiSuccess({ products });
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return apiError(auth.error, auth.status);
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = productCreateSchema.safeParse(body);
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

    const baseRow = {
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
    };

    let { data, error } = await auth.admin
      .from('products')
      .insert({
        ...baseRow,
        sku: parsed.data.sku || `LS-${slug.slice(0, 6).toUpperCase()}`,
        seo_title: parsed.data.seoTitle || null,
        seo_description: parsed.data.seoDescription || null,
        seo_keywords: parsed.data.seoKeywords || null,
      })
      .select()
      .single();

    if (error && (error.code === '42703' || error.code === 'PGRST204')) {
      const fallback = await auth.admin
        .from('products')
        .insert(baseRow)
        .select()
        .single();
      data = fallback.data;
      error = fallback.error;
    }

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

    const variantRows =
      parsed.data.variants && parsed.data.variants.length > 0
        ? parsed.data.variants.map((v) => ({
            product_id: data.id,
            size: v.size,
            colour: v.colour,
            sku: v.sku,
            stock: v.stock,
            is_active: v.isActive,
          }))
        : defaultSizes.map((sz) => ({
            product_id: data.id,
            size: sz,
            colour: parsed.data.color,
            sku: `LUM-${skuPrefix}-${sz.replace(/\s+/g, '')}`,
            stock: 10,
            is_active: true,
          }));

    const initialVarsRes = await auth.admin
      .from('product_variants')
      .insert(variantRows)
      .select();
    let insertedVariants = initialVarsRes.data;
    const varErr = initialVarsRes.error;

    if (varErr && (varErr.code === '42703' || varErr.code === 'PGRST204')) {
      const simpleRows = variantRows.map(({ product_id, size, sku, stock }) => ({
        product_id,
        size,
        sku,
        stock,
      }));
      const fallbackVars = await auth.admin
        .from('product_variants')
        .insert(simpleRows)
        .select();
      insertedVariants = fallbackVars.data;
    }

    const mappedVariants = (insertedVariants ?? []).map((v) => ({
      id: String(v.id),
      size: String(v.size),
      colour: v.colour ?? parsed.data.color,
      sku: String(v.sku ?? ''),
      stock: Number(v.stock ?? 0),
      reservedQuantity: 0,
      lowStockThreshold: 5,
      isActive: Boolean(v.is_active ?? true),
    }));

    await recordAuditLog({
      admin: auth.admin,
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: 'product.create',
      entityType: 'product',
      entityId: data.id,
      details: { name: parsed.data.name, price: parsed.data.price, variantCount: mappedVariants.length },
    });

    await invalidateStorefrontCache();

    return apiSuccess(
      {
        product: {
          id: data.id,
          slug: data.slug,
          sku: data.sku ?? parsed.data.sku,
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

    // Bulk status update support
    if (parsed.data.bulkIds && parsed.data.bulkIds.length > 0 && parsed.data.status) {
      const { error: bulkErr } = await auth.admin
        .from('products')
        .update({ status: parsed.data.status, updated_at: new Date().toISOString() })
        .in('id', parsed.data.bulkIds);

      if (bulkErr) {
        logServerError('PATCH /api/admin/products bulk', bulkErr);
        return apiError('Unable to apply bulk product update.', 500);
      }

      await recordAuditLog({
        admin: auth.admin,
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: 'product.bulk_status',
        entityType: 'product',
        details: { count: parsed.data.bulkIds.length, status: parsed.data.status },
      });
      await invalidateStorefrontCache();
      return apiSuccess({ updatedCount: parsed.data.bulkIds.length, status: parsed.data.status });
    }

    const { id, images, variants, ...fields } = parsed.data;
    if (!id) {
      return apiError('Product ID is required.', 400);
    }

    const updates: Record<string, unknown> = {};
    if (fields.name !== undefined) updates.name = fields.name;
    if (fields.sku !== undefined) updates.sku = fields.sku;
    if (fields.category !== undefined) updates.category_slug = fields.category;
    if (fields.gender !== undefined) updates.gender = fields.gender;
    if (fields.subcategory !== undefined) updates.subcategory = fields.subcategory;
    if (fields.description !== undefined) updates.description = fields.description;
    if (fields.color !== undefined) updates.color = fields.color;
    if (fields.colorHex !== undefined) updates.color_hex = fields.colorHex;
    if (fields.status !== undefined) updates.status = fields.status;
    if (fields.isNewArrival !== undefined) updates.is_new_arrival = fields.isNewArrival;
    if (fields.isBestseller !== undefined) updates.is_bestseller = fields.isBestseller;
    if (fields.seoTitle !== undefined) updates.seo_title = fields.seoTitle;
    if (fields.seoDescription !== undefined) updates.seo_description = fields.seoDescription;
    if (fields.seoKeywords !== undefined) updates.seo_keywords = fields.seoKeywords;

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
      let { error: prodErr } = await auth.admin
        .from('products')
        .update(updates)
        .eq('id', id);

      if (prodErr && (prodErr.code === '42703' || prodErr.code === 'PGRST204')) {
        delete updates.sku;
        delete updates.seo_title;
        delete updates.seo_description;
        delete updates.seo_keywords;
        const retry = await auth.admin.from('products').update(updates).eq('id', id);
        prodErr = retry.error;
      }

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

    // Explicit Variant Matrix synchronization (preserving existing variants unless explicitly changed)
    if (variants && variants.length > 0) {
      for (const v of variants) {
        if (v.id && !v.id.startsWith('lum-') && !v.id.startsWith('temp-')) {
          await auth.admin
            .from('product_variants')
            .update({
              colour: v.colour,
              size: v.size,
              sku: v.sku,
              is_active: v.isActive,
              updated_at: new Date().toISOString(),
            })
            .eq('id', v.id)
            .eq('product_id', id);
        } else {
          await auth.admin.from('product_variants').upsert(
            {
              product_id: id,
              colour: v.colour,
              size: v.size,
              sku: v.sku,
              stock: v.stock,
              is_active: v.isActive,
            },
            { onConflict: 'product_id,size' }
          );
        }
      }
    }

    await recordAuditLog({
      admin: auth.admin,
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: 'product.update',
      entityType: 'product',
      entityId: id,
      details: {
        updatedFields: Object.keys(updates),
        imageCount: images?.length,
        variantCount: variants?.length,
      },
    });

    await invalidateStorefrontCache();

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

  // Safeguard: check if any historical order_items reference this product; if so, archive instead of hard delete
  const { count: orderRefCount } = await auth.admin
    .from('order_items')
    .select('id', { count: 'exact', head: true })
    .eq('product_id', id);

  if ((orderRefCount ?? 0) > 0) {
    const { error: archErr } = await auth.admin
      .from('products')
      .update({ status: 'archived', updated_at: new Date().toISOString() })
      .eq('id', id);
    if (archErr) {
      return apiError('Unable to archive product.', 500);
    }
    await recordAuditLog({
      admin: auth.admin,
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: 'product.archive_safeguard',
      entityType: 'product',
      entityId: id,
    });
    await invalidateStorefrontCache();
    return apiSuccess({ archived: true, deleted: false });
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

  await invalidateStorefrontCache();

  return apiSuccess({ deleted: true });
}
