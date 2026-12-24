'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const supabase = createClient();
    if (!supabase) {
      setError('Supabase Auth is not configured.');
      return;
    }

    setLoading(true);
    const { error: updateErr } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (updateErr) {
      setError(updateErr.message);
    } else {
      router.push('/login');
    }
  };

  return (
    <div className="min-h-[75vh] bg-[#F5F1E9] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md bg-[#FFFFFF] border border-[#E6DED1] p-8 sm:p-10 space-y-6">
        <h1 className="font-serif text-3xl text-[#44372D]">Set New Password</h1>
        <form onSubmit={handleUpdate} className="space-y-4">
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="New password (min 8 characters)"
            className="w-full px-4 py-3 bg-[#F5F1E9]/45 border border-[#E6DED1] text-sm focus:outline-none focus:border-[#C3A36B]"
          />
          {error && <p className="text-xs text-[#9E3B33]">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-[#44372D] text-[#F5F1E9] text-xs tracking-[0.18em] uppercase font-semibold"
          >
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
