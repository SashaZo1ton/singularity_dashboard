import { useEffect, useState } from "react";
import { SINGULARITY_DATA } from "@/lib/data";

export function CountdownTimer() {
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
      }
    }, 10);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative flex flex-col items-center justify-center p-8 hud-panel rounded-full aspect-square w-full max-w-[320px] lg:max-w-[360px] mx-auto overflow-hidden">
      {/* Dynamic Rotating Rings - Perfectly Centered & Symmetric */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        {/* Outer Ring - Clockwise */}
        <div className="absolute w-[95%] h-[95%] rounded-full border border-cyan-500/30 border-t-transparent border-b-transparent animate-[spin_20s_linear_infinite]"></div>
        
        {/* Middle Ring - Counter-Clockwise */}
        <div className="absolute w-[85%] h-[85%] rounded-full border-2 border-cyan-400/20 border-l-transparent border-r-transparent animate-[spin_15s_linear_infinite_reverse]"></div>
        
        {/* Inner Ring - Clockwise Fast */}
        <div className="absolute w-[75%] h-[75%] rounded-full border border-cyan-300/10 border-dashed animate-[spin_30s_linear_infinite]"></div>
        
        {/* Core Ring - Pulse */}
        <div className="absolute w-[65%] h-[65%] rounded-full border-4 border-cyan-500/5 animate-pulse"></div>
      </div>

      {/* Background Core Image */}
      <img 
        src="/images/arc-reactor-core.png" 
        alt="Core" 
        className="absolute inset-0 w-full h-full object-contain opacity-20 animate-pulse pointer-events-none"
      />
      
      {/* TOP SECTION: Title + Years/Days */}
      <div className="absolute top-[22%] left-0 right-0 z-10 flex flex-col items-center justify-center text-center">
        <h2 className="text-cyan-400 text-[9px] tracking-[0.3em] uppercase animate-pulse font-bold mb-1">Time to Singularity</h2>
        
        <div className="flex items-baseline justify-center gap-3 text-white hud-text-glow drop-shadow-[0_0_15px_rgba(255,255,255,0.8)]">
          <div className="flex flex-col items-center">
            <span className="text-3xl font-bold font-display tracking-tighter text-white">{timeLeft.years}</span>
            <span className="text-[8px] text-cyan-100/80 uppercase tracking-widest mt-0.5 font-bold">Years</span>
          </div>
          <span className="text-xl text-cyan-500/50 font-light self-center mb-4">:</span>
          <div className="flex flex-col items-center">
            <span className="text-3xl font-bold font-display tracking-tighter text-white">{String(timeLeft.days).padStart(3, '0')}</span>
            <span className="text-[8px] text-cyan-100/80 uppercase tracking-widest mt-0.5 font-bold">Days</span>
          </div>
        </div>
      </div>

      {/* BOTTOM SECTION: Hrs/Min/Sec/Ms */}
      <div className="absolute bottom-[22%] left-0 right-0 z-10 flex flex-col items-center justify-center text-center">
        <div className="flex items-center justify-center gap-3 text-cyan-100 border-t border-cyan-500/20 pt-2 mx-auto w-fit px-3">
          <div className="flex flex-col items-center w-10">
            <span className="text-lg font-mono font-bold text-white">{String(timeLeft.hours).padStart(2, '0')}</span>
            <span className="text-[7px] text-cyan-400/80 uppercase tracking-wider">HRS</span>
          </div>
          <div className="flex flex-col items-center w-10">
            <span className="text-lg font-mono font-bold text-white">{String(timeLeft.minutes).padStart(2, '0')}</span>
            <span className="text-[7px] text-cyan-400/80 uppercase tracking-wider">MIN</span>
          </div>
          <div className="flex flex-col items-center w-10">
            <span className="text-lg font-mono font-bold text-white">{String(timeLeft.seconds).padStart(2, '0')}</span>
            <span className="text-[7px] text-cyan-400/80 uppercase tracking-wider">SEC</span>
          </div>
          <div className="flex flex-col items-center w-8 border-l border-cyan-500/20 pl-2">
            <span className="text-base text-cyan-300 font-mono">{String(timeLeft.milliseconds).padStart(2, '0')}</span>
            <span className="text-[7px] text-cyan-500/70 uppercase tracking-wider">MS</span>
          </div>
        </div>
      </div>

      {/* SVG Overlay for Precision Markers */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-40" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="49" fill="none" stroke="cyan" strokeWidth="0.1" />
        <path d="M50 2 V5 M50 95 V98 M2 50 H5 M95 50 H98" stroke="cyan" strokeWidth="0.5" />
      </svg>
    </div>
  );
}
