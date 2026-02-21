import { useEffect, useState, useRef, useMemo } from "react";
import { useAudioEngine } from "@/hooks/useAudioEngine";
import { getSingularityEstimate } from "@/lib/sriCalculator";

export function CountdownTimer() {
  const { playTickSound, speakTime } = useAudioEngine();
  const lastMinuteRef = useRef<number>(-1);
  const estimate = useMemo(() => getSingularityEstimate(), []);
  const [timeLeft, setTimeLeft] = useState({
    years: 0,
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    milliseconds: 0
  });

  useEffect(() => {
    const target = estimate.date.getTime();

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
  }, [estimate.date]);

  return (
    <div className="relative flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 aspect-square w-full max-w-[220px] sm:max-w-[280px] md:max-w-[320px] lg:max-w-[380px] mx-auto overflow-hidden group cursor-pointer transition-all duration-700 hover:scale-105">
      
      {/* Outer glow ring */}
      <div className="absolute inset-0 rounded-full opacity-30 group-hover:opacity-60 transition-opacity duration-700"
        style={{
          background: 'radial-gradient(circle, transparent 55%, rgba(0, 240, 255, 0.08) 65%, rgba(0, 240, 255, 0.15) 75%, transparent 85%)',
        }}
      />

      {/* Rotating precision rings */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        {/* Outermost ring — dashed, slow */}
        <div className="absolute w-[98%] h-[98%] rounded-full border border-dashed border-cyan-500/15 animate-[spin_60s_linear_infinite]" />
        
        {/* Ring 1 — solid, medium speed */}
        <div className="absolute w-[92%] h-[92%] rounded-full border border-cyan-500/25 border-t-cyan-400/60 border-b-transparent animate-[spin_20s_linear_infinite] group-hover:animate-[spin_6s_linear_infinite] transition-all duration-700"
          style={{ filter: 'drop-shadow(0 0 3px rgba(0, 240, 255, 0.4))' }}
        />
        
        {/* Ring 2 — double border, reverse */}
        <div className="absolute w-[84%] h-[84%] rounded-full border-2 border-cyan-400/15 border-l-cyan-400/50 border-r-transparent animate-[spin_15s_linear_infinite_reverse] group-hover:animate-[spin_4s_linear_infinite_reverse] group-hover:border-cyan-400/30 transition-all duration-700"
          style={{ filter: 'drop-shadow(0 0 4px rgba(0, 240, 255, 0.3))' }}
        />
        
        {/* Ring 3 — thin, dashed */}
        <div className="absolute w-[76%] h-[76%] rounded-full border border-dashed border-cyan-300/10 animate-[spin_30s_linear_infinite] group-hover:scale-105 transition-transform duration-500" />
        
        {/* Ring 4 — pulse glow */}
        <div className="absolute w-[68%] h-[68%] rounded-full border-2 border-cyan-500/5 animate-pulse-ring group-hover:border-cyan-500/15 transition-all duration-500" />

        {/* Tick marks around outer ring */}
        <svg className="absolute w-[96%] h-[96%] animate-[spin_120s_linear_infinite]" viewBox="0 0 200 200">
          {Array.from({ length: 60 }).map((_, i) => {
            const angle = (i * 6 * Math.PI) / 180;
            const isMajor = i % 5 === 0;
            const r1 = isMajor ? 92 : 94;
            const r2 = 98;
            return (
              <line
                key={i}
                x1={100 + r1 * Math.cos(angle)}
                y1={100 + r1 * Math.sin(angle)}
                x2={100 + r2 * Math.cos(angle)}
                y2={100 + r2 * Math.sin(angle)}
                stroke={isMajor ? "rgba(0, 240, 255, 0.5)" : "rgba(0, 240, 255, 0.15)"}
                strokeWidth={isMajor ? "1" : "0.5"}
              />
            );
          })}
        </svg>
      </div>

      {/* Background Core Glow */}
      <div className="absolute inset-0 rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(0, 240, 255, 0.08) 0%, rgba(0, 191, 255, 0.04) 40%, transparent 70%)',
          animation: 'pulse-ring 4s ease-in-out infinite',
        }}
      />
      
      {/* Central content */}
      <div className="z-10 text-center relative flex flex-col items-center justify-center h-full pb-2 sm:pb-4">
        {/* Label */}
        <div className="mb-1 sm:mb-2">
          <h2 className="text-cyan-400/80 text-[7px] sm:text-[8px] tracking-[0.4em] uppercase font-bold animate-hud-flicker" style={{ fontFamily: 'Orbitron, sans-serif' }}>
            Time to Singularity
          </h2>
          <div className="w-16 sm:w-24 h-px mx-auto mt-1 bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
        </div>
        
        {/* Main countdown — Years : Days */}
        <div className="flex items-baseline justify-center gap-2 sm:gap-3 text-white">
          <div className="flex flex-col items-center">
            <span className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tighter text-white hud-text-glow" style={{ fontFamily: 'Orbitron, sans-serif' }}>
              {timeLeft.years}
            </span>
            <span className="text-[6px] sm:text-[7px] text-cyan-300/60 uppercase tracking-[0.3em] mt-0.5 font-semibold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Years</span>
          </div>
          <span className="text-xl sm:text-2xl text-cyan-500/30 font-light self-center mb-4 sm:mb-5 animate-pulse">:</span>
          <div className="flex flex-col items-center">
            <span className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tighter text-white hud-text-glow" style={{ fontFamily: 'Orbitron, sans-serif' }}>
              {String(timeLeft.days).padStart(3, '0')}
            </span>
            <span className="text-[6px] sm:text-[7px] text-cyan-300/60 uppercase tracking-[0.3em] mt-0.5 font-semibold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Days</span>
          </div>
        </div>

        {/* Separator line */}
        <div className="w-20 sm:w-32 h-px mx-auto my-1.5 sm:my-2 bg-gradient-to-r from-transparent via-cyan-500/30 to-transparent" />

        {/* Sub-countdown — HRS : MIN : SEC : MS */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-2.5 text-cyan-100">
          {[
            { val: String(timeLeft.hours).padStart(2, '0'), label: 'HRS' },
            { val: String(timeLeft.minutes).padStart(2, '0'), label: 'MIN' },
            { val: String(timeLeft.seconds).padStart(2, '0'), label: 'SEC' },
          ].map((item, idx) => (
            <div key={idx} className="flex flex-col items-center w-8 sm:w-11">
              <span className="text-sm sm:text-lg font-bold text-white/90" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
                {item.val}
              </span>
              <span className="text-[5px] sm:text-[6px] text-cyan-500/50 uppercase tracking-wider">{item.label}</span>
            </div>
          ))}
          <div className="flex flex-col items-center w-7 sm:w-9 border-l border-cyan-500/15 pl-1.5 sm:pl-2">
            <span className="text-xs sm:text-base text-cyan-400/70" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
              {String(timeLeft.milliseconds).padStart(2, '0')}
            </span>
            <span className="text-[5px] sm:text-[6px] text-cyan-500/40 uppercase tracking-wider">MS</span>
          </div>
        </div>

        {/* Confidence indicator */}
        <div className="mt-1.5 sm:mt-2 text-[5px] sm:text-[6px] text-cyan-500/30 tracking-[0.2em] uppercase" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
          Confidence: {estimate.confidence} • Exponential Model
        </div>
      </div>

      {/* SVG Precision Markers */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-30" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="49" fill="none" stroke="cyan" strokeWidth="0.1" />
        <path d="M50 1 V4 M50 96 V99 M1 50 H4 M96 50 H99" stroke="cyan" strokeWidth="0.4" />
        {/* Cross-hair */}
        <line x1="48" y1="50" x2="52" y2="50" stroke="rgba(0,240,255,0.2)" strokeWidth="0.2" />
        <line x1="50" y1="48" x2="50" y2="52" stroke="rgba(0,240,255,0.2)" strokeWidth="0.2" />
      </svg>

      {/* JARVIS Voice Trigger */}
      <button 
        onClick={(e) => {
          e.stopPropagation();
          speakTime(timeLeft.years, timeLeft.days, timeLeft.hours, timeLeft.minutes);
        }}
        className="absolute bottom-3 sm:bottom-5 opacity-0 group-hover:opacity-100 transition-all duration-300 bg-cyan-950/80 border border-cyan-500/30 text-cyan-400 text-[8px] sm:text-[9px] px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full hover:bg-cyan-900/80 hover:text-cyan-200 hover:border-cyan-400/60 uppercase tracking-[0.2em] font-bold z-20 backdrop-blur-sm"
        style={{ fontFamily: 'Space Grotesk, sans-serif' }}
      >
        Ask JARVIS
      </button>
    </div>
  );
}
