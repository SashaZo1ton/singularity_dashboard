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
    <div className="relative flex flex-col items-center justify-center p-8 hud-panel rounded-full aspect-square w-full max-w-[500px] mx-auto">
      {/* Arc Reactor Background */}
      <div className="absolute inset-0 rounded-full border-4 border-cyan-500/20 animate-[spin_10s_linear_infinite]"></div>
      <div className="absolute inset-4 rounded-full border-2 border-cyan-400/10 animate-[spin_15s_linear_infinite_reverse]"></div>
      <img 
        src="/images/arc-reactor-core.png" 
        alt="Core" 
        className="absolute inset-0 w-full h-full object-contain opacity-30 animate-pulse"
      />
      
      <div className="z-10 text-center space-y-4">
        <h2 className="text-cyan-400 text-sm tracking-[0.3em] uppercase animate-pulse">Time to Singularity</h2>
        
        <div className="flex items-baseline justify-center gap-4 text-white hud-text-glow">
          <div className="flex flex-col items-center">
            <span className="text-6xl font-bold">{timeLeft.years}</span>
            <span className="text-xs text-cyan-500/70 uppercase">Years</span>
          </div>
          <span className="text-4xl text-cyan-500">:</span>
          <div className="flex flex-col items-center">
            <span className="text-6xl font-bold">{String(timeLeft.days).padStart(3, '0')}</span>
            <span className="text-xs text-cyan-500/70 uppercase">Days</span>
          </div>
        </div>

        <div className="flex items-center justify-center gap-4 text-cyan-100">
          <div className="flex flex-col items-center w-16">
            <span className="text-2xl">{String(timeLeft.hours).padStart(2, '0')}</span>
            <span className="text-[10px] text-cyan-500/70 uppercase">HRS</span>
          </div>
          <div className="flex flex-col items-center w-16">
            <span className="text-2xl">{String(timeLeft.minutes).padStart(2, '0')}</span>
            <span className="text-[10px] text-cyan-500/70 uppercase">MIN</span>
          </div>
          <div className="flex flex-col items-center w-16">
            <span className="text-2xl">{String(timeLeft.seconds).padStart(2, '0')}</span>
            <span className="text-[10px] text-cyan-500/70 uppercase">SEC</span>
          </div>
          <div className="flex flex-col items-center w-12">
            <span className="text-xl text-cyan-400">{String(timeLeft.milliseconds).padStart(2, '0')}</span>
            <span className="text-[10px] text-cyan-500/70 uppercase">MS</span>
          </div>
        </div>
      </div>

      {/* Decorative Rings */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="48" fill="none" stroke="cyan" strokeWidth="0.2" strokeDasharray="4 2" className="opacity-30" />
        <circle cx="50" cy="50" r="45" fill="none" stroke="cyan" strokeWidth="0.1" className="opacity-20" />
      </svg>
    </div>
  );
}
