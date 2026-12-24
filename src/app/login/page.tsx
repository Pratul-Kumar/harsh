'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { loginSchema } from '@/lib/validations/schemas';
import { BrandLogo } from '@/components/ui/BrandLogo';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Invalid credentials');
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setError(
        'Supabase Auth is not configured yet. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to enable customer login.'
      );
      return;
    }

    setLoading(true);
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });
    setLoading(false);

    if (authError) {
      setError(authError.message);
      return;
    }

    router.push('/account');
    router.refresh();
  };

  const handleGoogleLogin = async () => {
    setError('');
    const supabase = createClient();
    if (!supabase) {
      setError(
        'Supabase Auth is not configured yet. Configure Supabase and Google OAuth to enable Google Sign-In.'
      );
      return;
    }

    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/account`,
      },
    });
    if (oauthError) {
      setError(oauthError.message);
    }
  };

  return (
    <div className="min-h-[85vh] bg-[#F5F1E9] grid grid-cols-1 lg:grid-cols-12">
      {/* Left: Editorial Campaign Photography */}
      <div className="hidden lg:block lg:col-span-6 relative bg-[#EAE3D8] overflow-hidden">
        <img
          src="/images/campaigns/login-campaign.jpg"
          alt="LUMISOLE editorial footwear campaign"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#44372D]/50 via-transparent to-transparent" />
        <div className="absolute bottom-12 left-12 right-12 text-[#F5F1E9] space-y-3">
          <BrandLogo variant="footer" showTagline />
        </div>
      </div>

      {/* Right: Minimal Login Form */}
      <div className="lg:col-span-6 flex items-center justify-center px-6 py-16 sm:px-12">
        <div className="w-full max-w-md space-y-8">
          <div className="space-y-3">
            <BrandLogo variant="header" className="lg:hidden mb-2" />
            <h1 className="font-serif text-4xl sm:text-5xl text-[#44372D] tracking-tight">
              WELCOME BACK.
            </h1>
            <p className="text-sm text-[#8B8175]">
              Your next favourite pair is waiting.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-[#8B8175] mb-2">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-4 py-3.5 rounded-[var(--radius-input)] bg-[#FFFFFF] border border-[#E6DED1] text-sm text-[#44372D] focus:outline-none focus:border-[#C3A36B]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-[11px] uppercase tracking-[0.16em] text-[#8B8175]">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-[11px] uppercase tracking-[0.12em] text-[#8B8175] hover:text-[#44372D]"
                >
                  Forgot Password?
                </Link>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3.5 rounded-[var(--radius-input)] bg-[#FFFFFF] border border-[#E6DED1] text-sm text-[#44372D] focus:outline-none focus:border-[#C3A36B]"
              />
            </div>

            {error && (
              <div className="p-3.5 bg-[#9E3B33]/10 border border-[#9E3B33]/30 text-xs text-[#9E3B33] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-[var(--radius-button)] bg-[#44372D] text-[#F5F1E9] text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#C3A36B] hover:text-[#44372D] transition-colors active:scale-[0.985] disabled:opacity-60"
            >
              {loading ? 'Signing In...' : 'SIGN IN'}
            </button>

            <button
              type="button"
              onClick={handleGoogleLogin}
              className="w-full py-3.5 rounded-[var(--radius-button)] border border-[#44372D] bg-[#FFFFFF] text-[#44372D] text-xs tracking-[0.18em] uppercase font-medium hover:bg-[#EAE3D8] transition-colors active:scale-[0.985]"
            >
              Continue With Google
            </button>
          </form>

          <p className="text-xs text-[#8B8175] text-center pt-2">
            New to LUMISOLE?{' '}
            <Link
              href="/register"
              className="text-[#44372D] font-semibold underline underline-offset-4 hover:text-[#C3A36B]"
            >
              Create an account.
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
