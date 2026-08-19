import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { sound } from '../../utils/sound';

interface CountdownOverlayProps {
  /** Whether to show the countdown */
  active: boolean;
  /** Callback when countdown finishes */
  onComplete: () => void;
  /** Style variant */
  variant?: 'default' | 'fast' | 'dramatic';
  /** Custom labels — default is ['3', '2', '1', 'GO!'] */
  labels?: string[];
}

export function CountdownOverlay({ active, onComplete, variant = 'default', labels }: CountdownOverlayProps) {
  const sequence = labels || ['3', '2', '1', 'GO!'];
  const [step, setStep] = useState(-1);

  useEffect(() => {
    if (!active) {
      setStep(-1);
      return;
    }
    setStep(0);
  }, [active]);

  useEffect(() => {
    if (step < 0 || step >= sequence.length) return;

    const delay = variant === 'fast' ? 500 : variant === 'dramatic' ? 1000 : 700;
    const isGo = step === sequence.length - 1;

    // Play sound for each step
    if (isGo) {
      sound.playSuccess();
    } else {
      sound.playBeep(step === sequence.length - 2);
    }

    const timer = setTimeout(() => {
      if (isGo) {
        onComplete();
        // Let GO! linger briefly
        setTimeout(() => setStep(-1), 400);
      } else {
        setStep((s) => s + 1);
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [step]);

  if (step < 0 || !active) return null;

  const isGo = step === sequence.length - 1;
  const label = sequence[step];

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={`countdown-${step}`}
        initial={{ opacity: 0, scale: 0.3 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 1.8 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none"
      >
        <div className="absolute inset-0 bg-black/30 backdrop-blur-xs" />
        <motion.span
          animate={isGo ? { scale: [1, 1.2, 1] } : {}}
          transition={{ duration: 0.3 }}
          className={`relative text-8xl sm:text-9xl font-black select-none drop-shadow-2xl ${
            isGo
              ? 'text-emerald-400'
              : 'text-white'
          }`}
          style={{
            textShadow: isGo
              ? '0 0 40px rgba(52,211,153,0.6), 0 4px 20px rgba(0,0,0,0.4)'
              : '0 4px 20px rgba(0,0,0,0.5)',
          }}
        >
          {label}
        </motion.span>
      </motion.div>
    </AnimatePresence>
  );
}
