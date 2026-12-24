'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';

const SESSION_KEY = 'lumisole_intro_seen';

export const OpeningIntro: React.FC = () => {
  const shouldReduceMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (shouldReduceMotion) return;
    try {
      const seen = sessionStorage.getItem(SESSION_KEY);
      if (!seen) {
        setVisible(true);
        sessionStorage.setItem(SESSION_KEY, '1');
        const timer = setTimeout(() => {
          setVisible(false);
        }, 2100);
        return () => clearTimeout(timer);
      }
    } catch {
      // ignore storage access issues
    }
  }, [shouldReduceMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] } }}
          className="fixed inset-0 z-[100] bg-[#F5F1E9] flex flex-col items-center justify-center px-6"
          aria-hidden="true"
        >
          {/* Original Transparent LS Emblem */}
          <motion.img
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            src="/brand/lumisole-logo.png"
            alt="LUMISOLE Emblem"
            className="w-24 h-24 sm:w-28 sm:h-28 object-contain"
          />

          {/* Official Transparent Wordmark Reveal */}
          <motion.img
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            src="/brand/lumisole-wordmark.png"
            alt="LUMISOLE"
            className="mt-5 h-11 sm:h-14 w-auto object-contain"
          />

          {/* Tagline */}
          <motion.p
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.95, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="mt-3 text-[11px] tracking-[0.3em] uppercase text-[#C3A36B] font-medium"
          >
            Elegance in Every Step.
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
