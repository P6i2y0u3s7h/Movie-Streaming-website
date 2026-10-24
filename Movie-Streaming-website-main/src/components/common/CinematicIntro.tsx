import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const STORAGE_KEY = 'cinevault_intro_played';

/**
 * CinematicIntro
 * ──────────────
 * Premium cinematic logo reveal for CineVault, inspired by iconic streaming
 * startup sequences, crafted uniquely for CineVault.
 *
 * Sequence:
 * 1. Stage 1 (0–400ms): Black screen, ambient void.
 * 2. Stage 2 (400–1200ms): Logo fades in & scales smoothly from 86% to 100%,
 *    with an ambient red radial bloom and light sweep.
 * 3. Stage 3 (1200–1800ms): Red bloom intensifies, subtle cinematic sheen highlight.
 * 4. Stage 4 (1800–2300ms): Smooth fade out into the application.
 *
 * Behavior:
 * - Plays once per tab session via sessionStorage.
 * - Respects prefers-reduced-motion.
 * - Unmounts completely leaving zero DOM or pointer-event obstruction.
 */
const CinematicIntro: React.FC = () => {
  const [shouldPlay, setShouldPlay] = useState<boolean>(() => {
    try {
      if (typeof window === 'undefined') return false;
      // Skip if already played in this tab session
      const alreadyPlayed = sessionStorage.getItem(STORAGE_KEY) === 'true';
      if (alreadyPlayed) return false;

      // Skip if user prefers reduced motion
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) {
        sessionStorage.setItem(STORAGE_KEY, 'true');
        return false;
      }

      return true;
    } catch {
      return false;
    }
  });

  const [phase, setPhase] = useState<'black' | 'reveal' | 'highlight' | 'fadeout'>('black');
  const [isDone, setIsDone] = useState<boolean>(!shouldPlay);

  useEffect(() => {
    if (!shouldPlay) return;

    // Mark as played immediately so page refreshes or quick navigation won't re-trigger
    try {
      sessionStorage.setItem(STORAGE_KEY, 'true');
    } catch {
      // ignore storage error
    }

    // Lock scrolling during intro
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Sequence timelines
    // Stage 1: 0 - 400ms -> 'black'
    // Stage 2: 400ms -> 'reveal'
    const t1 = setTimeout(() => {
      setPhase('reveal');
    }, 400);

    // Stage 3: 1250ms -> 'highlight'
    const t2 = setTimeout(() => {
      setPhase('highlight');
    }, 1250);

    // Stage 4: 1850ms -> 'fadeout'
    const t3 = setTimeout(() => {
      setPhase('fadeout');
    }, 1850);

    // Complete & unmount: 2350ms
    const t4 = setTimeout(() => {
      setIsDone(true);
      document.body.style.overflow = originalOverflow;
    }, 2350);

    // Allow user to skip via Escape, Space, or Enter key
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        setIsDone(true);
        document.body.style.overflow = originalOverflow;
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [shouldPlay]);

  if (!shouldPlay || isDone) {
    return null;
  }

  return (
    <AnimatePresence mode="wait">
      {phase !== 'fadeout' ? (
        <motion.div
          key="cinevault-intro-screen"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[99999] bg-[#050508] flex items-center justify-center select-none overflow-hidden cursor-default pointer-events-auto"
          aria-label="CineVault intro"
          role="dialog"
          aria-modal="true"
        >
          {/* Ambient Cinematic Red Bloom behind logo */}
          <motion.div
            className="absolute w-[360px] h-[360px] sm:w-[520px] sm:h-[520px] rounded-full pointer-events-none"
            style={{
              background: 'radial-gradient(circle, rgba(229,9,20,0.38) 0%, rgba(229,9,20,0.12) 42%, transparent 72%)',
            }}
            initial={{ opacity: 0, scale: 0.65 }}
            animate={{
              opacity: phase === 'reveal' ? 0.75 : phase === 'highlight' ? 1 : 0,
              scale: phase === 'reveal' ? 1.05 : phase === 'highlight' ? 1.25 : 0.65,
            }}
            transition={{
              duration: phase === 'highlight' ? 0.55 : 0.8,
              ease: 'easeOut',
            }}
          />

          {/* Cinematic Anamorphic Lens Flare Horizontal Streak */}
          <motion.div
            className="absolute h-[1.5px] w-[320px] sm:w-[560px] md:w-[720px] pointer-events-none"
            style={{
              background: 'linear-gradient(90deg, transparent 0%, rgba(229,9,20,0.2) 20%, rgba(255,100,100,0.85) 50%, rgba(229,9,20,0.2) 80%, transparent 100%)',
              filter: 'blur(0.5px)',
            }}
            initial={{ opacity: 0, scaleX: 0.2 }}
            animate={{
              opacity: phase === 'highlight' ? 0.95 : phase === 'reveal' ? 0.45 : 0,
              scaleX: phase === 'highlight' ? 1.15 : phase === 'reveal' ? 0.9 : 0.2,
            }}
            transition={{
              duration: 0.6,
              ease: [0.16, 1, 0.3, 1],
            }}
          />

          {/* Central Logo Container */}
          <div className="relative flex items-center justify-center w-[250px] sm:w-[340px] md:w-[420px] max-w-[85vw] px-4">
            <motion.div
              className="relative w-full flex items-center justify-center"
              initial={{ opacity: 0, scale: 0.86 }}
              animate={{
                opacity: phase === 'black' ? 0 : 1,
                scale: phase === 'highlight' ? 1.02 : phase === 'reveal' ? 1.0 : 0.86,
              }}
              transition={{
                duration: 0.8,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              {/* Original CineVault Logo */}
              <img
                src="/logo.png"
                alt="CineVault"
                className="w-full h-auto object-contain transition-all duration-500"
                style={{
                  filter:
                    phase === 'highlight'
                      ? 'drop-shadow(0 0 35px rgba(229,9,20,0.85)) drop-shadow(0 4px 18px rgba(0,0,0,0.9))'
                      : phase === 'reveal'
                      ? 'drop-shadow(0 0 20px rgba(229,9,20,0.55)) drop-shadow(0 4px 14px rgba(0,0,0,0.9))'
                      : 'none',
                }}
              />

              {/* Light Sweep / Cinematic Sheen Animation Layer */}
              {phase !== 'black' && (
                <motion.div
                  className="absolute inset-0 pointer-events-none overflow-hidden"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.2 }}
                >
                  <motion.div
                    className="absolute inset-0 w-[200%] h-full"
                    style={{
                      background:
                        'linear-gradient(110deg, transparent 35%, rgba(255,255,255,0.45) 48%, rgba(229,9,20,0.7) 53%, transparent 65%)',
                      mixBlendMode: 'screen',
                    }}
                    initial={{ x: '-100%' }}
                    animate={{ x: '100%' }}
                    transition={{
                      delay: 0.45,
                      duration: 0.95,
                      ease: [0.25, 1, 0.5, 1],
                    }}
                  />
                </motion.div>
              )}
            </motion.div>
          </div>

          {/* Subtle bottom brand tagline accent */}
          <motion.div
            className="absolute bottom-10 sm:bottom-12 flex items-center gap-2 pointer-events-none select-none text-center"
            initial={{ opacity: 0, y: 10 }}
            animate={{
              opacity: phase === 'reveal' || phase === 'highlight' ? 0.65 : 0,
              y: phase === 'reveal' || phase === 'highlight' ? 0 : 10,
            }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-cv-red animate-pulse" />
            <span className="font-outfit text-[11px] sm:text-xs font-semibold tracking-[0.25em] uppercase text-white/70">
              Your Universe of Entertainment
            </span>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};

export default CinematicIntro;
