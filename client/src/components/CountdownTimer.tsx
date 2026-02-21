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

        const currentMinute = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        if (lastMinuteRef.current !== -1 && lastMinuteRef.current !== currentMinute) {
          playTickSound();
        }
        lastMinuteRef.current = currentMinute;
      }
    }, 10);

    return () => clearInterval(interval);
  }, [estimate.date]);

  // Dynamic color based on scenario
  const accentColor = config.color;
  const accentRgb = scenario === 'optimistic' ? '0, 255, 136' 
    : scenario === 'conservative' ? '255, 107, 53' 
    : '0, 240, 255';

  return (
    <div className="relative flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 aspect-square w-full max-w-[220px] sm:max-w-[280px] md:max-w-[320px] lg:max-w-[380px] mx-auto overflow-hidden group cursor-pointer transition-all duration-700 hover:scale-105">
      
      {/* Outer glow ring — color changes with scenario */}
      <div className="absolute inset-0 rounded-full opacity-30 group-hover:opacity-60 transition-all duration-700"
        style={{
          background: `radial-gradient(circle, transparent 55%, rgba(${accentRgb}, 0.08) 65%, rgba(${accentRgb}, 0.15) 75%, transparent 85%)`,
        }}
      />

      {/* Rotating precision rings */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        {/* Outermost ring — dashed, slow */}
        <div className="absolute w-[98%] h-[98%] rounded-full border border-dashed animate-[spin_60s_linear_infinite] transition-colors duration-700"
          style={{ borderColor: `rgba(${accentRgb}, 0.15)` }}
        />
        
        {/* Ring 1 — solid, medium speed */}
        <div className="absolute w-[92%] h-[92%] rounded-full border animate-[spin_20s_linear_infinite] group-hover:animate-[spin_6s_linear_infinite] transition-all duration-700"
          style={{ 
            borderColor: `rgba(${accentRgb}, 0.25)`,
            borderTopColor: `rgba(${accentRgb}, 0.6)`,
            borderBottomColor: 'transparent',
            filter: `drop-shadow(0 0 3px rgba(${accentRgb}, 0.4))`,
          }}
        />
        
        {/* Ring 2 — double border, reverse */}
        <div className="absolute w-[84%] h-[84%] rounded-full border-2 animate-[spin_15s_linear_infinite_reverse] group-hover:animate-[spin_4s_linear_infinite_reverse] transition-all duration-700"
          style={{ 
            borderColor: `rgba(${accentRgb}, 0.15)`,
            borderLeftColor: `rgba(${accentRgb}, 0.5)`,
            borderRightColor: 'transparent',
            filter: `drop-shadow(0 0 4px rgba(${accentRgb}, 0.3))`,
          }}
        />
        
        {/* Ring 3 — thin, dashed */}
        <div className="absolute w-[76%] h-[76%] rounded-full border border-dashed animate-[spin_30s_linear_infinite] group-hover:scale-105 transition-all duration-500"
          style={{ borderColor: `rgba(${accentRgb}, 0.1)` }}
        />
        
        {/* Ring 4 — pulse glow */}
        <div className="absolute w-[68%] h-[68%] rounded-full border-2 animate-pulse-ring transition-all duration-500"
          style={{ borderColor: `rgba(${accentRgb}, 0.05)` }}
        />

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
                stroke={isMajor ? `rgba(${accentRgb}, 0.5)` : `rgba(${accentRgb}, 0.15)`}
                strokeWidth={isMajor ? "1" : "0.5"}
              />
            );
          })}
        </svg>
      </div>

      {/* Background Core Glow */}
      <div className="absolute inset-0 rounded-full pointer-events-none transition-all duration-700"
        style={{
          background: `radial-gradient(circle, rgba(${accentRgb}, 0.08) 0%, rgba(${accentRgb}, 0.04) 40%, transparent 70%)`,
          animation: 'pulse-ring 4s ease-in-out infinite',
        }}
      />
      
      {/* Central content */}
      <div className="z-10 text-center relative flex flex-col items-center justify-center h-full pb-2 sm:pb-4">
        {/* Label */}
        <div className="mb-1 sm:mb-2">
          <h2 className="text-[7px] sm:text-[8px] tracking-[0.4em] uppercase font-bold animate-hud-flicker transition-colors duration-500" 
            style={{ fontFamily: 'Orbitron, sans-serif', color: `${accentColor}cc` }}
          >
            Time to Singularity
          </h2>
          <div className="w-16 sm:w-24 h-px mx-auto mt-1 transition-all duration-500"
            style={{ background: `linear-gradient(to right, transparent, ${accentColor}80, transparent)` }}
          />
        </div>
        
        {/* Main countdown — Years : Days */}
        <div className="flex items-baseline justify-center gap-2 sm:gap-3 text-white">
          <div className="flex flex-col items-center">
            <span className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tighter text-white transition-all duration-500" 
              style={{ 
                fontFamily: 'Orbitron, sans-serif',
                textShadow: `0 0 20px ${accentColor}60, 0 0 40px ${accentColor}20`,
              }}
            >
              {timeLeft.years}
            </span>
            <span className="text-[6px] sm:text-[7px] uppercase tracking-[0.3em] mt-0.5 font-semibold transition-colors duration-500" 
              style={{ fontFamily: 'Space Grotesk, sans-serif', color: `rgba(${accentRgb}, 0.6)` }}
            >
              Years
            </span>
          </div>
          <span className="text-xl sm:text-2xl font-light self-center mb-4 sm:mb-5 animate-pulse transition-colors duration-500"
            style={{ color: `rgba(${accentRgb}, 0.3)` }}
          >:</span>
          <div className="flex flex-col items-center">
            <span className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tighter text-white transition-all duration-500" 
              style={{ 
                fontFamily: 'Orbitron, sans-serif',
                textShadow: `0 0 20px ${accentColor}60, 0 0 40px ${accentColor}20`,
              }}
            >
              {String(timeLeft.days).padStart(3, '0')}
            </span>
            <span className="text-[6px] sm:text-[7px] uppercase tracking-[0.3em] mt-0.5 font-semibold transition-colors duration-500" 
              style={{ fontFamily: 'Space Grotesk, sans-serif', color: `rgba(${accentRgb}, 0.6)` }}
            >
              Days
            </span>
          </div>
        </div>

        {/* Separator line */}
        <div className="w-20 sm:w-32 h-px mx-auto my-1.5 sm:my-2 transition-all duration-500"
          style={{ background: `linear-gradient(to right, transparent, rgba(${accentRgb}, 0.3), transparent)` }}
        />

        {/* Sub-countdown — HRS : MIN : SEC : MS */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-2.5">
          {[
            { val: String(timeLeft.hours).padStart(2, '0'), label: 'HRS' },
            { val: String(timeLeft.minutes).padStart(2, '0'), label: 'MIN' },
            { val: String(timeLeft.seconds).padStart(2, '0'), label: 'SEC' },
          ].map((item, idx) => (
            <div key={idx} className="flex flex-col items-center w-8 sm:w-11">
              <span className="text-sm sm:text-lg font-bold text-white/90" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
                {item.val}
              </span>
              <span className="text-[5px] sm:text-[6px] uppercase tracking-wider transition-colors duration-500"
                style={{ color: `rgba(${accentRgb}, 0.5)` }}
              >{item.label}</span>
            </div>
          ))}
          <div className="flex flex-col items-center w-7 sm:w-9 pl-1.5 sm:pl-2 transition-colors duration-500"
            style={{ borderLeft: `1px solid rgba(${accentRgb}, 0.15)` }}
          >
            <span className="text-xs sm:text-base transition-colors duration-500" 
              style={{ fontFamily: 'Share Tech Mono, monospace', color: `rgba(${accentRgb}, 0.7)` }}
            >
              {String(timeLeft.milliseconds).padStart(2, '0')}
            </span>
            <span className="text-[5px] sm:text-[6px] uppercase tracking-wider transition-colors duration-500"
              style={{ color: `rgba(${accentRgb}, 0.4)` }}
            >MS</span>
          </div>
        </div>

        {/* Scenario indicator */}
        <div className="mt-1.5 sm:mt-2 text-[5px] sm:text-[6px] tracking-[0.2em] uppercase transition-colors duration-500" 
          style={{ fontFamily: 'Space Grotesk, sans-serif', color: `rgba(${accentRgb}, 0.35)` }}
        >
          {config.icon} {config.label} • SRI ≥ {config.targetSRI}% • Logistic Model
        </div>
      </div>

      {/* SVG Precision Markers */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-30" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="49" fill="none" stroke={accentColor} strokeWidth="0.1" />
        <path d="M50 1 V4 M50 96 V99 M1 50 H4 M96 50 H99" stroke={accentColor} strokeWidth="0.4" />
        <line x1="48" y1="50" x2="52" y2="50" stroke={`rgba(${accentRgb}, 0.2)`} strokeWidth="0.2" />
        <line x1="50" y1="48" x2="50" y2="52" stroke={`rgba(${accentRgb}, 0.2)`} strokeWidth="0.2" />
      </svg>

      {/* JARVIS Voice Trigger */}
      <button 
        onClick={(e) => {
          e.stopPropagation();
          speakTime(timeLeft.years, timeLeft.days, timeLeft.hours, timeLeft.minutes);
        }}
        className="absolute bottom-3 sm:bottom-5 opacity-0 group-hover:opacity-100 transition-all duration-300 text-[8px] sm:text-[9px] px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full uppercase tracking-[0.2em] font-bold z-20 backdrop-blur-sm"
        style={{ 
          fontFamily: 'Space Grotesk, sans-serif',
          backgroundColor: `rgba(${accentRgb}, 0.1)`,
          borderColor: `rgba(${accentRgb}, 0.3)`,
          border: `1px solid rgba(${accentRgb}, 0.3)`,
          color: accentColor,
        }}
      >
        Ask JARVIS
      </button>
    </div>
  );
}
