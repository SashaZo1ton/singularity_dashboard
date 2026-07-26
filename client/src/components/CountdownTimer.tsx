import { useEffect, useState, useRef } from "react";
import { SINGULARITY_DATA } from "@/lib/data";
import { useAudioEngine } from "@/hooks/useAudioEngine";

// ─────────────────────────────────────────────────────────────
//  CountdownTimer
//  All rendering lives inside a single square SVG (400×400).
//  SVG circles are mathematically perfect — no CSS box model
//  can distort them. Text is also SVG so it stays centred.
// ─────────────────────────────────────────────────────────────

const CX = 200;   // centre x
const CY = 200;   // centre y
const R1 = 185;   // outer ring radius
const R2 = 158;   // middle ring radius
const R3 = 131;   // inner ring radius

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

  // Ring animation durations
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
      {/* ── Single square SVG — circles cannot be distorted ── */}
      <svg
        viewBox="0 0 400 400"
        width="100%"
        height="100%"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Soft glow on rings */}
          <filter id="ct-glow" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="2" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          {/* Strong glow for core */}
          <filter id="ct-core-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="6" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          {/* Radial gradient for inner disc */}
          <radialGradient id="ct-disc" cx="50%" cy="50%" r="50%">
            <stop offset="0%"   stopColor="rgba(0,200,255,0.08)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </radialGradient>

          {/* Ring spin animations */}
          <style>{`
            @keyframes ct-cw  { from { transform: rotate(0deg);    } to { transform: rotate(360deg);  } }
            @keyframes ct-ccw { from { transform: rotate(0deg);    } to { transform: rotate(-360deg); } }
            .ct-r1 { transform-origin: ${CX}px ${CY}px; animation: ct-cw  ${d1} linear infinite; }
            .ct-r2 { transform-origin: ${CX}px ${CY}px; animation: ct-ccw ${d2} linear infinite; }
            .ct-r3 { transform-origin: ${CX}px ${CY}px; animation: ct-cw  ${d3} linear infinite; }
          `}</style>
        </defs>

        {/* ── Background disc ── */}
        <circle cx={CX} cy={CY} r={R1 - 2} fill="url(#ct-disc)" />

        {/* ── RING 1 — outer, clockwise ── */}
        <g className="ct-r1">
          <circle
            cx={CX} cy={CY} r={R1}
            fill="none"
            stroke="rgba(0,220,255,0.50)"
            strokeWidth="1.5"
            filter="url(#ct-glow)"
          />
          {/* 4 cardinal tick marks on outer ring */}
          {[0, 90, 180, 270].map(deg => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={CX + (R1 - 8) * Math.sin(rad)}
                y1={CY - (R1 - 8) * Math.cos(rad)}
                x2={CX + (R1 + 4) * Math.sin(rad)}
                y2={CY - (R1 + 4) * Math.cos(rad)}
                stroke="rgba(0,240,255,0.7)"
                strokeWidth="1.5"
              />
            );
          })}
          {/* 8 minor ticks */}
          {[45, 135, 225, 315].map(deg => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={CX + (R1 - 4) * Math.sin(rad)}
                y1={CY - (R1 - 4) * Math.cos(rad)}
                x2={CX + (R1 + 2) * Math.sin(rad)}
                y2={CY - (R1 + 2) * Math.cos(rad)}
                stroke="rgba(0,240,255,0.35)"
                strokeWidth="1"
              />
            );
          })}
        </g>

        {/* ── RING 2 — middle, counter-clockwise ── */}
        <g className="ct-r2">
          <circle
            cx={CX} cy={CY} r={R2}
            fill="none"
            stroke="rgba(0,200,255,0.35)"
            strokeWidth="1.8"
            filter="url(#ct-glow)"
          />
          {/* 4 cardinal ticks on middle ring */}
          {[0, 90, 180, 270].map(deg => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={CX + (R2 - 6) * Math.sin(rad)}
                y1={CY - (R2 - 6) * Math.cos(rad)}
                x2={CX + (R2 + 3) * Math.sin(rad)}
                y2={CY - (R2 + 3) * Math.cos(rad)}
                stroke="rgba(0,220,255,0.5)"
                strokeWidth="1.2"
              />
            );
          })}
        </g>

        {/* ── RING 3 — inner, clockwise ── */}
        <g className="ct-r3">
          <circle
            cx={CX} cy={CY} r={R3}
            fill="none"
            stroke="rgba(0,240,255,0.22)"
            strokeWidth="1"
            filter="url(#ct-glow)"
          />
        </g>

        {/* ── Pulsing core ── */}
        <circle
          cx={CX} cy={CY} r={108}
          fill="rgba(0,160,255,0.03)"
          stroke="rgba(0,200,255,0.10)"
          strokeWidth="0.5"
          filter="url(#ct-core-glow)"
        >
          <animate attributeName="opacity" values="0.6;1;0.6" dur="3s" repeatCount="indefinite" />
        </circle>

        {/* ── TEXT — all in SVG so it stays centred regardless of container ── */}

        {/* Label */}
        <text
          x={CX} y={CY - 64}
          textAnchor="middle"
          fill="rgba(0,240,255,0.75)"
          fontSize="11"
          fontFamily="Orbitron, monospace"
          letterSpacing="3"
          fontWeight="700"
        >
          TIME TO SINGULARITY
        </text>

        {/* Years : Days — large */}
        <text
          x={CX - 28} y={CY - 14}
          textAnchor="end"
          fill="white"
          fontSize="52"
          fontFamily="Orbitron, monospace"
          fontWeight="700"
          style={{ filter: 'drop-shadow(0 0 12px rgba(0,212,255,0.6))' }}
        >
          {timeLeft.years}
        </text>
        <text
          x={CX} y={CY - 14}
          textAnchor="middle"
          fill="rgba(0,200,255,0.35)"
          fontSize="32"
          fontFamily="Orbitron, monospace"
          fontWeight="300"
        >
          :
        </text>
        <text
          x={CX + 28} y={CY - 14}
          textAnchor="start"
          fill="white"
          fontSize="52"
          fontFamily="Orbitron, monospace"
          fontWeight="700"
          style={{ filter: 'drop-shadow(0 0 12px rgba(0,212,255,0.6))' }}
        >
          {pad3(timeLeft.days)}
        </text>

        {/* Sub-labels: YRS / DAYS */}
        <text x={CX - 28} y={CY + 4} textAnchor="end"
          fill="rgba(0,220,255,0.45)" fontSize="8"
          fontFamily="Orbitron, monospace" letterSpacing="2">YRS</text>
        <text x={CX + 28} y={CY + 4} textAnchor="start"
          fill="rgba(0,220,255,0.45)" fontSize="8"
          fontFamily="Orbitron, monospace" letterSpacing="2">DAYS</text>

        {/* Divider line */}
        <line
          x1={CX - 70} y1={CY + 16} x2={CX + 70} y2={CY + 16}
          stroke="rgba(0,200,255,0.15)" strokeWidth="0.8"
        />

        {/* HRS / MIN / SEC / MS */}
        {[
          { label: "HRS", value: pad2(timeLeft.hours),        x: CX - 54 },
          { label: "MIN", value: pad2(timeLeft.minutes),      x: CX - 18 },
          { label: "SEC", value: pad2(timeLeft.seconds),      x: CX + 18 },
          { label: "MS",  value: pad2(timeLeft.milliseconds), x: CX + 54 },
        ].map(({ label, value, x }) => (
          <g key={label}>
            <text
              x={x} y={CY + 36}
              textAnchor="middle"
              fill="white"
              fontSize="15"
              fontFamily="'JetBrains Mono', 'Share Tech Mono', monospace"
              fontWeight="600"
            >
              {value}
            </text>
            <text
              x={x} y={CY + 48}
              textAnchor="middle"
              fill="rgba(0,200,255,0.40)"
              fontSize="7"
              fontFamily="Orbitron, monospace"
              letterSpacing="1.5"
            >
              {label}
            </text>
          </g>
        ))}

        {/* JARVIS button — visible on hover */}
        {hovered && (
          <g
            onClick={(e) => {
              e.stopPropagation();
              speakTime(timeLeft.years, timeLeft.days, timeLeft.hours, timeLeft.minutes);
            }}
            style={{ cursor: "pointer" }}
          >
            <rect
              x={CX - 44} y={CY + 62}
              width={88} height={20}
              rx={10}
              fill="rgba(0,20,40,0.85)"
              stroke="rgba(0,200,255,0.30)"
              strokeWidth="0.8"
            />
            <text
              x={CX} y={CY + 76}
              textAnchor="middle"
              fill="rgba(0,220,255,0.85)"
              fontSize="8"
              fontFamily="Orbitron, monospace"
              letterSpacing="2"
              fontWeight="700"
            >
              ASK JARVIS
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
