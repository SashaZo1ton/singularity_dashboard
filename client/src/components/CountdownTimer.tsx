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
    <div className="relative flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 hud-panel rounded-full aspect-square w-full max-w-[200px] sm:max-w-[260px] md:max-w-[300px] lg:max-w-[360px] mx-auto overflow-hidden group cursor-pointer transition-all duration-500 hover:scale-105 hover:shadow-[0_0_50px_rgba(6,182,212,0.3)]">
      {/* Dynamic Rotating Rings - Perfectly Centered & Symmetric */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="absolute w-[95%] h-[95%] rounded-full border border-cyan-500/30 border-t-transparent border-b-transparent animate-[spin_20s_linear_infinite] group-hover:animate-[spin_5s_linear_infinite] transition-all duration-700"></div>
        <div className="absolute w-[85%] h-[85%] rounded-full border-2 border-cyan-400/20 border-l-transparent border-r-transparent animate-[spin_15s_linear_infinite_reverse] group-hover:animate-[spin_3s_linear_infinite_reverse] group-hover:border-cyan-400/40 transition-all duration-700"></div>
        <div className="absolute w-[75%] h-[75%] rounded-full border border-cyan-300/10 border-dashed animate-[spin_30s_linear_infinite] group-hover:scale-110 transition-transform duration-500"></div>
        <div className="absolute w-[65%] h-[65%] rounded-full border-4 border-cyan-500/5 animate-pulse group-hover:border-cyan-500/20 group-hover:scale-90 transition-all duration-500"></div>
      </div>

      {/* Background Core Image */}
      <img 
        src="https://files.manuscdn.com/user_upload_by_module/session_file/310419663030501968/qtDcYZRlgOvVhAkN.png" 
        alt="Core" 
        className="absolute inset-0 w-full h-full object-contain opacity-20 animate-pulse pointer-events-none"
      />
      
      <div className="z-10 text-center space-y-1 sm:space-y-2 relative flex flex-col items-center justify-center h-full pb-2 sm:pb-4">
        <h2 className="text-cyan-400 text-[8px] sm:text-[9px] tracking-[0.3em] uppercase animate-pulse font-bold mb-0.5 sm:mb-1">Time to Singularity</h2>
        
        <div className="flex items-baseline justify-center gap-2 sm:gap-3 text-white hud-text-glow drop-shadow-[0_0_15px_rgba(255,255,255,0.8)]">
          <div className="flex flex-col items-center">
            <span className="text-2xl sm:text-3xl lg:text-4xl font-bold font-display tracking-tighter text-white">{timeLeft.years}</span>
            <span className="text-[7px] sm:text-[8px] text-cyan-100/80 uppercase tracking-widest mt-0.5 font-bold">Years</span>
          </div>
          <span className="text-lg sm:text-2xl text-cyan-500/50 font-light self-center mb-3 sm:mb-4">:</span>
          <div className="flex flex-col items-center">
            <span className="text-2xl sm:text-3xl lg:text-4xl font-bold font-display tracking-tighter text-white">{String(timeLeft.days).padStart(3, '0')}</span>
            <span className="text-[7px] sm:text-[8px] text-cyan-100/80 uppercase tracking-widest mt-0.5 font-bold">Days</span>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 sm:gap-3 text-cyan-100 border-t border-cyan-500/20 pt-1.5 sm:pt-2 mx-auto w-fit px-2 sm:px-3 mt-0.5 sm:mt-1">
          <div className="flex flex-col items-center w-7 sm:w-10">
            <span className="text-sm sm:text-lg font-mono font-bold text-white">{String(timeLeft.hours).padStart(2, '0')}</span>
            <span className="text-[6px] sm:text-[7px] text-cyan-400/80 uppercase tracking-wider">HRS</span>
          </div>
          <div className="flex flex-col items-center w-7 sm:w-10">
            <span className="text-sm sm:text-lg font-mono font-bold text-white">{String(timeLeft.minutes).padStart(2, '0')}</span>
            <span className="text-[6px] sm:text-[7px] text-cyan-400/80 uppercase tracking-wider">MIN</span>
          </div>
          <div className="flex flex-col items-center w-7 sm:w-10">
            <span className="text-sm sm:text-lg font-mono font-bold text-white">{String(timeLeft.seconds).padStart(2, '0')}</span>
            <span className="text-[6px] sm:text-[7px] text-cyan-400/80 uppercase tracking-wider">SEC</span>
          </div>
          <div className="flex flex-col items-center w-6 sm:w-8 border-l border-cyan-500/20 pl-1.5 sm:pl-2">
            <span className="text-xs sm:text-base text-cyan-300 font-mono">{String(timeLeft.milliseconds).padStart(2, '0')}</span>
            <span className="text-[6px] sm:text-[7px] text-cyan-500/70 uppercase tracking-wider">MS</span>
          </div>
        </div>

        {/* Confidence indicator */}
        <div className="text-[6px] sm:text-[7px] text-cyan-500/40 tracking-widest uppercase mt-0.5">
          Confidence: {estimate.confidence} • Exponential Model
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
        className="absolute bottom-2 sm:bottom-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-cyan-950/80 border border-cyan-500/30 text-cyan-400 text-[9px] sm:text-[10px] px-2 sm:px-3 py-0.5 sm:py-1 rounded-full hover:bg-cyan-900 hover:text-cyan-200 uppercase tracking-widest font-bold z-20"
      >
        Ask JARVIS
      </button>
    </div>
  );
}
