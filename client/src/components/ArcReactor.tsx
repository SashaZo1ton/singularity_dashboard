import { useMemo } from 'react';

/**
 * Arc Reactor — CSS-only component inspired by Tony Stark's Arc Reactor from Iron Man.
 * Concentric glowing rings with energy segments, rotating at different speeds.
 * Used as the central core visualization behind the countdown timer.
 */
export function ArcReactor() {
  // Generate static segment data once
  const outerSegments = useMemo(() => 
    Array.from({ length: 36 }).map((_, i) => {
      const angle = (i * 10);
      const isActive = i % 3 !== 0;
      return { angle, isActive };
    }), []
  );

  const middleSegments = useMemo(() =>
    Array.from({ length: 24 }).map((_, i) => {
      const angle = (i * 15);
      return { angle, len: i % 2 === 0 ? 12 : 8 };
    }), []
  );

  const innerSegments = useMemo(() =>
    Array.from({ length: 12 }).map((_, i) => {
      const angle = (i * 30);
      return { angle };
    }), []
  );

  const energyNodes = useMemo(() =>
    Array.from({ length: 8 }).map((_, i) => {
      const angle = (i * 45 * Math.PI) / 180;
      const r = 42;
      return {
        cx: 50 + r * Math.cos(angle),
        cy: 50 + r * Math.sin(angle),
        delay: i * 0.25,
      };
    }), []
  );

  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
      {/* Deep radial glow — reactor ambient light */}
      <div className="absolute inset-0" style={{
        background: 'radial-gradient(circle at center, rgba(0, 180, 255, 0.12) 0%, rgba(0, 120, 200, 0.06) 25%, rgba(0, 60, 120, 0.03) 45%, transparent 65%)',
      }} />

      {/* Outer ambient pulse */}
      <div className="absolute w-[85%] h-[85%] rounded-full animate-pulse-ring" style={{
        background: 'radial-gradient(circle, transparent 60%, rgba(0, 200, 255, 0.04) 75%, transparent 90%)',
      }} />

      {/* === SVG ARC REACTOR === */}
      <svg className="absolute w-[90%] h-[90%] max-w-[450px] max-h-[450px]" viewBox="0 0 100 100">
        <defs>
          {/* Core glow filter */}
          <filter id="arcGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="1.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="arcGlowStrong" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="coreGlow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="blur" />
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Radial gradient for core */}
          <radialGradient id="coreGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="20%" stopColor="#80e0ff" stopOpacity="0.8" />
            <stop offset="50%" stopColor="#00c8ff" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#0066aa" stopOpacity="0" />
          </radialGradient>

          {/* Ring gradient */}
          <linearGradient id="ringGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00f0ff" stopOpacity="0.8" />
            <stop offset="50%" stopColor="#0088cc" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#00f0ff" stopOpacity="0.8" />
          </linearGradient>
        </defs>

        {/* === RING 1: Outermost — dashed rotation === */}
        <g className="animate-[spin_90s_linear_infinite]" style={{ transformOrigin: '50px 50px' }}>
          <circle cx="50" cy="50" r="48" fill="none" stroke="rgba(0,200,255,0.08)" strokeWidth="0.3" strokeDasharray="2 4" />
        </g>

        {/* === RING 2: Outer segments ring === */}
        <g className="animate-[spin_45s_linear_infinite]" style={{ transformOrigin: '50px 50px' }}>
          {outerSegments.map((seg, i) => {
            const rad = (seg.angle * Math.PI) / 180;
            const r1 = 44;
            const r2 = 46.5;
            return (
              <line
                key={`outer-${i}`}
                x1={50 + r1 * Math.cos(rad)}
                y1={50 + r1 * Math.sin(rad)}
                x2={50 + r2 * Math.cos(rad)}
                y2={50 + r2 * Math.sin(rad)}
                stroke={seg.isActive ? "rgba(0,220,255,0.6)" : "rgba(0,220,255,0.15)"}
                strokeWidth={seg.isActive ? "0.6" : "0.3"}
                filter={seg.isActive ? "url(#arcGlow)" : undefined}
              />
            );
          })}
          <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(0,200,255,0.25)" strokeWidth="0.4" />
        </g>

        {/* === RING 3: Main structural ring — thick, bright === */}
        <g className="animate-[spin_30s_linear_infinite_reverse]" style={{ transformOrigin: '50px 50px' }}>
          <circle cx="50" cy="50" r="40" fill="none" stroke="url(#ringGrad1)" strokeWidth="1.2" filter="url(#arcGlow)" />
          {/* Energy arcs on main ring */}
          <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(0,240,255,0.5)" strokeWidth="0.8" strokeDasharray="15 10 5 10" strokeLinecap="round" />
        </g>

        {/* === RING 4: Middle tick marks === */}
        <g className="animate-[spin_25s_linear_infinite]" style={{ transformOrigin: '50px 50px' }}>
          {middleSegments.map((seg, i) => {
            const rad = (seg.angle * Math.PI) / 180;
            const r1 = 35;
            const r2 = 35 + seg.len * 0.3;
            return (
              <line
                key={`mid-${i}`}
                x1={50 + r1 * Math.cos(rad)}
                y1={50 + r1 * Math.sin(rad)}
                x2={50 + r2 * Math.cos(rad)}
                y2={50 + r2 * Math.sin(rad)}
                stroke="rgba(0,200,255,0.4)"
                strokeWidth="0.5"
              />
            );
          })}
          <circle cx="50" cy="50" r="36" fill="none" stroke="rgba(0,180,255,0.2)" strokeWidth="0.3" />
        </g>

        {/* === RING 5: Inner energy ring === */}
        <g className="animate-[spin_18s_linear_infinite_reverse]" style={{ transformOrigin: '50px 50px' }}>
          <circle cx="50" cy="50" r="30" fill="none" stroke="rgba(0,220,255,0.35)" strokeWidth="0.8" filter="url(#arcGlow)" />
          <circle cx="50" cy="50" r="30" fill="none" stroke="rgba(0,240,255,0.6)" strokeWidth="0.5" strokeDasharray="8 5 3 5" />
        </g>

        {/* === RING 6: Inner structural segments === */}
        <g className="animate-[spin_20s_linear_infinite]" style={{ transformOrigin: '50px 50px' }}>
          {innerSegments.map((seg, i) => {
            const rad = (seg.angle * Math.PI) / 180;
            const r1 = 25;
            const r2 = 29;
            return (
              <g key={`inner-${i}`}>
                <line
                  x1={50 + r1 * Math.cos(rad)}
                  y1={50 + r1 * Math.sin(rad)}
                  x2={50 + r2 * Math.cos(rad)}
                  y2={50 + r2 * Math.sin(rad)}
                  stroke="rgba(0,200,255,0.5)"
                  strokeWidth="0.8"
                  filter="url(#arcGlow)"
                />
                {/* Small connector dots */}
                <circle
                  cx={50 + r2 * Math.cos(rad)}
                  cy={50 + r2 * Math.sin(rad)}
                  r="0.5"
                  fill="rgba(0,240,255,0.8)"
                />
              </g>
            );
          })}
        </g>

        {/* === RING 7: Innermost ring === */}
        <g className="animate-[spin_12s_linear_infinite_reverse]" style={{ transformOrigin: '50px 50px' }}>
          <circle cx="50" cy="50" r="22" fill="none" stroke="rgba(0,200,255,0.3)" strokeWidth="0.6" />
          <circle cx="50" cy="50" r="22" fill="none" stroke="rgba(0,240,255,0.5)" strokeWidth="0.4" strokeDasharray="4 8" />
        </g>

        {/* === ENERGY NODES — pulsing dots on mid ring === */}
        {energyNodes.map((node, i) => (
          <circle
            key={`node-${i}`}
            cx={node.cx}
            cy={node.cy}
            r="1"
            fill="rgba(0,240,255,0.9)"
            filter="url(#arcGlowStrong)"
            className="animate-pulse"
            style={{ animationDelay: `${node.delay}s`, animationDuration: '2s' }}
          />
        ))}

        {/* === TRIANGULAR CORE ELEMENT (like the original Arc Reactor) === */}
        <g className="animate-[spin_8s_linear_infinite]" style={{ transformOrigin: '50px 50px' }}>
          <polygon
            points="50,35 62,56 38,56"
            fill="none"
            stroke="rgba(0,220,255,0.3)"
            strokeWidth="0.5"
            filter="url(#arcGlow)"
          />
        </g>
        <g className="animate-[spin_8s_linear_infinite_reverse]" style={{ transformOrigin: '50px 50px' }}>
          <polygon
            points="50,65 62,44 38,44"
            fill="none"
            stroke="rgba(0,200,255,0.2)"
            strokeWidth="0.4"
          />
        </g>

        {/* === CORE — the bright center === */}
        <circle cx="50" cy="50" r="15" fill="url(#coreGrad)" filter="url(#coreGlow)" className="animate-pulse" style={{ animationDuration: '3s' }} />
        <circle cx="50" cy="50" r="10" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="0.3" />
        <circle cx="50" cy="50" r="6" fill="none" stroke="rgba(200,240,255,0.4)" strokeWidth="0.4" filter="url(#arcGlow)" />
        <circle cx="50" cy="50" r="3" fill="rgba(200,240,255,0.9)" filter="url(#coreGlow)" />
      </svg>

      {/* CSS overlay rings for extra depth */}
      <div className="absolute w-[75%] h-[75%] rounded-full border border-cyan-400/10 animate-[spin_35s_linear_infinite]"
        style={{ filter: 'drop-shadow(0 0 8px rgba(0, 200, 255, 0.15))' }}
      />
      <div className="absolute w-[60%] h-[60%] rounded-full border-2 border-cyan-500/8 animate-[spin_22s_linear_infinite_reverse]" />
      <div className="absolute w-[45%] h-[45%] rounded-full border border-cyan-400/5 animate-pulse" style={{ animationDuration: '4s' }} />
    </div>
  );
}
