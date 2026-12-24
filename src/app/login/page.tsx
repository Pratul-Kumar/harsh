'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, Check, Eye, EyeOff } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { loginSchema } from '@/lib/validations/schemas';
import { BrandLogo } from '@/components/ui/BrandLogo';

function formatAuthError(message: string): { text: string; unverified?: boolean } {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return {
      text: 'Incorrect email or password. Please double-check your credentials or reset your password.',
    };
  }
  if (lower.includes('email not confirmed')) {
    return {
      text: 'Please verify your email address using the link sent to your inbox before signing in.',
      unverified: true,
    };
  }
  if (lower.includes('too many requests')) {
    return {
      text: 'Too many sign-in attempts. Please wait a minute and try again.',
    };
  }
  return { text: message };
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showResend, setShowResend] = useState(false);
  const [resendMsg, setResendMsg] = useState('');
  const [resending, setResending] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResendMsg('');
    setShowResend(false);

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
      email: parsed.data.email.trim().toLowerCase(),
      password: parsed.data.password,
    });
    setLoading(false);

    if (authError) {
      const formatted = formatAuthError(authError.message);
      setError(formatted.text);
      if (formatted.unverified) {
        setShowResend(true);
      }
      return;
    }

    router.push('/account');
    router.refresh();
  };

  const handleResendVerification = async () => {
    const supabase = createClient();
    if (!supabase || !email.trim()) return;
    setResending(true);
    setResendMsg('');
    const { error: resendErr } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: `${window.location.origin}/account` },
    });
    setResending(false);
    if (resendErr) {
      setError(resendErr.message);
    } else {
      setResendMsg('A fresh verification email has been sent. Please check your inbox and spam folder.');
    }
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
              <label
                htmlFor="login-email"
                className="block text-[11px] uppercase tracking-[0.16em] text-[#8B8175] mb-2"
              >
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-4 py-3.5 rounded-[var(--radius-input)] bg-[#FFFFFF] border border-[#E6DED1] text-sm text-[#44372D] focus:outline-none focus:border-[#C3A36B] transition-colors"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="login-password"
                  className="text-[11px] uppercase tracking-[0.16em] text-[#8B8175]"
                >
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-[11px] uppercase tracking-[0.12em] text-[#8B8175] hover:text-[#44372D]"
                >
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-4 py-3.5 pr-11 rounded-[var(--radius-input)] bg-[#FFFFFF] border border-[#E6DED1] text-sm text-[#44372D] focus:outline-none focus:border-[#C3A36B] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#8B8175] hover:text-[#44372D]"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" strokeWidth={1.5} />
                  ) : (
                    <Eye className="w-4 h-4" strokeWidth={1.5} />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="p-3.5 rounded-[var(--radius-input)] bg-[#9E3B33]/10 border border-[#9E3B33]/30 text-xs text-[#9E3B33] space-y-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
                {showResend && (
                  <button
                    type="button"
                    disabled={resending}
                    onClick={handleResendVerification}
                    className="underline font-semibold text-[#44372D] hover:text-[#C3A36B]"
                  >
                    {resending ? 'Sending...' : 'Resend verification email'}
                  </button>
                )}
              </div>
            )}

            {resendMsg && (
              <div className="p-3.5 rounded-[var(--radius-input)] bg-[#C3A36B]/15 border border-[#C3A36B] text-xs text-[#44372D] flex items-start gap-2">
                <Check className="w-4 h-4 shrink-0 mt-0.5 text-[#C3A36B]" />
                <span>{resendMsg}</span>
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
