import { useEffect, useState, useRef } from "react";
import { SINGULARITY_DATA } from "@/lib/data";
import { useAudioEngine } from "@/hooks/useAudioEngine";

// ─────────────────────────────────────────────────────────────
//  CountdownTimer — single square SVG, perfect circles
//
//  Layout (all y relative to CY = 200):
//
//  Block height calculation:
//    label     "TIME TO SINGULARITY"  h≈11px  top = CY - 82
//    gap                                       8px
//    big nums  "0 : 321"              h≈46px  top = CY - 63  baseline = CY - 17
//    sub-label "YRS / DAYS"           h≈8px   top = CY - 10  baseline = CY - 2
//    divider                                   CY + 10
//    small row "11 04 20 95"          h≈15px  baseline = CY + 30
//    sub-label "HRS MIN SEC MS"       h≈7px   baseline = CY + 43
//    gap                                       10px
//    JARVIS button                             CY + 58 → CY + 80
//
//  Total span: CY-82 to CY+80 = 162px, midpoint = CY-1 ≈ CY ✓
// ─────────────────────────────────────────────────────────────

const CX = 200;
const CY = 200;
const R1 = 185;
const R2 = 158;
const R3 = 131;

function pad2(n: number) { return String(n).padStart(2, "0"); }
function pad3(n: number) { return String(n).padStart(3, "0"); }

export function CountdownTimer() {
  const { playTickSound, speakTime } = useAudioEngine();
  const lastMinuteRef = useRef<number>(-1);
  const [hovered, setHovered] = useState(false);

  const [timeLeft, setTimeLeft] = useState({
    years: 0, days: 0, hours: 0,
    minutes: 0, seconds: 0, milliseconds: 0,
  });

  useEffect(() => {
    const target = new Date(SINGULARITY_DATA.countdown.targetDate).getTime();
    const interval = setInterval(() => {
      const diff = target - Date.now();
      if (diff > 0) {
        const years   = Math.floor(diff / (1000 * 60 * 60 * 24 * 365));
        const days    = Math.floor((diff % (1000 * 60 * 60 * 24 * 365)) / (1000 * 60 * 60 * 24));
        const hours   = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        const milliseconds = Math.floor((diff % 1000) / 10);
        setTimeLeft({ years, days, hours, minutes, seconds, milliseconds });
        if (lastMinuteRef.current !== -1 && lastMinuteRef.current !== minutes) {
          playTickSound();
        }
        lastMinuteRef.current = minutes;
      }
    }, 10);
    return () => clearInterval(interval);
  }, []);

  const d1 = hovered ? "4s"  : "20s";
  const d2 = hovered ? "3s"  : "14s";
  const d3 = hovered ? "2s"  : "9s";

  return (
    <div
      className="relative mx-auto cursor-pointer"
      style={{ width: "min(340px, 90vw)", aspectRatio: "1 / 1" }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <svg
        viewBox="0 0 400 400"
        width="100%"
        height="100%"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <filter id="ct-glow" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="2" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="ct-core-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="6" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id="ct-disc" cx="50%" cy="50%" r="50%">
            <stop offset="0%"   stopColor="rgba(0,200,255,0.06)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
          <style>{`
            @keyframes ct-cw  { from { transform: rotate(0deg); }   to { transform: rotate(360deg);  } }
            @keyframes ct-ccw { from { transform: rotate(0deg); }   to { transform: rotate(-360deg); } }
            .ct-r1 { transform-origin: ${CX}px ${CY}px; animation: ct-cw  ${d1} linear infinite; }
            .ct-r2 { transform-origin: ${CX}px ${CY}px; animation: ct-ccw ${d2} linear infinite; }
            .ct-r3 { transform-origin: ${CX}px ${CY}px; animation: ct-cw  ${d3} linear infinite; }
          `}</style>
        </defs>

        {/* Background disc */}
        <circle cx={CX} cy={CY} r={R1 - 2} fill="url(#ct-disc)" />

        {/* RING 1 — outer, clockwise */}
        <g className="ct-r1">
          <circle cx={CX} cy={CY} r={R1}
            fill="none" stroke="rgba(0,220,255,0.50)" strokeWidth="1.5"
            filter="url(#ct-glow)" />
          {[0, 90, 180, 270].map(deg => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line key={deg}
                x1={CX + (R1 - 8) * Math.sin(rad)} y1={CY - (R1 - 8) * Math.cos(rad)}
                x2={CX + (R1 + 4) * Math.sin(rad)} y2={CY - (R1 + 4) * Math.cos(rad)}
                stroke="rgba(0,240,255,0.7)" strokeWidth="1.5" />
            );
          })}
          {[45, 135, 225, 315].map(deg => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line key={deg}
                x1={CX + (R1 - 4) * Math.sin(rad)} y1={CY - (R1 - 4) * Math.cos(rad)}
                x2={CX + (R1 + 2) * Math.sin(rad)} y2={CY - (R1 + 2) * Math.cos(rad)}
                stroke="rgba(0,240,255,0.35)" strokeWidth="1" />
            );
          })}
        </g>

        {/* RING 2 — middle, counter-clockwise */}
        <g className="ct-r2">
          <circle cx={CX} cy={CY} r={R2}
            fill="none" stroke="rgba(0,200,255,0.35)" strokeWidth="1.8"
            filter="url(#ct-glow)" />
          {[0, 90, 180, 270].map(deg => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line key={deg}
                x1={CX + (R2 - 6) * Math.sin(rad)} y1={CY - (R2 - 6) * Math.cos(rad)}
                x2={CX + (R2 + 3) * Math.sin(rad)} y2={CY - (R2 + 3) * Math.cos(rad)}
                stroke="rgba(0,220,255,0.5)" strokeWidth="1.2" />
            );
          })}
        </g>

        {/* RING 3 — inner, clockwise */}
        <g className="ct-r3">
          <circle cx={CX} cy={CY} r={R3}
            fill="none" stroke="rgba(0,240,255,0.22)" strokeWidth="1"
            filter="url(#ct-glow)" />
        </g>

        {/* Pulsing core */}
        <circle cx={CX} cy={CY} r={108}
          fill="rgba(0,160,255,0.03)" stroke="rgba(0,200,255,0.10)" strokeWidth="0.5"
          filter="url(#ct-core-glow)">
          <animate attributeName="opacity" values="0.6;1;0.6" dur="3s" repeatCount="indefinite" />
        </circle>

        {/* ── TEXT BLOCK — centred on CY=200 ──────────────────────────────
            Vertical layout (baseline positions):
              y=152  →  "TIME TO SINGULARITY"  (label, 11px cap-height≈8)
              y=196  →  big digits  (52px, cap-height≈36, so top≈160)
              y=208  →  "YRS / DAYS" sub-labels
              y=216  →  divider line
              y=234  →  HRS/MIN/SEC/MS digits  (15px)
              y=245  →  HRS/MIN/SEC/MS labels  (7px)
            Block top ≈ 144, bottom ≈ 252, height=108, mid=198 ≈ CY ✓
        ──────────────────────────────────────────────────────────────── */}

        {/* Label */}
        <text x={CX} y={162}
          textAnchor="middle"
          fill="rgba(0,240,255,0.70)"
          fontSize="10"
          fontFamily="Orbitron, monospace"
          letterSpacing="3"
          fontWeight="700"
        >
          TIME TO SINGULARITY
        </text>

        {/* Big digits — years */}
        <text
          x={CX - 50} y={196}
          textAnchor="end"
          fill="white"
          fontSize="36"
          fontFamily="Orbitron, monospace"
          fontWeight="700"
          style={{ filter: 'drop-shadow(0 0 10px rgba(0,212,255,0.7))' }}
        >
          {timeLeft.years}
        </text>

        {/* Colon separator */}
        <text
          x={CX - 38} y={194}
          textAnchor="middle"
          fill="rgba(0,200,255,0.40)"
          fontSize="22"
          fontFamily="Orbitron, monospace"
          fontWeight="300"
        >
          :
        </text>

        {/* Big digits — days */}
        <text
          x={CX - 26} y={196}
          textAnchor="start"
          fill="white"
          fontSize="36"
          fontFamily="Orbitron, monospace"
          fontWeight="700"
          style={{ filter: 'drop-shadow(0 0 10px rgba(0,212,255,0.7))' }}
        >
          {pad3(timeLeft.days)}
        </text>

        {/* Sub-labels YRS / DAYS */}
        <text x={CX - 50} y={208} textAnchor="end"
          fill="rgba(0,220,255,0.45)" fontSize="7.5"
          fontFamily="Orbitron, monospace" letterSpacing="2">YRS</text>
        <text x={CX - 26} y={208} textAnchor="start"
          fill="rgba(0,220,255,0.45)" fontSize="7.5"
          fontFamily="Orbitron, monospace" letterSpacing="2">DAYS</text>

        {/* Divider */}
        <line x1={CX - 72} y1={216} x2={CX + 72} y2={216}
          stroke="rgba(0,200,255,0.18)" strokeWidth="0.8" />

        {/* HRS / MIN / SEC / MS */}
        {[
          { label: "HRS", value: pad2(timeLeft.hours),        x: CX - 54 },
          { label: "MIN", value: pad2(timeLeft.minutes),      x: CX - 18 },
          { label: "SEC", value: pad2(timeLeft.seconds),      x: CX + 18 },
          { label: "MS",  value: pad2(timeLeft.milliseconds), x: CX + 54 },
        ].map(({ label, value, x }) => (
          <g key={label}>
            <text x={x} y={232}
              textAnchor="middle" fill="white" fontSize="14"
              fontFamily="'JetBrains Mono', 'Share Tech Mono', monospace"
              fontWeight="600">
              {value}
            </text>
            <text x={x} y={244}
              textAnchor="middle"
              fill="rgba(0,200,255,0.40)" fontSize="6.5"
              fontFamily="Orbitron, monospace" letterSpacing="1.5">
              {label}
            </text>
          </g>
        ))}

        {/* ASK JARVIS — on hover */}
        {hovered && (
          <g
            onClick={(e) => {
              e.stopPropagation();
              speakTime(timeLeft.years, timeLeft.days, timeLeft.hours, timeLeft.minutes);
            }}
            style={{ cursor: "pointer" }}
          >
            <rect x={CX - 44} y={258} width={88} height={20} rx={10}
              fill="rgba(0,20,40,0.85)"
              stroke="rgba(0,200,255,0.30)" strokeWidth="0.8" />
            <text x={CX} y={272}
              textAnchor="middle"
              fill="rgba(0,220,255,0.85)" fontSize="7.5"
              fontFamily="Orbitron, monospace" letterSpacing="2" fontWeight="700">
              ASK JARVIS
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
