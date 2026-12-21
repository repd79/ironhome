import React, { useEffect, useState } from 'react';

export default function SplashScreen({ onDone }) {
  const [progress, setProgress] = useState(0);
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const duration = 2600;
    const start = performance.now();
    let rafId;

    const tick = (now) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);
      if (elapsed < duration) {
        rafId = requestAnimationFrame(tick);
      } else {
        setFadingOut(true);
        setTimeout(() => onDone?.(), 480);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onDone]);

  const handleSkip = () => {
    setFadingOut(true);
    setTimeout(() => onDone?.(), 260);
  };

  return (
    <div
      onClick={handleSkip}
      className={`fixed inset-0 z-[100] bg-[#050507] flex flex-col justify-end overflow-hidden cursor-pointer transition-opacity duration-500 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Epic Strong Athlete Background with slow cinematic zoom */}
      <img
        src="./assets/splash-athlete.jpg"
        alt="IronHome Athlete"
        className="absolute inset-0 w-full h-full object-cover object-top sm:object-center scale-105 animate-[pulse_6s_ease-in-out_infinite] transition-transform duration-[2800ms]"
        style={{ transform: `scale(${1 + (progress / 100) * 0.08})` }}
      />

      {/* Dramatic Dark Vignette & Ember Glow */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/65 to-black/25 pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-[#050507] via-[#050507]/80 to-transparent pointer-events-none" />

      {/* Top Skip Hint */}
      <div className="absolute top-5 right-5 z-20">
        <span className="text-[10px] font-mono uppercase tracking-widest px-3 py-1 rounded-full bg-black/50 backdrop-blur-md border border-white/15 text-zinc-300">
          Toca para entrar
        </span>
      </div>

      {/* Center-Bottom Hero Branding & Animated Loading Bar */}
      <div className="relative z-10 w-full max-w-md mx-auto px-6 pb-12 sm:pb-16 flex flex-col items-center text-center gap-4">
        <div className="relative">
          <div className="absolute -inset-2 rounded-3xl bg-gradient-to-r from-orange-500 to-rose-600 blur-xl opacity-55" />
          <img
            src="./assets/app-icon.jpg"
            alt="IronHome Logo"
            className="relative w-16 h-16 rounded-2xl object-cover border border-orange-400/50 shadow-2xl"
          />
        </div>

        <div>
          <h1 className="font-display text-6xl sm:text-7xl font-extrabold tracking-wider uppercase leading-none text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.9)]">
            IRON<span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-rose-500">HOME</span>
          </h1>
          <p className="text-xs sm:text-sm font-bold uppercase tracking-[0.28em] text-zinc-300 mt-2">
            FORJA TU FUERZA EN CASA
          </p>
        </div>

        {/* Sleek Ember Progress Bar */}
        <div className="w-full flex flex-col gap-2 mt-2">
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden backdrop-blur-sm">
            <div
              className="h-full rounded-full bg-gradient-to-r from-orange-500 via-amber-400 to-rose-500 shadow-[0_0_14px_rgba(249,115,22,0.85)] transition-all duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-zinc-400">
            <span>Cargando tu gimnasio...</span>
            <span className="text-orange-400 font-bold">{progress}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
