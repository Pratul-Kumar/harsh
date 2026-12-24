'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    const supabase = createClient();
    if (!supabase) {
      setError('Supabase Auth is not configured yet.');
      return;
    }

    setLoading(true);
    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);

    if (resetErr) {
      setError(resetErr.message);
    } else {
      setMessage('Password reset instructions have been sent to your email.');
    }
  };

  return (
    <div className="min-h-[75vh] bg-[#F5F1E9] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md bg-[#FFFFFF] border border-[#E6DED1] p-8 sm:p-10 space-y-6">
        <h1 className="font-serif text-3xl text-[#44372D]">Reset Password</h1>
        <p className="text-sm text-[#8B8175]">
          Enter your registered email address and we will send a secure reset link.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="w-full px-4 py-3 bg-[#F5F1E9]/45 border border-[#E6DED1] text-sm focus:outline-none focus:border-[#C3A36B]"
          />
          {error && <p className="text-xs text-[#9E3B33]">{error}</p>}
          {message && <p className="text-xs text-[#44372D]">{message}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-[#44372D] text-[#F5F1E9] text-xs tracking-[0.18em] uppercase font-semibold"
          >
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>
        <Link href="/login" className="block text-center text-xs text-[#8B8175] hover:text-[#44372D]">
          ← Back to Sign In
        </Link>
      </div>
    </div>
  );
}
