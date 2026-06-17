import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface GameLoaderProps {
  onComplete: () => void;
}

export default function GameLoader({ onComplete }: GameLoaderProps) {
  const [percent, setPercent] = useState<number>(0);
  const [tipIndex, setTipIndex] = useState<number>(0);
  const [isExiting, setIsExiting] = useState<boolean>(false);

  // Strategy tips exactly as provided
  const tips = [
    "Ration your budget & cash out before it's too late!",
    "Easy mode gives 1.30x on Level 1. Max payout is 11.28x!",
    "Bigger risks, bigger multiplier coefficients!",
    "Hardcore (INSANE) mode has 2 bombs and pays up to 14,507x!",
    "Collect early or push for the ultimate top row jackpot!",
    "Prime Khatab Gaming Solution: Ready your strategy..."
  ];

  // Increment percentage safely
  useEffect(() => {
    let currentPercent = 0;
    const interval = setInterval(() => {
      // Fast, staggered random increments
      const increment = Math.floor(Math.random() * 8) + 6;
      currentPercent = Math.min(100, currentPercent + increment);
      setPercent(currentPercent);

      if (currentPercent >= 100) {
        clearInterval(interval);
        // Staggered exit trigger
        setTimeout(() => {
          setIsExiting(true);
          // Complete callback after fade animation
          setTimeout(() => {
            onComplete();
          }, 600);
        }, 800);
      }
    }, 120);

    return () => clearInterval(interval);
  }, [onComplete]);

  // Rotate tips every 1.8 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setTipIndex((prev) => (prev + 1) % tips.length);
    }, 1800);
    return () => clearInterval(interval);
  }, [tips.length]);

  return (
    <AnimatePresence>
      {!isExiting && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.05 }}
          transition={{ duration: 0.5, ease: 'easeInOut' }}
          className="fixed inset-0 z-[99999] flex flex-col items-center justify-center p-4 overflow-hidden select-none pointer-events-auto"
          style={{
            background: 'linear-gradient(180deg, #edd6fc 0%, #a6d6ff 60%, #3facff 100%)',
          }}
        >
          {/* Floating Decorative Icons with custom CSS-equivalent react-motion animations */}
          <div className="absolute top-10 left-10 opacity-80 animate-bounce" style={{ animationDuration: '2.4s' }}>
            <svg
              width="44"
              height="44"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#b388ff"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ filter: 'drop-shadow(0 4px 0 #1a1340)' }}
            >
              <path d="M10.5 3 8 9l4 13 4-13-2.5-6" />
              <path d="M17 3a2 2 0 0 1 1.6.8l3 4a2 2 0 0 1 .013 2.382l-7.99 10.986a2 2 0 0 1-3.247 0l-7.99-10.986A2 2 0 0 1 2.4 7.8l2.998-3.997A2 2 0 0 1 7 3z" />
              <path d="M2 9h20" />
            </svg>
          </div>

          <div className="absolute top-20 right-10 opacity-80 animate-pulse" style={{ animationDuration: '2s' }}>
            <svg
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#fbbf24"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ filter: 'drop-shadow(0 4px 0 #1a1340)' }}
            >
              <path d="M13.744 17.736a6 6 0 1 1-7.48-7.48" />
              <path d="M15 6h1v4" />
              <path d="m6.134 14.768.866-.5 2 3.464" />
              <circle cx="16" cy="8" r="6" />
            </svg>
          </div>

          <div className="absolute bottom-16 left-10 opacity-80 animate-pulse" style={{ animationDuration: '2s' }}>
            <svg
              width="42"
              height="42"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#f43f5e"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ filter: 'drop-shadow(0 4px 0 #1a1340)' }}
            >
              <circle cx="11" cy="13" r="9" />
              <path d="M14.35 4.65 16.3 2.7a2.41 2.41 0 0 1 3.4 0l1.6 1.6a2.4 2.4 0 0 1 0 3.4l-1.95 1.95" />
              <path d="m22 2-1.5 1.5" />
            </svg>
          </div>

          <div className="absolute bottom-24 right-10 opacity-80 animate-bounce" style={{ animationDuration: '2.4s' }}>
            <svg
              width="46"
              height="46"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#34d399"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ filter: 'drop-shadow(0 4px 0 #1a1340)' }}
            >
              <line x1="6" x2="10" y1="11" y2="11" />
              <line x1="8" x2="8" y1="9" y2="13" />
              <line x1="15" x2="15.01" y1="12" y2="12" />
              <line x1="18" x2="18.01" y1="10" y2="10" />
              <path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z" />
            </svg>
          </div>

          {/* Main Card Wrapper */}
          <div
            className="w-full max-w-[350px] rounded-[32px] p-6 text-center flex flex-col items-center gap-6 relative"
            style={{
              border: '4px solid #1a1340',
              background: 'linear-gradient(180deg, #ffffff 0%, #fffbf2 100%)',
              boxShadow: '0 10px 0 #1a1340',
            }}
          >
            {/* Sparkle badge on top */}
            <div
              className="absolute -top-9 bg-[#fcd34d] border-[4px] border-[#1a1340] p-3.5 rounded-full shadow-[0_4px_0_#1a1340] flex items-center justify-center"
            >
              <svg
                className="w-7 h-7 text-[#1a1340] animate-spin"
                style={{ animationDuration: '4s' }}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" />
                <path d="M20 2v4" />
                <path d="M22 4h-4" />
                <circle cx="4" cy="20" r="2" />
              </svg>
            </div>

            {/* Title / Brand Header */}
            <div className="mt-1.5 w-full flex flex-col gap-1.5">
              <div className="flex justify-center items-center gap-1.5 text-[11px] font-black uppercase text-[#1a1340]/60 tracking-[0.05em]">
                <svg
                  className="w-4 h-4 text-rose-500 fill-rose-500"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4" />
                </svg>
                <span>EST. 2026 - GAMING SOLUTION</span>
                <svg
                  className="w-4 h-4 text-rose-500 fill-rose-500"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4" />
                </svg>
              </div>

              <h2 className="font-sans text-2xl font-black text-[#1a1340] tracking-tight uppercase leading-none drop-shadow-sm">
                PRIME KHATAB
                <br />
                <span className="bg-gradient-to-r from-violet-600 to-indigo-600 bg-clip-text text-transparent">
                  GAMING SOLUTION
                </span>
              </h2>
            </div>

            {/* Loading percentage bubble circle */}
            <div
              className="w-16 h-16 rounded-full border-[4px] border-[#1a1340] flex items-center justify-center font-black text-xl text-[#1a1340] bg-gradient-to-br from-amber-400 to-amber-500 shadow-[0_4px_0_#1a1340] animate-pulse"
            >
              {percent}%
            </div>

            {/* Custom Progress tracker bar */}
            <div className="w-full flex flex-col gap-1">
              <div className="flex justify-between items-center text-[10px] font-extrabold text-[#1a1340]/70 uppercase tracking-widest px-1">
                <span>PREPARING STAGE</span>
                <span>{percent === 100 ? 'READY!' : 'LOADING...'}</span>
              </div>
              <div
                className="w-full h-[28px] rounded-[16px] p-[3px] bg-[#1a1340] border-[3.5px] border-[#1a1340] shadow-[0_3px_0_#1a1340] overflow-hidden relative"
              >
                <div
                  className="h-full rounded-[12px] bg-gradient-to-r from-purple-500 via-pink-500 to-emerald-500 transition-all duration-[150ms] ease-out flex items-center justify-end pr-1.5"
                  style={{ width: `${percent}%` }}
                >
                  {percent > 15 && (
                    <div className="w-2.5 h-2.5 rounded-full bg-white animate-ping opacity-75" />
                  )}
                </div>
              </div>
            </div>

            {/* Strategy message text box */}
            <div
              className="w-full p-3.5 rounded-2xl text-left border-2 border-[#1a1340]/15 bg-gradient-to-b from-[#f8faff] to-[#edf3ff] min-h-[58px] transition-all"
            >
              <div className="text-[9px] font-black text-[#4f46e5] uppercase tracking-wider flex items-center gap-1 mb-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#4f46e5] animate-pulse" />
                STRATEGY TIP
              </div>
              <p className="text-[10px] font-bold text-[#1a1340] leading-normal line-clamp-2">
                {tips[tipIndex]}
              </p>
            </div>

            {/* Bottom Safe Badge */}
            <div className="text-[9px] font-bold text-[#1a1340]/40 uppercase tracking-widest leading-none">
              100% Safe • Direct Server Connection
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
