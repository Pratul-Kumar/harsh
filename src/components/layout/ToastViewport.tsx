'use client';

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Check } from 'lucide-react';
import { useStore } from '@/context/StoreContext';

export const ToastViewport: React.FC = () => {
  const { toasts, dismissToast } = useStore();

  return (
    <div
      className="fixed bottom-5 right-5 z-[90] flex flex-col gap-2.5 max-w-xs w-full pointer-events-none"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto bg-[#44372D] text-[#F5F1E9] border border-[#C3A36B]/40 rounded-[var(--radius-modal)] px-4 py-3.5 shadow-[0_14px_34px_rgba(68,55,45,0.2)] flex items-start gap-3"
          >
            <span className="w-5 h-5 rounded-full bg-[#C3A36B]/20 text-[#C3A36B] flex items-center justify-center shrink-0 mt-0.5">
              <Check className="w-3 h-3" strokeWidth={2.5} />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-xs tracking-[0.12em] uppercase font-semibold">
                {toast.title}
              </p>
              {toast.description && (
                <p className="text-xs text-[#EAE3D8]/80 mt-0.5 truncate">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-[#EAE3D8]/60 hover:text-[#F5F1E9]"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
