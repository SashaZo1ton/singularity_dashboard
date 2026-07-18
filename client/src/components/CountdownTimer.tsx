import { useEffect, useState, useRef } from "react";
import { SINGULARITY_DATA } from "@/lib/data";
import { useAudioEngine } from "@/hooks/useAudioEngine";

export function CountdownTimer() {
  const { playTickSound, speakTime } = useAudioEngine();
  const lastMinuteRef = useRef<number>(-1);
  const [timeLeft, setTimeLeft] = useState({
    years: 0,
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    milliseconds: 0
  });

  useEffect(() => {
    const target = new Date(SINGULARITY_DATA.countdown.targetDate).getTime();

    const interval = setInterval(() => {
      const now = new Date().getTime();
      const difference = target - now;

      if (difference > 0) {
        setTimeLeft({
          years: Math.floor(difference / (1000 * 60 * 60 * 24 * 365)),
          days: Math.floor((difference % (1000 * 60 * 60 * 24 * 365)) / (1000 * 60 * 60 * 24)),
          hours: Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
          minutes: Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60)),
          seconds: Math.floor((difference % (1000 * 60)) / 1000),
          milliseconds: Math.floor((difference % 1000) / 10)
        });

        const currentMinute = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        if (lastMinuteRef.current !== -1 && lastMinuteRef.current !== currentMinute) {
          playTickSound();
        }
        lastMinuteRef.current = currentMinute;
      }
    }, 10);

    return () => clearInterval(interval);
  }, []);

  // SVG viewBox: 200×200, centre at (100,100)
  // Rings: r=92 (outer), r=78 (middle), r=64 (inner)
  // Each ring is a full circle — perfectly round by math, not CSS

  return (
    <div
      className="relative group cursor-pointer mx-auto"
      style={{ width: 340, height: 340, maxWidth: '90vw', maxHeight: '90vw' }}
    >
      {/* ── THREE PERFECT SVG RINGS ── */}
      <svg
        viewBox="0 0 200 200"
        className="absolute inset-0 w-full h-full"
        style={{ overflow: 'visible' }}
      >
        <defs>
          {/* Glow filter */}
          <filter id="ring-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="1.5" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id="ring-glow-hover" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {/* Outer ring — clockwise, 20s */}
        <circle
          cx="100" cy="100" r="92"
          fill="none"
          stroke="rgba(0,220,255,0.35)"
          strokeWidth="1.2"
          strokeDasharray="12 8"
          filter="url(#ring-glow)"
          className="animate-[spin_20s_linear_infinite] group-hover:animate-[spin_5s_linear_infinite]"
          style={{ transformOrigin: '100px 100px' }}
        />

        {/* Middle ring — counter-clockwise, 14s */}
        <circle
          cx="100" cy="100" r="78"
          fill="none"
          stroke="rgba(0,200,255,0.25)"
          strokeWidth="1.8"
          strokeDasharray="20 6"
          filter="url(#ring-glow)"
          className="animate-[spin_14s_linear_infinite_reverse] group-hover:animate-[spin_3s_linear_infinite_reverse]"
          style={{ transformOrigin: '100px 100px' }}
        />

        {/* Inner ring — clockwise, 9s */}
        <circle
          cx="100" cy="100" r="64"
          fill="none"
          stroke="rgba(0,240,255,0.18)"
          strokeWidth="1"
          strokeDasharray="5 10"
          filter="url(#ring-glow)"
          className="animate-[spin_9s_linear_infinite] group-hover:animate-[spin_2s_linear_infinite]"
          style={{ transformOrigin: '100px 100px' }}
        />

        {/* Pulsing core glow */}
        <circle
          cx="100" cy="100" r="50"
          fill="rgba(0,180,255,0.04)"
          stroke="rgba(0,200,255,0.08)"
          strokeWidth="0.5"
          className="animate-pulse"
          style={{ transformOrigin: '100px 100px' }}
        />

        {/* Cardinal tick marks */}
        <line x1="100" y1="6"  x2="100" y2="14" stroke="rgba(0,220,255,0.5)" strokeWidth="1" />
        <line x1="100" y1="186" x2="100" y2="194" stroke="rgba(0,220,255,0.5)" strokeWidth="1" />
        <line x1="6"  y1="100" x2="14"  y2="100" stroke="rgba(0,220,255,0.5)" strokeWidth="1" />
        <line x1="186" y1="100" x2="194" y2="100" stroke="rgba(0,220,255,0.5)" strokeWidth="1" />
      </svg>

      {/* ── TIMER CONTENT — centred over the SVG ── */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center select-none z-10">
        <h2 className="text-cyan-400 text-[9px] tracking-[0.3em] uppercase animate-pulse font-bold mb-2">
          Time to Singularity
        </h2>

        {/* Years : Days */}
        <div className="flex items-baseline justify-center gap-3 text-white"
          style={{ textShadow: '0 0 20px rgba(255,255,255,0.8), 0 0 40px rgba(0,212,255,0.5)' }}
        >
          <div className="flex flex-col items-center">
            <span className="text-4xl font-bold font-display tracking-tighter">{timeLeft.years}</span>
            <span className="text-[8px] text-cyan-300/70 uppercase tracking-widest mt-0.5">Years</span>
          </div>
          <span className="text-2xl text-cyan-500/40 font-light mb-3">:</span>
          <div className="flex flex-col items-center">
            <span className="text-4xl font-bold font-display tracking-tighter">{String(timeLeft.days).padStart(3, '0')}</span>
            <span className="text-[8px] text-cyan-300/70 uppercase tracking-widest mt-0.5">Days</span>
          </div>
        </div>

        {/* HRS / MIN / SEC / MS */}
        <div className="flex items-center justify-center gap-3 text-cyan-100 border-t border-cyan-500/20 pt-2 mt-2 px-3">
          <div className="flex flex-col items-center w-9">
            <span className="text-base font-mono font-bold text-white">{String(timeLeft.hours).padStart(2, '0')}</span>
            <span className="text-[7px] text-cyan-400/70 uppercase tracking-wider">HRS</span>
          </div>
          <div className="flex flex-col items-center w-9">
            <span className="text-base font-mono font-bold text-white">{String(timeLeft.minutes).padStart(2, '0')}</span>
            <span className="text-[7px] text-cyan-400/70 uppercase tracking-wider">MIN</span>
          </div>
          <div className="flex flex-col items-center w-9">
            <span className="text-base font-mono font-bold text-white">{String(timeLeft.seconds).padStart(2, '0')}</span>
            <span className="text-[7px] text-cyan-400/70 uppercase tracking-wider">SEC</span>
          </div>
          <div className="flex flex-col items-center w-8 border-l border-cyan-500/20 pl-2">
            <span className="text-sm text-cyan-300 font-mono">{String(timeLeft.milliseconds).padStart(2, '0')}</span>
            <span className="text-[7px] text-cyan-500/60 uppercase tracking-wider">MS</span>
          </div>
        </div>
      </div>

      {/* JARVIS button — appears on hover */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          speakTime(timeLeft.years, timeLeft.days, timeLeft.hours, timeLeft.minutes);
        }}
        className="absolute bottom-4 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-cyan-950/80 border border-cyan-500/30 text-cyan-400 text-[10px] px-3 py-1 rounded-full hover:bg-cyan-900 hover:text-cyan-200 uppercase tracking-widest font-bold z-20 whitespace-nowrap"
      >
        Ask JARVIS
      </button>
    </div>
  );
}
