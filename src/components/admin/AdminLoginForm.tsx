'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, AlertCircle } from 'lucide-react';

export const AdminLoginForm: React.FC = () => {
  const router = useRouter();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/admin/demo-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid credentials');
        return;
      }
      router.refresh();
    } catch {
      setError('Unable to reach server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] bg-[#F5F1E9] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full bg-[#FFFFFF] border border-[#E6DED1] p-8 sm:p-10 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-11 h-11 bg-[#44372D] text-[#C3A36B] flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <p className="text-[11px] tracking-[0.22em] uppercase text-[#C3A36B] font-semibold pt-2">
            LUMISOLE Administration (Demo Mode)
          </p>
          <h1 className="font-serif text-3xl text-[#44372D]">Admin Sign In</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] uppercase tracking-[0.14em] text-[#8B8175] mb-1.5">
              Admin Login
            </label>
            <input
              type="text"
              required
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              placeholder="test@12"
              className="w-full px-4 py-3 bg-[#F5F1E9]/45 border border-[#E6DED1] text-sm text-[#44372D] focus:outline-none focus:border-[#C3A36B]"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.14em] text-[#8B8175] mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 bg-[#F5F1E9]/45 border border-[#E6DED1] text-sm text-[#44372D] focus:outline-none focus:border-[#C3A36B]"
            />
          </div>

          {error && (
            <div className="p-3 bg-[#9E3B33]/10 border border-[#9E3B33]/30 text-xs text-[#9E3B33] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-[#44372D] text-[#F5F1E9] text-xs tracking-[0.18em] uppercase font-semibold hover:bg-[#C3A36B] hover:text-[#44372D] transition-colors disabled:opacity-60"
          >
            {loading ? 'Signing In...' : 'Sign In to Admin'}
          </button>
        </form>
      </div>
    </div>
  );
};
