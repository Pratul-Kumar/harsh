'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AlertCircle, Check } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { registerSchema } from '@/lib/validations/schemas';
import { BrandLogo } from '@/components/ui/BrandLogo';

export default function RegisterPage() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const parsed = registerSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please check your registration details.');
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setError(
        'Supabase Auth is not configured yet. Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to register customers.'
      );
      return;
    }

    setLoading(true);
    const { error: signUpError } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${window.location.origin}/account`,
        data: {
          full_name: parsed.data.fullName,
          mobile: parsed.data.mobile,
        },
      },
    });
    setLoading(false);

    if (signUpError) {
      setError(signUpError.message);
      return;
    }

    setSuccess(
      'Account created. Please check your email inbox to verify your LUMISOLE account.'
    );
  };

  return (
    <div className="min-h-[85vh] bg-[#F5F1E9] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-modal)] p-8 sm:p-12 space-y-7">
        <div className="space-y-3">
          <BrandLogo variant="header" />
          <p className="text-[11px] tracking-[0.24em] uppercase text-[#C3A36B] font-semibold pt-1">
            LUMISOLE Membership
          </p>
          <h1 className="font-serif text-4xl text-[#44372D]">Create an Account</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] uppercase tracking-[0.14em] text-[#8B8175] mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full px-4 py-3 rounded-[var(--radius-input)] bg-[#F5F1E9]/45 border border-[#E6DED1] text-sm focus:outline-none focus:border-[#C3A36B]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#8B8175] mb-1.5">
                Email
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-4 py-3 rounded-[var(--radius-input)] bg-[#F5F1E9]/45 border border-[#E6DED1] text-sm focus:outline-none focus:border-[#C3A36B]"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#8B8175] mb-1.5">
                Mobile Number
              </label>
              <input
                type="tel"
                required
                maxLength={10}
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                className="w-full px-4 py-3 rounded-[var(--radius-input)] bg-[#F5F1E9]/45 border border-[#E6DED1] text-sm focus:outline-none focus:border-[#C3A36B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#8B8175] mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-4 py-3 rounded-[var(--radius-input)] bg-[#F5F1E9]/45 border border-[#E6DED1] text-sm focus:outline-none focus:border-[#C3A36B]"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#8B8175] mb-1.5">
                Confirm Password
              </label>
              <input
                type="password"
                required
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                className="w-full px-4 py-3 rounded-[var(--radius-input)] bg-[#F5F1E9]/45 border border-[#E6DED1] text-sm focus:outline-none focus:border-[#C3A36B]"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#8B8175] pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={form.acceptTerms}
              onChange={(e) => setForm({ ...form, acceptTerms: e.target.checked })}
              className="accent-[#44372D] mt-0.5"
            />
            <span>
              I agree to LUMISOLE&apos;s{' '}
              <Link href="/policies/terms" className="underline text-[#44372D]">
                Terms &amp; Conditions
              </Link>{' '}
              and{' '}
              <Link href="/policies/privacy" className="underline text-[#44372D]">
                Privacy Policy
              </Link>
              .
            </span>
          </label>

          {error && (
            <div className="p-3 bg-[#9E3B33]/10 border border-[#9E3B33]/30 text-xs text-[#9E3B33] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-3 bg-[#C3A36B]/15 border border-[#C3A36B] text-xs text-[#44372D] flex items-start gap-2">
              <Check className="w-4 h-4 shrink-0 mt-0.5 text-[#C3A36B]" />
              <span>{success}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-[var(--radius-button)] bg-[#44372D] text-[#F5F1E9] text-xs tracking-[0.18em] uppercase font-semibold hover:bg-[#C3A36B] hover:text-[#44372D] transition-colors active:scale-[0.985] disabled:opacity-60"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-xs text-[#8B8175] text-center">
          Already have an account?{' '}
          <Link href="/login" className="text-[#44372D] font-semibold underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
