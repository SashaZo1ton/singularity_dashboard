import { SINGULARITY_DATA } from "@/lib/data";
import { useAudioEngine } from "@/hooks/useAudioEngine";
import { useEffect, useState } from "react";

const compute = SINGULARITY_DATA.compute;

// GPU die visualization — 10x6 grid representing compute cores
const ROWS = 6;
const COLS = 10;

const GPU_CELLS = Array.from({ length: ROWS * COLS }, (_, i) => {
  const row = Math.floor(i / COLS);
  const col = i % COLS;
  // Core region: inner rectangle
  const inCore = row >= 1 && row <= 4 && col >= 1 && col <= 8;
  // Memory controllers: top and bottom edges
  const isMem = (row === 0 || row === 5) && col >= 1 && col <= 8;
  // I/O: left and right edges
  const isIO = (col === 0 || col === 9) && row >= 1 && row <= 4;
  const intensity = inCore
    ? 0.6 + Math.random() * 0.4
    : isMem
      ? 0.35
      : isIO
        ? 0.2
        : 0.05;
  return { inCore, isMem, isIO, intensity };
});

export function ComputeChart() {
  const { playHoverSound } = useAudioEngine();
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => setPulse(p => (p + 1) % 200), 50);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      className="w-full flex flex-col items-center"
      onMouseEnter={playHoverSound}
    >
      {/* Centered GPU die visualization */}
      <div className="flex items-center gap-3 w-full">
        {/* GPU Chip — larger, centered */}
        <div className="relative flex-shrink-0">
          <div
            className="p-1.5 rounded-sm relative"
            style={{
              border: "1px solid rgba(0, 240, 255, 0.15)",
              background:
                "linear-gradient(135deg, rgba(0, 30, 60, 0.3), rgba(0, 51, 102, 0.1))",
            }}
          >
            {/* Ambient glow */}
            <div
              className="absolute inset-0 rounded-sm pointer-events-none"
              style={{
                background:
                  "radial-gradient(circle at center, rgba(0, 240, 255, 0.1) 0%, transparent 70%)",
                opacity: 0.5 + Math.sin(pulse * 0.025) * 0.5,
              }}
            />

            {/* Die grid */}
            <div
              className="grid gap-[1px] relative z-10"
              style={{ gridTemplateColumns: `repeat(${COLS}, 6px)` }}
            >
              {GPU_CELLS.map((cell, i) => {
                const p = Math.sin(pulse * 0.035 + i * 0.15) * 0.3 + 0.7;
                const alpha = cell.intensity * p;
                return (
                  <div
                    key={i}
                    className="w-[6px] h-[6px] rounded-[0.5px]"
                    style={{
                      background: cell.inCore
                        ? `rgba(0, 240, 255, ${0.15 + alpha * 0.55})`
                        : cell.isMem
                          ? `rgba(0, 200, 255, ${0.08 + alpha * 0.2})`
                          : cell.isIO
                            ? `rgba(0, 180, 255, ${0.05 + alpha * 0.12})`
                            : "rgba(0, 20, 40, 0.3)",
                      boxShadow:
                        cell.inCore && cell.intensity > 0.85
                          ? `0 0 ${2 + p * 2}px rgba(0, 240, 255, ${alpha * 0.35})`
                          : "none",
                    }}
                  />
                );
              })}
            </div>
            <div className="text-center mt-0.5">
              <span
                className="text-[4px] text-cyan-500/30 tracking-[0.15em]"
                style={{ fontFamily: "Share Tech Mono, monospace" }}
              >
                GPU DIE · {COLS * ROWS} CORES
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
                {Math.round(compute.globalCompute / 1000)}K
              </span>
              <span
                className="text-[6px] text-cyan-500/40 tracking-wider"
                style={{ fontFamily: "Space Grotesk, sans-serif" }}
              >
                ExaFLOPs
              </span>
            </div>
            <div
              className="text-[7px] text-cyan-500/30 mt-0.5"
              style={{ fontFamily: "Share Tech Mono, monospace" }}
              title="Epoch AI chip sales; see the SRI methodology for the source"
            >
              EPOCH AI · Q2 2026
            </div>
          </div>

          {/* Mini metrics */}
          <div className="grid grid-cols-2 gap-x-2 gap-y-0.5">
            <div>
              <span
                className="text-[9px] font-bold text-cyan-300"
                style={{ fontFamily: "Share Tech Mono, monospace" }}
              >
                ${compute.chipPrice.toLocaleString()}
              </span>
              <span
                className="text-[5px] text-cyan-500/30 ml-1"
                style={{ fontFamily: "Space Grotesk, sans-serif" }}
              >
                PER PFLOP/s
              </span>
            </div>
            <div>
              <span
                className="text-[9px] font-bold text-cyan-300"
                style={{ fontFamily: "Share Tech Mono, monospace" }}
              >
                {compute.nvidiaShare}%
              </span>
              <span
                className="text-[5px] text-cyan-500/30 ml-1"
                style={{ fontFamily: "Space Grotesk, sans-serif" }}
              >
                NVIDIA
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
