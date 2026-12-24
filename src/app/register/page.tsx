'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, Check, Eye, EyeOff } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { registerSchema } from '@/lib/validations/schemas';
import { BrandLogo } from '@/components/ui/BrandLogo';

function getPasswordStrength(pw: string): { score: number; label: string; color: string } {
  if (!pw) return { score: 0, label: '', color: 'bg-[#E6DED1]' };
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-[#9E3B33]' };
  if (score === 2 || score === 3) return { score: 2, label: 'Fair', color: 'bg-[#C3A36B]' };
  return { score: 3, label: 'Strong', color: 'bg-[#44372D]' };
}

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const strength = useMemo(() => getPasswordStrength(form.password), [form.password]);
  const passwordsMismatch =
    form.confirmPassword.length > 0 && form.password !== form.confirmPassword;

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
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: parsed.data.email.trim().toLowerCase(),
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

    if (data.session) {
      setSuccess('Account created! Taking you to your account...');
      router.push('/account');
      router.refresh();
      return;
    }

    setSuccess(
      'Account created! Please check your email inbox (and spam folder) to verify your LUMISOLE account before signing in.'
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
            <label
              htmlFor="reg-name"
              className="block text-[11px] uppercase tracking-[0.14em] text-[#8B8175] mb-1.5"
            >
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full px-4 py-3 rounded-[var(--radius-input)] bg-[#F5F1E9]/45 border border-[#E6DED1] text-sm focus:outline-none focus:border-[#C3A36B]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="reg-email"
                className="block text-[11px] uppercase tracking-[0.14em] text-[#8B8175] mb-1.5"
              >
                Email
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-4 py-3 rounded-[var(--radius-input)] bg-[#F5F1E9]/45 border border-[#E6DED1] text-sm focus:outline-none focus:border-[#C3A36B]"
              />
            </div>
            <div>
              <label
                htmlFor="reg-mobile"
                className="block text-[11px] uppercase tracking-[0.14em] text-[#8B8175] mb-1.5"
              >
                Mobile Number
              </label>
              <input
                id="reg-mobile"
                type="tel"
                autoComplete="tel"
                required
                maxLength={10}
                placeholder="10-digit mobile"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value.replace(/\D/g, '') })}
                className="w-full px-4 py-3 rounded-[var(--radius-input)] bg-[#F5F1E9]/45 border border-[#E6DED1] text-sm focus:outline-none focus:border-[#C3A36B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="reg-password"
                className="block text-[11px] uppercase tracking-[0.14em] text-[#8B8175] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full px-4 py-3 pr-10 rounded-[var(--radius-input)] bg-[#F5F1E9]/45 border border-[#E6DED1] text-sm focus:outline-none focus:border-[#C3A36B]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#8B8175] hover:text-[#44372D]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {form.password.length > 0 && (
                <div className="mt-2 space-y-1">
                  <div className="flex gap-1 h-1">
                    {[1, 2, 3].map((step) => (
                      <span
                        key={step}
                        className={`flex-1 rounded-full transition-colors ${
                          strength.score >= step ? strength.color : 'bg-[#E6DED1]'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[10px] uppercase tracking-wider text-[#8B8175]">
                    Strength: <span className="text-[#44372D] font-medium">{strength.label}</span>
                  </p>
                </div>
              )}
            </div>
            <div>
              <label
                htmlFor="reg-confirm"
                className="block text-[11px] uppercase tracking-[0.14em] text-[#8B8175] mb-1.5"
              >
                Confirm Password
              </label>
              <input
                id="reg-confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                className={`w-full px-4 py-3 rounded-[var(--radius-input)] bg-[#F5F1E9]/45 border text-sm focus:outline-none ${
                  passwordsMismatch
                    ? 'border-[#9E3B33]'
                    : 'border-[#E6DED1] focus:border-[#C3A36B]'
                }`}
              />
              {passwordsMismatch && (
                <p className="text-[10px] text-[#9E3B33] mt-1">Passwords do not match</p>
              )}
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
            <div className="p-3 rounded-[var(--radius-input)] bg-[#9E3B33]/10 border border-[#9E3B33]/30 text-xs text-[#9E3B33] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-3 rounded-[var(--radius-input)] bg-[#C3A36B]/15 border border-[#C3A36B] text-xs text-[#44372D] flex items-start gap-2">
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
