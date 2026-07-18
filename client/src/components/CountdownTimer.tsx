import { useEffect, useState, useRef, useMemo } from "react";
import { useAudioEngine } from "@/hooks/useAudioEngine";
import { getSingularityEstimate, SCENARIOS, type ScenarioType } from "@/lib/sriCalculator";

interface CountdownTimerProps {
  scenario?: ScenarioType;
}

export function CountdownTimer({ scenario = 'base' }: CountdownTimerProps) {
  const { playTickSound, speakTime } = useAudioEngine();
  const lastMinuteRef = useRef<number>(-1);
  const estimate = useMemo(() => getSingularityEstimate(scenario), [scenario]);
  const config = SCENARIOS[scenario];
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

        // Play tick sound on minute change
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
    <div className="relative flex flex-col items-center justify-center p-8 hud-panel rounded-full aspect-square w-full max-w-[500px] mx-auto overflow-hidden group cursor-pointer">
      {/* Dynamic Rotating Rings — v4.6 style, no hover acceleration */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        {/* Outer Ring - Clockwise */}
        <div className="absolute w-[95%] h-[95%] rounded-full border border-cyan-500/30 border-t-transparent border-b-transparent animate-[spin_20s_linear_infinite]"></div>

        {/* Middle Ring - Counter-Clockwise */}
        <div className="absolute w-[85%] h-[85%] rounded-full border-2 border-cyan-400/20 border-l-transparent border-r-transparent animate-[spin_15s_linear_infinite_reverse]"></div>

        {/* Inner Ring - Clockwise Slow */}
        <div className="absolute w-[75%] h-[75%] rounded-full border border-cyan-300/10 border-dashed animate-[spin_30s_linear_infinite]"></div>

        {/* Core Ring - Pulse */}
        <div className="absolute w-[65%] h-[65%] rounded-full border-4 border-cyan-500/5 animate-pulse"></div>
      </div>

      <div className="z-10 text-center space-y-6 relative">
        <h2 className="text-cyan-400 text-sm tracking-[0.3em] uppercase animate-pulse font-bold">Time to Singularity</h2>

        <div className="flex items-baseline justify-center gap-6 text-white hud-text-glow">
          <div className="flex flex-col items-center">
            <span className="text-5xl sm:text-6xl lg:text-7xl font-bold font-display tracking-tighter">{timeLeft.years}</span>
            <span className="text-xs text-cyan-500/70 uppercase tracking-widest mt-1">Years</span>
          </div>
          <span className="text-4xl sm:text-5xl text-cyan-500/50 font-light">:</span>
          <div className="flex flex-col items-center">
            <span className="text-5xl sm:text-6xl lg:text-7xl font-bold font-display tracking-tighter">{String(timeLeft.days).padStart(3, '0')}</span>
            <span className="text-xs text-cyan-500/70 uppercase tracking-widest mt-1">Days</span>
          </div>
        </div>

        <div className="flex items-center justify-center gap-4 sm:gap-6 text-cyan-100 border-t border-cyan-500/20 pt-4 mx-auto w-fit px-4 sm:px-6">
          <div className="flex flex-col items-center w-12 sm:w-16">
            <span className="text-xl sm:text-2xl font-mono">{String(timeLeft.hours).padStart(2, '0')}</span>
            <span className="text-[9px] text-cyan-500/70 uppercase tracking-wider">HRS</span>
          </div>
          <div className="flex flex-col items-center w-12 sm:w-16">
            <span className="text-xl sm:text-2xl font-mono">{String(timeLeft.minutes).padStart(2, '0')}</span>
            <span className="text-[9px] text-cyan-500/70 uppercase tracking-wider">MIN</span>
          </div>
          <div className="flex flex-col items-center w-12 sm:w-16">
            <span className="text-xl sm:text-2xl font-mono">{String(timeLeft.seconds).padStart(2, '0')}</span>
            <span className="text-[9px] text-cyan-500/70 uppercase tracking-wider">SEC</span>
          </div>
          <div className="flex flex-col items-center w-10 sm:w-12 border-l border-cyan-500/20 pl-3 sm:pl-4">
            <span className="text-lg sm:text-xl text-cyan-400 font-mono">{String(timeLeft.milliseconds).padStart(2, '0')}</span>
            <span className="text-[9px] text-cyan-500/70 uppercase tracking-wider">MS</span>
          </div>
        </div>

        {/* Scenario indicator */}
        <div className="text-[7px] sm:text-[8px] text-cyan-500/40 tracking-widest uppercase mt-1">
          {config.icon} {config.label} • SRI ≥ {config.targetSRI}% • Logistic Model
        </div>
      </div>

      {/* SVG Overlay for Precision Markers */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-40" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="49" fill="none" stroke="cyan" strokeWidth="0.1" />
        <path d="M50 2 V5 M50 95 V98 M2 50 H5 M95 50 H98" stroke="cyan" strokeWidth="0.5" />
      </svg>

      {/* JARVIS Voice Trigger */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          speakTime(timeLeft.years, timeLeft.days, timeLeft.hours, timeLeft.minutes);
        }}
        className="absolute bottom-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-cyan-950/80 border border-cyan-500/30 text-cyan-400 text-[10px] px-3 py-1 rounded-full hover:bg-cyan-900 hover:text-cyan-200 uppercase tracking-widest font-bold z-20"
      >
        Ask JARVIS
      </button>
    </div>
  );
}
