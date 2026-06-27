import { useEffect, useRef, useState } from 'react';

/**
 * SacredCore — pure SVG sacred geometry visualization.
 *
 * Layers (back → front):
 *  1. Star field (static dots)
 *  2. Radial glow gradient
 *  3. Outer orbit ring (slow CW)
 *  4. Metatron's Cube / Flower of Life petals (13 circles)
 *  5. Merkaba (two overlapping equilateral triangles, counter-rotating)
 *  6. Vesica Piscis inner ring (medium CCW)
 *  7. Fibonacci spiral arcs (golden ratio)
 *  8. Inner precision ring with tick marks
 *  9. Pulsing core orb
 * 10. Particle dots on outer orbit
 */

const TAU = Math.PI * 2;
const PHI = 1.6180339887; // golden ratio

/** Generate evenly-spaced points on a circle */
function circlePoints(cx: number, cy: number, r: number, n: number) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU - Math.PI / 2;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  });
}

/** Build an SVG polygon path from points */
function polygonPath(pts: { x: number; y: number }[]) {
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ') + ' Z';
}

/** Equilateral triangle centred at cx,cy with circumradius r, rotated by angle */
function trianglePath(cx: number, cy: number, r: number, rotDeg: number) {
  const pts = Array.from({ length: 3 }, (_, i) => {
    const a = ((i / 3) * TAU) + (rotDeg * Math.PI) / 180 - Math.PI / 2;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  });
  return polygonPath(pts);
}

/** Flower of Life: 1 centre + 6 surrounding circles at radius r */
function flowerCircles(cx: number, cy: number, r: number) {
  const centres = [{ x: cx, y: cy }];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    centres.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
  }
  return centres;
}

/** Fibonacci arcs (quarter-circle approximation) */
function fibArc(cx: number, cy: number, r: number, startAngle: number) {
  const x1 = cx + r * Math.cos(startAngle);
  const y1 = cy + r * Math.sin(startAngle);
  const x2 = cx + r * Math.cos(startAngle + Math.PI / 2);
  const y2 = cy + r * Math.sin(startAngle + Math.PI / 2);
  return `M${x1.toFixed(2)},${y1.toFixed(2)} A${r},${r} 0 0,1 ${x2.toFixed(2)},${y2.toFixed(2)}`;
}

export function SacredCore() {
  const [tick, setTick] = useState(0);
  const rafRef = useRef<number>(0);
  const startRef = useRef<number>(performance.now());

  useEffect(() => {
    const loop = (now: number) => {
      setTick(now - startRef.current);
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const t = tick / 1000; // seconds elapsed

  // ── Rotation angles ──────────────────────────────────────────────────────
  const outerRingRot   = t * 8;          // deg, slow CW
  const merkaba1Rot    = t * 12;         // deg, CW
  const merkaba2Rot    = -(t * 9);       // deg, CCW
  const flowerRot      = t * 4;          // deg, very slow CW
  const innerRingRot   = -(t * 15);      // deg, CCW
  const particleAngle  = (t * 0.4) % 1; // 0-1 normalised

  // ── Pulse ────────────────────────────────────────────────────────────────
  const pulse = 0.92 + 0.08 * Math.sin(t * 2.5);
  const corePulse = 0.88 + 0.12 * Math.sin(t * 3.1);

  // ── SVG viewport ─────────────────────────────────────────────────────────
  const W = 500;
  const H = 500;
  const cx = W / 2;
  const cy = H / 2;

  // Radii
  const R_OUTER    = 220;   // outermost orbit
  const R_FLOWER   = 72;    // Flower of Life petal radius
  const R_MERKABA  = 140;   // Merkaba circumradius
  const R_INNER    = 100;   // inner precision ring
  const R_CORE     = 28;    // core orb
  const R_VESICA   = 160;   // vesica ring

  // Flower of Life circles
  const flowerCentres = flowerCircles(cx, cy, R_FLOWER);

  // Orbit particles (6 dots on outer ring)
  const orbitParticles = Array.from({ length: 6 }, (_, i) => {
    const a = ((i / 6) + particleAngle) * TAU - Math.PI / 2;
    return { x: cx + R_OUTER * Math.cos(a), y: cy + R_OUTER * Math.sin(a), i };
  });

  // Tick marks on inner ring (24 ticks)
  const ticks = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * TAU;
    const isMajor = i % 6 === 0;
    const r1 = R_INNER - (isMajor ? 10 : 5);
    const r2 = R_INNER + (isMajor ? 10 : 5);
    return {
      x1: cx + r1 * Math.cos(a), y1: cy + r1 * Math.sin(a),
      x2: cx + r2 * Math.cos(a), y2: cy + r2 * Math.sin(a),
      isMajor,
    };
  });

  // Fibonacci arcs (4 arcs, golden ratio scaling)
  const fibRadii = [R_CORE * PHI, R_CORE * PHI * PHI, R_CORE * PHI ** 3, R_CORE * PHI ** 4];
  const fibArcs = fibRadii.map((r, i) => fibArc(cx, cy, r, (i * Math.PI) / 2));

  // Metatron outer hexagon lines (6 lines from centre to outer ring)
  const hexPts = circlePoints(cx, cy, R_MERKABA, 6);
  const hexLines = hexPts.map(p => ({ x1: cx, y1: cy, x2: p.x, y2: p.y }));

  // Star of David inner lines (connect every other hex point)
  const starLines: { x1: number; y1: number; x2: number; y2: number }[] = [];
  for (let i = 0; i < 6; i++) {
    for (let j = i + 2; j < 6; j++) {
      starLines.push({ x1: hexPts[i].x, y1: hexPts[i].y, x2: hexPts[j].x, y2: hexPts[j].y });
    }
  }

  return (
    <div className="w-full h-full absolute inset-0 flex items-center justify-center overflow-hidden"
      style={{ background: 'transparent' }}
    >
      {/* Radial ambient glow */}
      <div className="absolute inset-0 pointer-events-none" style={{
        background: 'radial-gradient(ellipse 60% 60% at 50% 50%, rgba(0,220,255,0.07) 0%, rgba(0,80,160,0.04) 50%, transparent 75%)',
      }} />

      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        height="100%"
        style={{ maxWidth: '100%', maxHeight: '100%', overflow: 'visible' }}
        aria-hidden="true"
      >
        <defs>
          {/* Core radial gradient */}
          <radialGradient id="coreGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%"   stopColor="#00F0FF" stopOpacity="1" />
            <stop offset="40%"  stopColor="#00BFFF" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#003060" stopOpacity="0" />
          </radialGradient>
          {/* Glow filter */}
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id="glowStrong" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          {/* Clip to circle */}
          <clipPath id="circleClip">
            <circle cx={cx} cy={cy} r={R_OUTER + 10} />
          </clipPath>
        </defs>

        <g clipPath="url(#circleClip)">

          {/* ── Layer 1: Static star field ─────────────────────────────────── */}
          {Array.from({ length: 60 }, (_, i) => {
            const angle = (i / 60) * TAU;
            const r = 80 + ((i * 137.508) % 150); // golden angle distribution
            return (
              <circle
                key={`star-${i}`}
                cx={cx + r * Math.cos(angle)}
                cy={cy + r * Math.sin(angle)}
                r={0.6 + (i % 3) * 0.3}
                fill="white"
                opacity={0.08 + (i % 5) * 0.04}
              />
            );
          })}

          {/* ── Layer 2: Outer orbit ring ──────────────────────────────────── */}
          <g transform={`rotate(${outerRingRot.toFixed(2)}, ${cx}, ${cy})`}>
            <circle cx={cx} cy={cy} r={R_OUTER} fill="none"
              stroke="rgba(0,240,255,0.18)" strokeWidth="1"
              strokeDasharray="4 8"
            />
            {/* Outer ring accent arcs */}
            <circle cx={cx} cy={cy} r={R_OUTER + 6} fill="none"
              stroke="rgba(0,200,255,0.08)" strokeWidth="0.5"
            />
            <circle cx={cx} cy={cy} r={R_OUTER - 6} fill="none"
              stroke="rgba(0,200,255,0.06)" strokeWidth="0.5"
            />
          </g>

          {/* ── Layer 3: Vesica Piscis ring ────────────────────────────────── */}
          <circle cx={cx} cy={cy} r={R_VESICA} fill="none"
            stroke="rgba(0,180,255,0.12)" strokeWidth="0.8"
          />

          {/* ── Layer 4: Flower of Life ────────────────────────────────────── */}
          <g transform={`rotate(${flowerRot.toFixed(2)}, ${cx}, ${cy})`} filter="url(#glow)">
            {flowerCentres.map((c, i) => (
              <circle key={`fl-${i}`}
                cx={c.x} cy={c.y} r={R_FLOWER}
                fill="none"
                stroke={i === 0 ? 'rgba(0,240,255,0.22)' : 'rgba(0,200,255,0.12)'}
                strokeWidth={i === 0 ? 0.8 : 0.5}
              />
            ))}
          </g>

          {/* ── Layer 5: Metatron hex lines ────────────────────────────────── */}
          <g transform={`rotate(${merkaba1Rot.toFixed(2)}, ${cx}, ${cy})`} opacity="0.15">
            {hexLines.map((l, i) => (
              <line key={`hl-${i}`} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2}
                stroke="rgba(0,240,255,1)" strokeWidth="0.5"
              />
            ))}
            {starLines.map((l, i) => (
              <line key={`sl-${i}`} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2}
                stroke="rgba(0,200,255,1)" strokeWidth="0.4"
              />
            ))}
          </g>

          {/* ── Layer 6: Merkaba — two counter-rotating triangles ─────────── */}
          <g filter="url(#glow)">
            {/* Upward triangle (CW) */}
            <path
              d={trianglePath(cx, cy, R_MERKABA, merkaba1Rot)}
              fill="none"
              stroke="rgba(0,240,255,0.35)"
              strokeWidth="1.2"
            />
            {/* Downward triangle (CCW) */}
            <path
              d={trianglePath(cx, cy, R_MERKABA, merkaba2Rot + 180)}
              fill="none"
              stroke="rgba(0,180,255,0.25)"
              strokeWidth="1"
            />
          </g>

          {/* ── Layer 7: Fibonacci / golden spiral arcs ────────────────────── */}
          <g opacity="0.18" stroke="rgba(0,240,255,1)" fill="none" strokeWidth="0.7">
            {fibArcs.map((d, i) => (
              <path key={`fib-${i}`} d={d} />
            ))}
          </g>

          {/* ── Layer 8: Inner precision ring with tick marks ─────────────── */}
          <g transform={`rotate(${innerRingRot.toFixed(2)}, ${cx}, ${cy})`}>
            <circle cx={cx} cy={cy} r={R_INNER} fill="none"
              stroke="rgba(0,240,255,0.28)" strokeWidth="0.8"
            />
            {ticks.map((tk, i) => (
              <line key={`tk-${i}`}
                x1={tk.x1} y1={tk.y1} x2={tk.x2} y2={tk.y2}
                stroke="rgba(0,240,255,1)"
                strokeWidth={tk.isMajor ? 0.9 : 0.4}
                opacity={tk.isMajor ? 0.5 : 0.2}
              />
            ))}
          </g>

          {/* ── Layer 9: Orbit particles ───────────────────────────────────── */}
          {orbitParticles.map(p => (
            <circle key={`op-${p.i}`}
              cx={p.x} cy={p.y} r={2.5}
              fill="rgba(0,240,255,0.7)"
              filter="url(#glow)"
            />
          ))}

          {/* ── Layer 10: Core orb ────────────────────────────────────────── */}
          {/* Outer glow halo */}
          <circle cx={cx} cy={cy} r={R_CORE * 2.5 * pulse}
            fill="url(#coreGrad)" opacity="0.18"
          />
          <circle cx={cx} cy={cy} r={R_CORE * 1.6 * pulse}
            fill="url(#coreGrad)" opacity="0.3"
          />
          {/* Core sphere */}
          <circle cx={cx} cy={cy} r={R_CORE * corePulse}
            fill="url(#coreGrad)"
            filter="url(#glowStrong)"
            opacity="0.95"
          />
          {/* Core ring */}
          <circle cx={cx} cy={cy} r={R_CORE * corePulse}
            fill="none"
            stroke="rgba(0,240,255,0.6)"
            strokeWidth="1"
          />

          {/* ── Decorative: 12-point star (dodecagram) around core ─────────── */}
          <g transform={`rotate(${(t * 6).toFixed(2)}, ${cx}, ${cy})`} opacity="0.2">
            {Array.from({ length: 12 }, (_, i) => {
              const a1 = (i / 12) * TAU;
              const a2 = ((i + 5) / 12) * TAU;
              return (
                <line key={`ds-${i}`}
                  x1={cx + 50 * Math.cos(a1)} y1={cy + 50 * Math.sin(a1)}
                  x2={cx + 50 * Math.cos(a2)} y2={cy + 50 * Math.sin(a2)}
                  stroke="rgba(0,240,255,1)" strokeWidth="0.5"
                />
              );
            })}
          </g>

        </g>
      </svg>
    </div>
  );
}
