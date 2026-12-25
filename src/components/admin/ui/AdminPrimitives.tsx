'use client';

import React from 'react';
import { X } from 'lucide-react';

export const AdminPageHeader: React.FC<{
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}> = ({ eyebrow = 'Operations Console', title, description, actions }) => (
  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E6DED1] pb-5">
    <div className="space-y-1 min-w-0">
      <p className="text-[10px] tracking-[0.22em] uppercase text-[#C3A36B] font-semibold">
        {eyebrow}
      </p>
      <h1 className="font-serif text-3xl sm:text-4xl text-[#44372D] leading-tight">
        {title}
      </h1>
      {description && (
        <p className="text-xs sm:text-sm text-[#8B8175] max-w-2xl">{description}</p>
      )}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
  </div>
);

export const AdminCard: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div
    className={`bg-[#FFFFFF] border border-[#E6DED1] rounded-[6px] shadow-[0_2px_12px_rgba(68,55,45,0.03)] ${className}`}
  >
    {children}
  </div>
);

export const AdminKpiCard: React.FC<{
  label: string;
  value: string | number;
  hint?: string;
  tone?: 'default' | 'gold' | 'danger';
}> = ({ label, value, hint, tone = 'default' }) => (
  <AdminCard className="p-5 space-y-1.5">
    <p className="text-[10px] tracking-[0.18em] uppercase text-[#8B8175] font-semibold">
      {label}
    </p>
    <p
      className={`font-serif text-3xl ${
        tone === 'danger'
          ? 'text-[#9E3B33]'
          : tone === 'gold'
          ? 'text-[#8C6D3F]'
          : 'text-[#44372D]'
      }`}
    >
      {value}
    </p>
    {hint && <p className="text-[11px] text-[#8B8175]">{hint}</p>}
  </AdminCard>
);

export const AdminBadge: React.FC<{
  children: React.ReactNode;
  variant?: 'default' | 'gold' | 'success' | 'warning' | 'danger' | 'dark';
}> = ({ children, variant = 'default' }) => {
  const styles: Record<NonNullable<typeof variant>, string> = {
    default: 'bg-[#F5F1E9] text-[#44372D] border-[#E6DED1]',
    gold: 'bg-[#C3A36B]/18 text-[#44372D] border-[#C3A36B]/60',
    success: 'bg-[#44372D]/10 text-[#44372D] border-[#44372D]/30',
    warning: 'bg-[#C3A36B]/20 text-[#8C6D3F] border-[#C3A36B]',
    danger: 'bg-[#9E3B33]/10 text-[#9E3B33] border-[#9E3B33]/35',
    dark: 'bg-[#44372D] text-[#F5F1E9] border-[#44372D]',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[4px] border text-[10px] uppercase tracking-[0.14em] font-semibold whitespace-nowrap ${styles[variant]}`}
    >
      {children}
    </span>
  );
};

export const AdminButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'gold' | 'danger' | 'ghost';
    size?: 'sm' | 'md';
  }
> = ({ variant = 'secondary', size = 'md', className = '', children, ...props }) => {
  const variants = {
    primary:
      'bg-[#44372D] text-[#F5F1E9] border border-[#44372D] hover:bg-[#C3A36B] hover:border-[#C3A36B] hover:text-[#44372D]',
    secondary:
      'bg-[#FFFFFF] text-[#44372D] border border-[#E6DED1] hover:border-[#44372D]',
    gold:
      'bg-[#C3A36B] text-[#44372D] border border-[#C3A36B] hover:bg-[#44372D] hover:text-[#F5F1E9] hover:border-[#44372D]',
    danger:
      'bg-[#FFFFFF] text-[#9E3B33] border border-[#9E3B33]/40 hover:bg-[#9E3B33]/10',
    ghost: 'bg-transparent text-[#8B8175] border border-transparent hover:text-[#44372D]',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-[10px]',
    md: 'px-4 py-2.5 text-[11px]',
  };
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-[5px] tracking-[0.15em] uppercase font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
    </button>
  );
};

export const AdminModal: React.FC<{
  open: boolean;
  onClose: () => void;
  eyebrow?: string;
  title: string;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ open, onClose, eyebrow, title, maxWidth = 'max-w-2xl', children }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-[#44372D]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`bg-[#FFFFFF] border border-[#E6DED1] rounded-[8px] ${maxWidth} w-full max-h-[92vh] flex flex-col shadow-2xl`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#E6DED1] shrink-0">
          <div>
            {eyebrow && (
              <p className="text-[10px] tracking-[0.2em] uppercase text-[#C3A36B] font-semibold">
                {eyebrow}
              </p>
            )}
            <h2 className="font-serif text-2xl text-[#44372D]">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-[#8B8175] hover:text-[#44372D]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto space-y-5">{children}</div>
      </div>
    </div>
  );
};

export const AdminFeedbackBanner: React.FC<{
  feedback: { text: string; isError?: boolean } | null;
  onDismiss: () => void;
}> = ({ feedback, onDismiss }) => {
  if (!feedback) return null;
  return (
    <div
      role="status"
      className={`px-4 py-3 rounded-[5px] border text-xs flex items-center justify-between gap-3 ${
        feedback.isError
          ? 'bg-[#9E3B33]/10 border-[#9E3B33]/35 text-[#9E3B33]'
          : 'bg-[#FFFFFF] border-[#C3A36B] text-[#44372D]'
      }`}
    >
      <span>{feedback.text}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss message"
        className="text-current opacity-70 hover:opacity-100"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

export const AdminEmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <AdminCard className="p-10 text-center space-y-3">
    <div className="w-11 h-11 rounded-full bg-[#F5F1E9] text-[#C3A36B] flex items-center justify-center mx-auto">
      {icon}
    </div>
    <h3 className="font-serif text-2xl text-[#44372D]">{title}</h3>
    <p className="text-xs sm:text-sm text-[#8B8175] max-w-md mx-auto">{description}</p>
    {action && <div className="pt-2">{action}</div>}
  </AdminCard>
);
