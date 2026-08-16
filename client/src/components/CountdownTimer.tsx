import React, { useEffect, useState, useRef } from "react";
import { useAudioEngine } from "@/hooks/useAudioEngine";
import { type ScenarioEstimate } from "@shared/sri";

// ─────────────────────────────────────────────────────────────
//  CountdownTimer — single square SVG, perfect circles
//  "Eye" pattern between inner (r=131) and outer (r=185) rings
//  Text perfectly centred inside inner circle
//  Uses dynamic scenario-based date extrapolation
// ─────────────────────────────────────────────────────────────

const CX = 200;
const CY = 200;
const R1 = 185; // outer ring
const R2 = 158; // middle ring
const R3 = 131; // inner ring

function pad2(n: number) {
  return String(n).padStart(2, "0");
}
function pad3(n: number) {
  return String(n).padStart(3, "0");
}

// Generate radial segments (iris-like pattern)
function generateIrisSegments() {
  const segments: React.ReactElement[] = [];
  const numSegments = 36;
  const innerR = 136;
  const outerR = 180;

  for (let i = 0; i < numSegments; i++) {
    const angle = (i * 360) / numSegments;
    const gapAngle = 2;
    const segAngle = 360 / numSegments - gapAngle;
    const startAngle = angle + gapAngle / 2;
    const endAngle = startAngle + segAngle;

    const startRad = (startAngle * Math.PI) / 180;
    const endRad = (endAngle * Math.PI) / 180;

    // Alternating segment heights for iris effect
    const segInnerR = i % 2 === 0 ? innerR : innerR + 8;
    const segOuterR = i % 3 === 0 ? outerR : outerR - 6;

    const x1 = CX + segInnerR * Math.cos(startRad);
    const y1 = CY + segInnerR * Math.sin(startRad);
    const x2 = CX + segOuterR * Math.cos(startRad);
    const y2 = CY + segOuterR * Math.sin(startRad);
    const x3 = CX + segOuterR * Math.cos(endRad);
    const y3 = CY + segOuterR * Math.sin(endRad);
    const x4 = CX + segInnerR * Math.cos(endRad);
    const y4 = CY + segInnerR * Math.sin(endRad);

    const largeArc = segAngle > 180 ? 1 : 0;

    const d = [
      `M ${x1} ${y1}`,
      `L ${x2} ${y2}`,
      `A ${segOuterR} ${segOuterR} 0 ${largeArc} 1 ${x3} ${y3}`,
      `L ${x4} ${y4}`,
      `A ${segInnerR} ${segInnerR} 0 ${largeArc} 0 ${x1} ${y1}`,
      "Z",
    ].join(" ");

    const opacity = i % 3 === 0 ? 0.18 : i % 2 === 0 ? 0.12 : 0.08;

    segments.push(
      <path
        key={`iris-${i}`}
        d={d}
        fill={`rgba(0,200,255,${opacity})`}
        stroke="rgba(0,220,255,0.15)"
        strokeWidth="0.3"
      />
    );
  }
  return segments;
}

// Generate tick marks around the eye
function generateTickMarks() {
  const ticks: React.ReactElement[] = [];
  const numTicks = 72;

  for (let i = 0; i < numTicks; i++) {
    const angle = (i * 360) / numTicks;
    const rad = (angle * Math.PI) / 180;
    const isMajor = i % 9 === 0;
    const isMid = i % 3 === 0;

    const innerR = isMajor ? 181 : isMid ? 182 : 183;
    const outerR = 185;
    const opacity = isMajor ? 0.7 : isMid ? 0.4 : 0.2;
    const width = isMajor ? 1.2 : 0.6;

    ticks.push(
      <line
        key={`tick-${i}`}
        x1={CX + innerR * Math.cos(rad)}
        y1={CY + innerR * Math.sin(rad)}
        x2={CX + outerR * Math.cos(rad)}
        y2={CY + outerR * Math.sin(rad)}
        stroke={`rgba(0,240,255,${opacity})`}
        strokeWidth={width}
      />
    );
  }
  return ticks;
}

// Generate radial lines (like iris fibers)
function generateRadialLines() {
  const lines: React.ReactElement[] = [];
  const numLines = 24;

  for (let i = 0; i < numLines; i++) {
    const angle = (i * 360) / numLines;
    const rad = (angle * Math.PI) / 180;
    const innerR = 133;
    const outerR = 178;
    const opacity = i % 4 === 0 ? 0.25 : 0.1;

    lines.push(
      <line
        key={`radial-${i}`}
        x1={CX + innerR * Math.cos(rad)}
        y1={CY + innerR * Math.sin(rad)}
        x2={CX + outerR * Math.cos(rad)}
        y2={CY + outerR * Math.sin(rad)}
        stroke={`rgba(0,200,255,${opacity})`}
        strokeWidth="0.5"
        strokeDasharray={i % 4 === 0 ? "none" : "2 3"}
      />
    );
  }
  return lines;
}

interface CountdownTimerProps {
  /**
   * The active scenario's projection, computed once by the page.
   *
   * This component used to call `calculateSRI()` and re-extrapolate on its own,
   * which meant it ignored ingested values and the recorded history that the
   * headline figure and the trend chart both use — the clock could disagree
   * with the number directly above it. One estimate, passed down.
   */
  estimate: ScenarioEstimate;
}

export function CountdownTimer({ estimate }: CountdownTimerProps) {
  const { playTickSound, speakTime } = useAudioEngine();
  const lastMinuteRef = useRef<number>(-1);
  const [hovered, setHovered] = useState(false);

  const [timeLeft, setTimeLeft] = useState({
    years: 0,
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    milliseconds: 0,
  });

  // Calculate target date dynamically based on scenario
  const targetDateRef = useRef<number>(0);

  useEffect(() => {
    targetDateRef.current = estimate.date.getTime();
  }, [estimate.date]);

  useEffect(() => {
    const interval = setInterval(() => {
      const target = targetDateRef.current;
      if (target === 0) return; // not yet calculated
      const diff = target - Date.now();
      if (diff > 0) {
        const years = Math.floor(diff / (1000 * 60 * 60 * 24 * 365));
        const days = Math.floor(
          (diff % (1000 * 60 * 60 * 24 * 365)) / (1000 * 60 * 60 * 24)
        );
        const hours = Math.floor(
          (diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
        );
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        const milliseconds = Math.floor((diff % 1000) / 10);
        setTimeLeft({ years, days, hours, minutes, seconds, milliseconds });
        if (lastMinuteRef.current !== -1 && lastMinuteRef.current !== minutes) {
          playTickSound();
        }
        lastMinuteRef.current = minutes;
      } else {
        setTimeLeft({
          years: 0,
          days: 0,
          hours: 0,
          minutes: 0,
          seconds: 0,
          milliseconds: 0,
        });
      }
    }, 10);
    return () => clearInterval(interval);
  }, [playTickSound]);

  const d1 = hovered ? "4s" : "20s";
  const d2 = hovered ? "3s" : "14s";
  const d3 = hovered ? "2s" : "9s";

  return (
    <div
      className="relative mx-auto cursor-pointer"
      style={{ width: "min(340px, calc(100vw - 32px))", aspectRatio: "1 / 1" }}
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
          <filter
            id="ct-core-glow"
            x="-40%"
            y="-40%"
            width="180%"
            height="180%"
          >
            <feGaussianBlur stdDeviation="6" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id="ct-disc" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(0,200,255,0.06)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
          <radialGradient id="ct-iris-grad" cx="50%" cy="50%" r="50%">
            <stop offset="40%" stopColor="rgba(0,180,255,0.04)" />
            <stop offset="70%" stopColor="rgba(0,200,255,0.08)" />
            <stop offset="100%" stopColor="rgba(0,220,255,0.02)" />
          </radialGradient>
          <style>{`
            @keyframes ct-cw  { from { transform: rotate(0deg); }   to { transform: rotate(360deg);  } }
            @keyframes ct-ccw { from { transform: rotate(0deg); }   to { transform: rotate(-360deg); } }
            @keyframes ct-iris-rotate { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            .ct-r1 { transform-origin: ${CX}px ${CY}px; animation: ct-cw  ${d1} linear infinite; }
            .ct-r2 { transform-origin: ${CX}px ${CY}px; animation: ct-ccw ${d2} linear infinite; }
            .ct-r3 { transform-origin: ${CX}px ${CY}px; animation: ct-cw  ${d3} linear infinite; }
            .ct-iris { transform-origin: ${CX}px ${CY}px; animation: ct-iris-rotate 60s linear infinite; }
            .ct-iris-rev { transform-origin: ${CX}px ${CY}px; animation: ct-ccw 45s linear infinite; }
          `}</style>
        </defs>

        {/* Background disc */}
        <circle cx={CX} cy={CY} r={R1 - 2} fill="url(#ct-disc)" />

        {/* ═══════ EYE PATTERN — between R3 (131) and R1 (185) ═══════ */}

        {/* Iris gradient background */}
        <circle cx={CX} cy={CY} r={R1 - 4} fill="url(#ct-iris-grad)" />

        {/* Dashed orbit rings */}
        <circle
          cx={CX}
          cy={CY}
          r={148}
          fill="none"
          stroke="rgba(0,200,255,0.12)"
          strokeWidth="0.5"
          strokeDasharray="4 6"
        />
        <circle
          cx={CX}
          cy={CY}
          r={162}
          fill="none"
          stroke="rgba(0,200,255,0.10)"
          strokeWidth="0.5"
          strokeDasharray="2 4"
        />
        <circle
          cx={CX}
          cy={CY}
          r={172}
          fill="none"
          stroke="rgba(0,200,255,0.08)"
          strokeWidth="0.4"
          strokeDasharray="3 5"
        />

        {/* Radial lines (iris fibers) — slowly rotating */}
        <g className="ct-iris">{generateRadialLines()}</g>

        {/* Iris segments — slowly rotating in reverse */}
        <g className="ct-iris-rev">{generateIrisSegments()}</g>

        {/* Tick marks around outer edge */}
        {generateTickMarks()}

        {/* ═══════ THREE MAIN RINGS ═══════ */}

        {/* RING 1 — outer, clockwise */}
        <g className="ct-r1">
          <circle
            cx={CX}
            cy={CY}
            r={R1}
            fill="none"
            stroke="rgba(0,220,255,0.50)"
            strokeWidth="1.5"
            filter="url(#ct-glow)"
          />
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

        {/* RING 2 — middle, counter-clockwise */}
        <g className="ct-r2">
          <circle
            cx={CX}
            cy={CY}
            r={R2}
            fill="none"
            stroke="rgba(0,200,255,0.35)"
            strokeWidth="1.8"
            filter="url(#ct-glow)"
          />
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

        {/* RING 3 — inner, clockwise */}
        <g className="ct-r3">
          <circle
            cx={CX}
            cy={CY}
            r={R3}
            fill="none"
            stroke="rgba(0,240,255,0.22)"
            strokeWidth="1"
            filter="url(#ct-glow)"
          />
        </g>

        {/* Pulsing core (dark pupil background) */}
        <circle
          cx={CX}
          cy={CY}
          r={R3 - 4}
          fill="rgba(5,10,20,0.92)"
          stroke="rgba(0,200,255,0.08)"
          strokeWidth="0.5"
          filter="url(#ct-core-glow)"
        >
          <animate
            attributeName="opacity"
            values="0.85;1;0.85"
            dur="3s"
            repeatCount="indefinite"
          />
        </circle>

        {/* ═══════ TEXT — perfectly centred inside inner circle ═══════ */}

        {/* Label: TIME TO SINGULARITY */}
        <text
          x={CX}
          y={CY - 38}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="rgba(0,240,255,0.70)"
          fontSize="9.5"
          fontFamily="Orbitron, monospace"
          letterSpacing="3"
          fontWeight="700"
        >
          TIME TO SINGULARITY
        </text>

        {/* Big digits: YEARS : DAYS — centred at CY-8 */}
        <text
          x={CX}
          y={CY - 8}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="white"
          fontSize="38"
          fontFamily="Orbitron, monospace"
          fontWeight="700"
          style={{ filter: "drop-shadow(0 0 10px rgba(0,212,255,0.7))" }}
        >
          {timeLeft.years} : {pad3(timeLeft.days)}
        </text>

        {/* Sub-labels: YRS / DAYS */}
        <text
          x={CX - 32}
          y={CY + 14}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="rgba(0,220,255,0.45)"
          fontSize="7"
          fontFamily="Orbitron, monospace"
          letterSpacing="2"
        >
          YRS
        </text>
        <text
          x={CX + 32}
          y={CY + 14}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="rgba(0,220,255,0.45)"
          fontSize="7"
          fontFamily="Orbitron, monospace"
          letterSpacing="2"
        >
          DAYS
        </text>

        {/* Divider line */}
        <line
          x1={CX - 65}
          y1={CY + 24}
          x2={CX + 65}
          y2={CY + 24}
          stroke="rgba(0,200,255,0.18)"
          strokeWidth="0.8"
        />

        {/* HRS / MIN / SEC / MS — centred row */}
        {[
          { label: "HRS", value: pad2(timeLeft.hours), x: CX - 48 },
          { label: "MIN", value: pad2(timeLeft.minutes), x: CX - 16 },
          { label: "SEC", value: pad2(timeLeft.seconds), x: CX + 16 },
          { label: "MS", value: pad2(timeLeft.milliseconds), x: CX + 48 },
        ].map(({ label, value, x }) => (
          <g key={label}>
            <text
              x={x}
              y={CY + 37}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="white"
              fontSize="13"
              fontFamily="'JetBrains Mono', 'Share Tech Mono', monospace"
              fontWeight="600"
            >
              {value}
            </text>
            <text
              x={x}
              y={CY + 50}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="rgba(0,200,255,0.40)"
              fontSize="6"
              fontFamily="Orbitron, monospace"
              letterSpacing="1.5"
            >
              {label}
            </text>
          </g>
        ))}

        {/* ASK JARVIS — on hover */}
        {hovered && (
          <g
            onClick={e => {
              e.stopPropagation();
              speakTime(
                timeLeft.years,
                timeLeft.days,
                timeLeft.hours,
                timeLeft.minutes
              );
            }}
            style={{ cursor: "pointer" }}
          >
            <rect
              x={CX - 40}
              y={CY + 58}
              width={80}
              height={18}
              rx={9}
              fill="rgba(0,20,40,0.85)"
              stroke="rgba(0,200,255,0.30)"
              strokeWidth="0.8"
            />
            <text
              x={CX}
              y={CY + 67}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="rgba(0,220,255,0.85)"
              fontSize="7"
              fontFamily="Orbitron, monospace"
              letterSpacing="2"
              fontWeight="700"
            >
              ASK JARVIS
            </text>
          </g>
        )}

        {/* The band, not just the instant. The clock necessarily shows one
            millisecond; this says how much of that precision is real. */}
        <text
          x={CX}
          y={CY + 92}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="rgba(0,200,255,0.35)"
          fontSize="7"
          fontFamily="'Share Tech Mono', monospace"
          letterSpacing="1.5"
        >
          {estimate.clamped ? "≥ " : ""}
          {estimate.date.getUTCFullYear()} · RANGE{" "}
          {estimate.earliest.getUTCFullYear()}–
          {estimate.latest.getUTCFullYear()}
        </text>
      </svg>
    </div>
  );
}
