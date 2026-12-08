'use client';

import React, { useEffect, useState } from 'react';
import { Factory } from 'lucide-react';

interface SplashScreenProps {
  durationMs?: number;
  onComplete?: () => void;
}

const SPLASH_SESSION_KEY = 'erp_splash_shown';

export default function SplashScreen({
  durationMs = 5000,
  onComplete,
}: SplashScreenProps) {
  const [visible, setVisible] = useState<boolean>(true);
  const [fadingOut, setFadingOut] = useState<boolean>(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SPLASH_SESSION_KEY) === '1') {
        setVisible(false);
        onComplete?.();
        return;
      }
    } catch {
      // Ignore sessionStorage restrictions and continue normally
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const totalMs = prefersReducedMotion ? 1200 : durationMs;
    const fadeLeadMs = prefersReducedMotion ? 300 : 600;
    const fadeStartMs = Math.max(0, totalMs - fadeLeadMs);

    const fadeTimer = window.setTimeout(() => {
      setFadingOut(true);
    }, fadeStartMs);

    const doneTimer = window.setTimeout(() => {
      try {
        sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
      } catch {
        // Ignore sessionStorage errors
      }
      setVisible(false);
      onComplete?.();
    }, totalMs);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [durationMs, onComplete]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="Loading Manufacturing ERP"
      className={`fixed inset-0 z-50 min-h-screen w-full overflow-hidden flex flex-col items-center justify-center px-6 select-none bg-gradient-to-br from-[#0A2463] via-[#1549B8] to-[#0B2D7A] transition-opacity duration-500 ease-out ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle geometric / industrial blue accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-24 w-[28rem] h-[28rem] rounded-full bg-sky-400/20 blur-3xl animate-splash-glow"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-24 w-[30rem] h-[30rem] rounded-full bg-blue-300/15 blur-3xl animate-splash-glow"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.85) 1px, transparent 0)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Center Brand Content */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-xl animate-splash-enter">
        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shadow-2xl shadow-blue-950/40 mb-6">
          <Factory className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
        </div>

        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white drop-shadow-sm">
          Manufacturing ERP
        </h1>

        <p className="mt-3 text-xs sm:text-sm font-medium tracking-wide text-blue-100/90 uppercase">
          Enterprise Plant Operations &amp; Resource Planning
        </p>

        {/* Refined 5-second progress bar */}
        <div className="mt-8 w-56 sm:w-72 h-1.5 rounded-full bg-white/20 overflow-hidden shadow-inner">
          <div className="h-full rounded-full bg-white animate-splash-progress" />
        </div>
      </div>
    </div>
  );
}
