'use client';

import React, { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';

export const NewsletterForm: React.FC = () => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    setMessage('');

    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus('error');
        setMessage(data.error || 'Unable to subscribe right now.');
        return;
      }
      setStatus('success');
      setMessage(data.message || 'Welcome to LUMISOLE.');
      setEmail('');
    } catch {
      setStatus('error');
      setMessage('Network error. Please try again.');
    }
  };

  return (
    <div className="max-w-lg mx-auto">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row gap-2 sm:gap-1.5 border border-[#E6DED1] rounded-[var(--radius-product)] bg-[#FFFFFF] p-1.5 focus-within:border-[#C3A36B] transition-colors"
      >
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email address"
          className="flex-1 px-4 py-3 rounded-[var(--radius-input)] text-sm text-[#44372D] placeholder:text-[#8B8175] bg-transparent focus:outline-none"
        />
        <button
          type="submit"
          disabled={status === 'loading'}
          className="group px-7 py-3 rounded-[var(--radius-button)] bg-[#44372D] text-[#F5F1E9] text-[11px] tracking-[0.18em] uppercase font-medium hover:bg-[#C3A36B] hover:text-[#44372D] transition-colors duration-300 active:scale-[0.985] inline-flex items-center justify-center gap-2 disabled:opacity-60 shrink-0"
        >
          {status === 'loading' ? 'Joining...' : 'Subscribe'}
          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
        </button>
      </form>

      {status === 'success' && (
        <p className="mt-3 text-xs text-[#44372D] inline-flex items-center gap-1.5">
          <Check className="w-3.5 h-3.5 text-[#C3A36B]" />
          {message}
        </p>
      )}
      {status === 'error' && (
        <p className="mt-3 text-xs text-[#9E3B33]">{message}</p>
      )}
    </div>
  );
};
