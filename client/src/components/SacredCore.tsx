import { useEffect, useRef, useState, useMemo } from 'react';

const TAU = Math.PI * 2;

/** Detect mobile: screen width < 768px or low-end device hint */
function useIsMobile() {
  const [mobile, setMobile] = useState(() => window.innerWidth < 768);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const handler = (e: MediaQueryListEvent) => setMobile(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return mobile;
}

/** Equilateral triangle path centred at cx,cy, circumradius r, rotated by rotDeg */
function trianglePath(cx: number, cy: number, r: number, rotDeg: number) {
  const pts = Array.from({ length: 3 }, (_, i) => {
    const a = ((i / 3) * TAU) + (rotDeg * Math.PI) / 180 - Math.PI / 2;
    return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
  });
  return `M${pts[0]} L${pts[1]} L${pts[2]} Z`;
}

/** Flower of Life: centre + 6 surrounding circle centres */
function flowerCentres(cx: number, cy: number, r: number) {
  return [
    { x: cx, y: cy },
    ...Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * TAU;
      return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
    }),
  ];
}

// ─── Mobile: pure CSS-animated static SVG (no RAF) ───────────────────────────

function SacredCoreMobile() {
  const W = 400, H = 400, cx = 200, cy = 200;
  const R_OUTER = 175, R_MERKABA = 110, R_INNER = 80, R_FLOWER = 56, R_CORE = 22;
  const flowers = flowerCentres(cx, cy, R_FLOWER);

  return (
    <div className="w-full h-full absolute inset-0 flex items-center justify-center overflow-hidden">
      <div className="absolute inset-0 pointer-events-none" style={{
        background: 'radial-gradient(ellipse 55% 55% at 50% 50%, rgba(0,200,255,0.06) 0%, transparent 70%)',
      }} />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" aria-hidden="true"
        style={{ maxWidth: '100%', maxHeight: '100%' }}
      >
        <defs>
          <radialGradient id="coreGradM" cx="50%" cy="50%" r="50%">
            <stop offset="0%"   stopColor="#00F0FF" stopOpacity="1" />
            <stop offset="60%"  stopColor="#00BFFF" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#003060" stopOpacity="0" />
          </radialGradient>
          <filter id="glowM">
            <feGaussianBlur stdDeviation="2.5" result="b" />
            <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
          <style>{`
            @keyframes rotCW  { from { transform: rotate(0deg);    } to { transform: rotate(360deg);  } }
            @keyframes rotCCW { from { transform: rotate(0deg);    } to { transform: rotate(-360deg); } }
            @keyframes pulse  { 0%,100% { opacity:.7; r:${R_CORE}; } 50% { opacity:1; r:${R_CORE*1.12}; } }
            .m-outer  { transform-origin:${cx}px ${cy}px; animation: rotCW  28s linear infinite; }
            .m-flower { transform-origin:${cx}px ${cy}px; animation: rotCW  60s linear infinite; }
            .m-tri1   { transform-origin:${cx}px ${cy}px; animation: rotCW  18s linear infinite; }
            .m-tri2   { transform-origin:${cx}px ${cy}px; animation: rotCCW 24s linear infinite; }
            .m-inner  { transform-origin:${cx}px ${cy}px; animation: rotCCW 12s linear infinite; }
            .m-core   { transform-origin:${cx}px ${cy}px; animation: pulse   3s ease-in-out infinite; }
          `}</style>
        </defs>

        {/* Outer ring */}
        <g className="m-outer">
          <circle cx={cx} cy={cy} r={R_OUTER} fill="none"
            stroke="rgba(0,240,255,0.2)" strokeWidth="1" strokeDasharray="5 9" />
        </g>

        {/* Flower of Life */}
        <g className="m-flower" filter="url(#glowM)">
          {flowers.map((c, i) => (
            <circle key={i} cx={c.x} cy={c.y} r={R_FLOWER} fill="none"
              stroke={i === 0 ? 'rgba(0,240,255,0.2)' : 'rgba(0,200,255,0.1)'}
              strokeWidth="0.7" />
          ))}
        </g>

        {/* Merkaba */}
        <g filter="url(#glowM)">
          <path className="m-tri1" d={trianglePath(cx, cy, R_MERKABA, 0)}
            fill="none" stroke="rgba(0,240,255,0.35)" strokeWidth="1.2" />
          <path className="m-tri2" d={trianglePath(cx, cy, R_MERKABA, 180)}
            fill="none" stroke="rgba(0,180,255,0.22)" strokeWidth="1" />
        </g>

        {/* Inner tick ring */}
        <g className="m-inner">
          <circle cx={cx} cy={cy} r={R_INNER} fill="none"
            stroke="rgba(0,240,255,0.25)" strokeWidth="0.8" />
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * TAU;
            const isMaj = i % 3 === 0;
            const r1 = R_INNER - (isMaj ? 7 : 4);
            const r2 = R_INNER + (isMaj ? 7 : 4);
            return (
              <line key={i}
                x1={cx + r1 * Math.cos(a)} y1={cy + r1 * Math.sin(a)}
                x2={cx + r2 * Math.cos(a)} y2={cy + r2 * Math.sin(a)}
                stroke="rgba(0,240,255,1)" strokeWidth={isMaj ? 0.8 : 0.4}
                opacity={isMaj ? 0.45 : 0.18} />
            );
          })}
        </g>

        {/* Core */}
        <circle className="m-core" cx={cx} cy={cy} r={R_CORE * 2}
          fill="url(#coreGradM)" opacity="0.25" />
        <circle className="m-core" cx={cx} cy={cy} r={R_CORE}
          fill="url(#coreGradM)" filter="url(#glowM)" opacity="0.9" />
        <circle cx={cx} cy={cy} r={R_CORE}
          fill="none" stroke="rgba(0,240,255,0.55)" strokeWidth="0.9" />
      </svg>
    </div>
  );
}

// ─── Desktop: full RAF-animated version ──────────────────────────────────────

function SacredCoreDesktop() {
  const [tick, setTick] = useState(0);
  const rafRef = useRef<number>(0);
  const startRef = useRef<number>(performance.now());
  const lastFrameRef = useRef<number>(0);

  useEffect(() => {
    // Throttle to ~30fps on desktop (sufficient for smooth look, saves CPU)
    const FPS = 30;
    const INTERVAL = 1000 / FPS;
    const loop = (now: number) => {
      if (now - lastFrameRef.current >= INTERVAL) {
        lastFrameRef.current = now;
        setTick(now - startRef.current);
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const t = tick / 1000;

  const outerRingRot  = t * 8;
  const merkaba1Rot   = t * 12;
  const merkaba2Rot   = -(t * 9);
  const flowerRot     = t * 4;
  const innerRingRot  = -(t * 15);
  const particleAngle = (t * 0.4) % 1;
  const pulse         = 0.92 + 0.08 * Math.sin(t * 2.5);
  const corePulse     = 0.88 + 0.12 * Math.sin(t * 3.1);

  const W = 500, H = 500, cx = 250, cy = 250;
  const R_OUTER = 220, R_FLOWER = 72, R_MERKABA = 140;
  const R_INNER = 100, R_CORE = 28, R_VESICA = 160;

  const flowers = useMemo(() => flowerCentres(cx, cy, R_FLOWER), []);

  // 6 orbit particles
  const particles = Array.from({ length: 6 }, (_, i) => {
    const a = ((i / 6) + particleAngle) * TAU - Math.PI / 2;
    return { x: cx + R_OUTER * Math.cos(a), y: cy + R_OUTER * Math.sin(a), i };
  });

  // 24 tick marks
  const ticks = useMemo(() => Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * TAU;
    const isMaj = i % 6 === 0;
    const r1 = R_INNER - (isMaj ? 10 : 5);
    const r2 = R_INNER + (isMaj ? 10 : 5);
    return { x1: cx + r1 * Math.cos(a), y1: cy + r1 * Math.sin(a),
             x2: cx + r2 * Math.cos(a), y2: cy + r2 * Math.sin(a), isMaj };
  }), []);

  // Hex lines (Metatron)
  const hexPts = useMemo(() => Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * TAU;
    return { x: cx + R_MERKABA * Math.cos(a), y: cy + R_MERKABA * Math.sin(a) };
  }), []);

  return (
    <div className="w-full h-full absolute inset-0 flex items-center justify-center overflow-hidden">
      <div className="absolute inset-0 pointer-events-none" style={{
        background: 'radial-gradient(ellipse 60% 60% at 50% 50%, rgba(0,220,255,0.07) 0%, rgba(0,80,160,0.04) 50%, transparent 75%)',
      }} />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%"
        style={{ maxWidth: '100%', maxHeight: '100%', overflow: 'visible' }}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="coreGradD" cx="50%" cy="50%" r="50%">
            <stop offset="0%"   stopColor="#00F0FF" stopOpacity="1" />
            <stop offset="40%"  stopColor="#00BFFF" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#003060" stopOpacity="0" />
          </radialGradient>
          <filter id="glowD" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
          <filter id="glowStrongD" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="6" result="b" />
            <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
          <clipPath id="clipD">
            <circle cx={cx} cy={cy} r={R_OUTER + 10} />
          </clipPath>
        </defs>

        <g clipPath="url(#clipD)">
          {/* Star field — static, 40 dots (reduced from 60) */}
          {Array.from({ length: 40 }, (_, i) => {
            const a = (i / 40) * TAU;
            const r = 80 + ((i * 137.508) % 150);
            return <circle key={i} cx={cx + r * Math.cos(a)} cy={cy + r * Math.sin(a)}
              r={0.6 + (i % 3) * 0.3} fill="white" opacity={0.07 + (i % 5) * 0.03} />;
          })}

          {/* Outer orbit ring */}
          <g transform={`rotate(${outerRingRot.toFixed(1)}, ${cx}, ${cy})`}>
            <circle cx={cx} cy={cy} r={R_OUTER} fill="none"
              stroke="rgba(0,240,255,0.18)" strokeWidth="1" strokeDasharray="4 8" />
          </g>

          {/* Vesica ring */}
          <circle cx={cx} cy={cy} r={R_VESICA} fill="none"
            stroke="rgba(0,180,255,0.1)" strokeWidth="0.7" />

          {/* Flower of Life */}
          <g transform={`rotate(${flowerRot.toFixed(1)}, ${cx}, ${cy})`} filter="url(#glowD)">
            {flowers.map((c, i) => (
              <circle key={i} cx={c.x} cy={c.y} r={R_FLOWER} fill="none"
                stroke={i === 0 ? 'rgba(0,240,255,0.22)' : 'rgba(0,200,255,0.11)'}
                strokeWidth={i === 0 ? 0.8 : 0.5} />
            ))}
          </g>

          {/* Metatron hex lines */}
          <g transform={`rotate(${merkaba1Rot.toFixed(1)}, ${cx}, ${cy})`} opacity="0.13">
            {hexPts.map((p, i) => (
              <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y}
                stroke="rgba(0,240,255,1)" strokeWidth="0.5" />
            ))}
          </g>

          {/* Merkaba */}
          <g filter="url(#glowD)">
            <path d={trianglePath(cx, cy, R_MERKABA, merkaba1Rot)}
              fill="none" stroke="rgba(0,240,255,0.35)" strokeWidth="1.2" />
            <path d={trianglePath(cx, cy, R_MERKABA, merkaba2Rot + 180)}
              fill="none" stroke="rgba(0,180,255,0.22)" strokeWidth="1" />
          </g>

          {/* Inner tick ring */}
          <g transform={`rotate(${innerRingRot.toFixed(1)}, ${cx}, ${cy})`}>
            <circle cx={cx} cy={cy} r={R_INNER} fill="none"
              stroke="rgba(0,240,255,0.28)" strokeWidth="0.8" />
            {ticks.map((tk, i) => (
              <line key={i} x1={tk.x1} y1={tk.y1} x2={tk.x2} y2={tk.y2}
                stroke="rgba(0,240,255,1)" strokeWidth={tk.isMaj ? 0.9 : 0.4}
                opacity={tk.isMaj ? 0.5 : 0.2} />
            ))}
          </g>

          {/* Orbit particles */}
          {particles.map(p => (
            <circle key={p.i} cx={p.x} cy={p.y} r={2.5}
              fill="rgba(0,240,255,0.7)" filter="url(#glowD)" />
          ))}

          {/* Core */}
          <circle cx={cx} cy={cy} r={R_CORE * 2.5 * pulse}
            fill="url(#coreGradD)" opacity="0.18" />
          <circle cx={cx} cy={cy} r={R_CORE * 1.6 * pulse}
            fill="url(#coreGradD)" opacity="0.3" />
          <circle cx={cx} cy={cy} r={R_CORE * corePulse}
            fill="url(#coreGradD)" filter="url(#glowStrongD)" opacity="0.95" />
          <circle cx={cx} cy={cy} r={R_CORE * corePulse}
            fill="none" stroke="rgba(0,240,255,0.6)" strokeWidth="1" />
        </g>
      </svg>
    </div>
  );
}

// ─── Exported component: auto-selects mobile vs desktop ──────────────────────

export function SacredCore() {
  const isMobile = useIsMobile();
  return isMobile ? <SacredCoreMobile /> : <SacredCoreDesktop />;
}
