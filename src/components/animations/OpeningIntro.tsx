'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';

const SESSION_KEY = 'lumisole_intro_seen';
const BRAND_LETTERS = ['L', 'U', 'M', 'I', 'S', 'O', 'L', 'E'];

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
          {/* Original LS Emblem */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border border-[#C3A36B]/50 bg-[#F5F1E9] shadow-[0_18px_40px_rgba(68,55,45,0.08)]"
          >
            <img
              src="/brand/lumisole-logo.jpg"
              alt="LUMISOLE Emblem"
              className="w-full h-full object-cover scale-[1.82]"
            />
          </motion.div>

          {/* Wordmark Letter Reveal */}
          <div className="mt-7 flex items-center gap-[0.28em] pl-[0.28em]">
            {BRAND_LETTERS.map((char, idx) => (
              <motion.span
                key={`${char}-${idx}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: 0.35 + idx * 0.055,
                  duration: 0.5,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="font-serif text-3xl sm:text-4xl font-semibold text-[#44372D]"
              >
                {char}
              </motion.span>
            ))}
          </div>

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
