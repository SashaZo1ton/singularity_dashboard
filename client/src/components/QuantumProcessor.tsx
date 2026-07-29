import { SINGULARITY_DATA } from "@/lib/data";
import { useAudioEngine } from "@/hooks/useAudioEngine";
import { useEffect, useState } from "react";

const quantum = SINGULARITY_DATA.quantum;

// Quantum chip — 10x6 grid with diamond connectivity pattern
const ROWS = 6;
const COLS = 10;

const QUBIT_CELLS = Array.from({ length: ROWS * COLS }, (_, i) => {
  const row = Math.floor(i / COLS);
  const col = i % COLS;
  const centerRow = (ROWS - 1) / 2;
  const centerCol = (COLS - 1) / 2;
  const dist = Math.sqrt(
    Math.pow((row - centerRow) / centerRow, 2) +
      Math.pow((col - centerCol) / centerCol, 2)
  );
  const isActive = dist <= 0.85;
  const intensity = isActive ? Math.max(0, 1 - dist) : 0;
  return { isActive, intensity };
});

export function QuantumProcessor() {
  const { playHoverSound } = useAudioEngine();
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => setPulse(p => (p + 1) % 200), 50);
    return () => clearInterval(interval);
  }, []);

  const errorRate = quantum.errorRate;
  const targetRate = 0.000001;
  const progressToFT = Math.min(
    100,
    Math.round((Math.log10(1 / errorRate) / Math.log10(1 / targetRate)) * 100)
  );

  return (
    <div
      className="w-full flex flex-col items-center"
      onMouseEnter={playHoverSound}
    >
      {/* Centered QPU chip visualization */}
      <div className="flex items-center gap-3 w-full">
        {/* QPU Chip — same size as GPU */}
        <div className="relative flex-shrink-0">
          <div
            className="p-1.5 rounded-sm relative"
            style={{
              border: "1px solid rgba(147, 51, 234, 0.2)",
              background:
                "linear-gradient(135deg, rgba(30, 10, 60, 0.3), rgba(60, 20, 100, 0.1))",
            }}
          >
            {/* Ambient glow */}
            <div
              className="absolute inset-0 rounded-sm pointer-events-none"
              style={{
                background:
                  "radial-gradient(circle at center, rgba(147, 100, 255, 0.12) 0%, transparent 70%)",
                opacity: 0.5 + Math.sin(pulse * 0.025) * 0.5,
              }}
            />

            {/* Qubit grid */}
            <div
              className="grid gap-[1px] relative z-10"
              style={{ gridTemplateColumns: `repeat(${COLS}, 6px)` }}
            >
              {QUBIT_CELLS.map((cell, i) => {
                const p = Math.sin(pulse * 0.04 + i * 0.25) * 0.35 + 0.65;
                const alpha = cell.intensity * p;
                return (
                  <div
                    key={i}
                    className="w-[6px] h-[6px] rounded-[0.5px]"
                    style={{
                      background: cell.isActive
                        ? `rgba(147, 130, 255, ${0.1 + alpha * 0.6})`
                        : "rgba(20, 10, 40, 0.3)",
                      boxShadow:
                        cell.isActive && cell.intensity > 0.6
                          ? `0 0 ${2 + p * 2}px rgba(147, 100, 255, ${alpha * 0.4})`
                          : "none",
                    }}
                  />
                );
              })}
            </div>
            <div className="text-center mt-0.5">
              <span
                className="text-[4px] text-purple-400/30 tracking-[0.15em]"
                style={{ fontFamily: "Share Tech Mono, monospace" }}
              >
                QPU · {quantum.qubits} LOGICAL
              </span>
            </div>
          </div>
        </div>

        {/* Key metrics — compact, right side */}
        <div className="flex-1 flex flex-col justify-center gap-1.5 min-w-0">
          <div>
            <div className="flex items-baseline gap-1">
              <span
                className="text-xl sm:text-2xl font-bold text-white hud-text-glow-subtle"
                style={{ fontFamily: "Orbitron, sans-serif" }}
              >
                {quantum.qubits}
              </span>
              <span
                className="text-[6px] text-cyan-500/40 tracking-wider"
                style={{ fontFamily: "Space Grotesk, sans-serif" }}
              >
                LOGICAL
              </span>
            </div>
            <div
              className="text-[7px] text-cyan-500/30 mt-0.5"
              style={{ fontFamily: "Share Tech Mono, monospace" }}
            >
              {quantum.physicalQubits.toLocaleString()} physical · QV{" "}
              {quantum.volume.toLocaleString()}
            </div>
          </div>

          {/* Fault Tolerance progress */}
          <div>
            <div className="flex justify-between items-center mb-0.5">
              <span
                className="text-[5px] text-cyan-500/35 tracking-wider"
                style={{ fontFamily: "Space Grotesk, sans-serif" }}
              >
                FAULT TOLERANCE
              </span>
              <span
                className="text-[7px] text-purple-300/80 font-bold"
                style={{ fontFamily: "Share Tech Mono, monospace" }}
              >
                {progressToFT}%
              </span>
            </div>
            <div
              className="h-[3px] rounded-full overflow-hidden"
              style={{ background: "rgba(0, 51, 102, 0.3)" }}
            >
              <div
                className="h-full rounded-full"
                style={{
                  width: `${progressToFT}%`,
                  background:
                    "linear-gradient(90deg, rgba(147, 51, 234, 0.6), rgba(0, 240, 255, 0.8))",
                  boxShadow: "0 0 6px rgba(147, 100, 255, 0.3)",
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
