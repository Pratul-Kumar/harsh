import { getOrSetStorefrontCache } from '@/lib/cache/redis';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export interface HomepageSettings {
  announcementText: string;
  heroEyebrow: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroImage: string;
  storyHeadline: string;
  editorialHeadline: string;
}

export interface StorePublicSettings {
  storeName: string;
  supportEmail: string;
  freeShippingThreshold: number;
  standardShippingFee: number;
  gstRatePercent: number;
  returnWindowDays: number;
  codEnabled: boolean;
  onlinePaymentsEnabled: boolean;
}

export const DEFAULT_HOMEPAGE_SETTINGS: HomepageSettings = {
  announcementText:
    'DISCOVER EVERYDAY ELEGANCE ✦ COMPLIMENTARY SHIPPING ON ORDERS ABOVE ₹999',
  heroEyebrow: 'Indian Footwear House',
  heroHeadline: 'Step Into Your Style.',
  heroSubheadline:
    'Where timeless design meets everyday comfort. Discover footwear thoughtfully designed for every step.',
  heroImage: '/images/campaigns/hero-footwear.jpg',
  storyHeadline: 'Elegance in Every Step.',
  editorialHeadline: 'Designed to Move With You.',
};

export const DEFAULT_STORE_SETTINGS: StorePublicSettings = {
  storeName: 'LUMISOLE',
  supportEmail: 'concierge@lumisole.in',
  freeShippingThreshold: 999,
  standardShippingFee: 149,
  gstRatePercent: 12,
  returnWindowDays: 7,
  codEnabled: true,
  onlinePaymentsEnabled: false,
};

async function fetchPublicSettingRow(key: string): Promise<Record<string, unknown> | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/store_settings?key=eq.${encodeURIComponent(
      key
    )}&select=value&limit=1`;
    const res = await fetch(url, {
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!}`,
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{ value?: Record<string, unknown> }>;
    return rows?.[0]?.value ?? null;
  } catch {
    return null;
  }
}

export async function getPublicHomepageSettings(): Promise<HomepageSettings> {
  const { data } = await getOrSetStorefrontCache(
    (ver) => `lumisole:settings:homepage:v${ver}`,
    120,
    async () => {
      const value = await fetchPublicSettingRow('homepage');
      return {
        ...DEFAULT_HOMEPAGE_SETTINGS,
        ...(value ?? {}),
      } as HomepageSettings;
    }
  );
  return data;
}

export async function getPublicStoreSettings(): Promise<StorePublicSettings> {
  const { data } = await getOrSetStorefrontCache(
    (ver) => `lumisole:settings:store_public:v${ver}`,
    120,
    async () => {
      const value = await fetchPublicSettingRow('store_public');
      return {
        ...DEFAULT_STORE_SETTINGS,
        ...(value ?? {}),
      } as StorePublicSettings;
    }
  );
  return data;
}
