import { useEffect, useState, useRef, useMemo } from "react";
import { useAudioEngine } from "@/hooks/useAudioEngine";
import { getSingularityEstimate, SCENARIOS, type ScenarioType } from "@/lib/sriCalculator";
import { ArcReactor } from "./ArcReactor";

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
    /* arc-reactor-container triggers hover vibration via CSS */
    <div className="arc-reactor-container relative flex flex-col items-center justify-center aspect-square w-full max-w-[500px] mx-auto overflow-hidden group cursor-pointer rounded-full">

      {/* ── ARC REACTOR background ── */}
      <ArcReactor />

      {/* ── TIMER CONTENT — sits above the reactor ── */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center px-4 py-6 select-none"
        style={{ textShadow: '0 0 20px rgba(0,212,255,0.8), 0 0 40px rgba(0,212,255,0.4)' }}
      >
        <h2 className="text-cyan-400 text-[10px] sm:text-xs tracking-[0.3em] uppercase animate-pulse font-bold mb-3">
          Time to Singularity
        </h2>

        {/* Main years : days */}
        <div className="flex items-baseline justify-center gap-3 sm:gap-5 text-white">
          <div className="flex flex-col items-center">
            <span className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold font-display tracking-tighter leading-none"
              style={{ textShadow: '0 0 30px rgba(255,255,255,0.9), 0 0 60px rgba(0,212,255,0.6)' }}
            >
              {timeLeft.years}
            </span>
            <span className="text-[9px] text-cyan-400/70 uppercase tracking-widest mt-1">Years</span>
          </div>
          <span className="text-3xl sm:text-4xl text-cyan-500/50 font-light mb-3">:</span>
          <div className="flex flex-col items-center">
            <span className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold font-display tracking-tighter leading-none"
              style={{ textShadow: '0 0 30px rgba(255,255,255,0.9), 0 0 60px rgba(0,212,255,0.6)' }}
            >
              {String(timeLeft.days).padStart(3, '0')}
            </span>
            <span className="text-[9px] text-cyan-400/70 uppercase tracking-widest mt-1">Days</span>
          </div>
        </div>

        {/* Hours / Min / Sec / Ms */}
        <div className="flex items-center justify-center gap-3 sm:gap-5 text-cyan-100 border-t border-cyan-500/20 pt-3 mt-3 w-fit px-4">
          <div className="flex flex-col items-center w-10 sm:w-14">
            <span className="text-lg sm:text-2xl font-mono font-semibold">{String(timeLeft.hours).padStart(2, '0')}</span>
            <span className="text-[8px] text-cyan-500/60 uppercase tracking-wider">HRS</span>
          </div>
          <div className="flex flex-col items-center w-10 sm:w-14">
            <span className="text-lg sm:text-2xl font-mono font-semibold">{String(timeLeft.minutes).padStart(2, '0')}</span>
            <span className="text-[8px] text-cyan-500/60 uppercase tracking-wider">MIN</span>
          </div>
          <div className="flex flex-col items-center w-10 sm:w-14">
            <span className="text-lg sm:text-2xl font-mono font-semibold">{String(timeLeft.seconds).padStart(2, '0')}</span>
            <span className="text-[8px] text-cyan-500/60 uppercase tracking-wider">SEC</span>
          </div>
          <div className="flex flex-col items-center w-9 sm:w-11 border-l border-cyan-500/20 pl-3">
            <span className="text-base sm:text-xl text-cyan-400 font-mono">{String(timeLeft.milliseconds).padStart(2, '0')}</span>
            <span className="text-[8px] text-cyan-500/60 uppercase tracking-wider">MS</span>
          </div>
        </div>

        {/* Scenario indicator */}
        <div className="text-[7px] sm:text-[8px] text-cyan-500/40 tracking-widest uppercase mt-2">
          {config.icon} {config.label} · SRI ≥ {config.targetSRI}%
        </div>
      </div>

      {/* JARVIS Voice Trigger — appears on hover */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          speakTime(timeLeft.years, timeLeft.days, timeLeft.hours, timeLeft.minutes);
        }}
        className="absolute bottom-6 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-cyan-950/80 border border-cyan-500/30 text-cyan-400 text-[10px] px-3 py-1 rounded-full hover:bg-cyan-900 hover:text-cyan-200 uppercase tracking-widest font-bold z-20"
      >
        Ask JARVIS
      </button>
    </div>
  );
}
