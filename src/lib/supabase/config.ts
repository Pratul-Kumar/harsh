function isRealEnvValue(val: string | undefined): val is string {
  return Boolean(val && val.trim().length > 0 && !val.includes('[SENSITIVE]'));
}

export function isSupabaseConfigured(): boolean {
  return (
    isRealEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    isRealEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}

export function isSupabaseAdminConfigured(): boolean {
  return (
    isRealEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    isRealEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY)
  );
}

export function getSiteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
}
