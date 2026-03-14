import { SINGULARITY_DATA } from "@/lib/data";
import { useAudioEngine } from "@/hooks/useAudioEngine";
import { useEffect, useState } from "react";

const quantum = SINGULARITY_DATA.quantum;

// Generate qubit chip visualization — 8x5 grid = 40 cells
const ROWS = 5;
const COLS = 8;
const TOTAL_CELLS = ROWS * COLS;
const ACTIVE_QUBITS = 32; // visual representation of active logical qubits

const QUBIT_CELLS = Array.from({ length: TOTAL_CELLS }, (_, i) => {
  const row = Math.floor(i / COLS);
  const col = i % COLS;
  // Create a diamond/cross pattern for active qubits (like a real quantum chip layout)
  const centerRow = (ROWS - 1) / 2;
  const centerCol = (COLS - 1) / 2;
  const dist = Math.abs(row - centerRow) + Math.abs(col - centerCol);
  const isActive = dist <= 3.5;
  const intensity = isActive ? Math.max(0, 1 - dist / 4) : 0;
  return { row, col, isActive, intensity };
});

export function QuantumProcessor() {
  const { playHoverSound } = useAudioEngine();
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setPulse(p => (p + 1) % 200);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  const errorRate = quantum.errorRate;
  const targetRate = 0.000001; // 10^-6 fault tolerant
  const progressToFT = Math.min(100, Math.round((Math.log10(1 / errorRate) / Math.log10(1 / targetRate)) * 100));

  // Leaders display
  const topLeaders = quantum.leaders.slice(0, 5);

  return (
    <div className="w-full" onMouseEnter={playHoverSound}>
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <span className="text-[8px] sm:text-[9px] tracking-[0.2em] text-cyan-400/60 font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            QUANTUM COMPUTING
          </span>
        </div>
        <span 
          className="text-[6px] px-1.5 py-0.5 rounded-sm tracking-wider"
          style={{ 
            fontFamily: 'Share Tech Mono, monospace',
            background: `rgba(147, 51, 234, ${0.15 + Math.sin(pulse * 0.04) * 0.05})`,
            color: 'rgba(192, 132, 252, 0.9)',
            border: '0.5px solid rgba(147, 51, 234, 0.3)',
          }}
        >
          SUPERPOSITION
        </span>
      </div>

      {/* Main content: Chip visualization + Metrics side by side */}
      <div className="flex gap-3">
        {/* Left: Quantum Chip Visualization */}
        <div className="flex-shrink-0 relative">
          {/* Chip border */}
          <div 
            className="p-1 rounded-sm relative"
            style={{ 
              border: '1px solid rgba(147, 51, 234, 0.2)',
              background: 'rgba(147, 51, 234, 0.03)',
            }}
          >
            {/* Chip glow */}
            <div 
              className="absolute inset-0 rounded-sm pointer-events-none"
              style={{
                background: 'radial-gradient(circle at center, rgba(147, 51, 234, 0.08) 0%, transparent 70%)',
                opacity: 0.6 + Math.sin(pulse * 0.03) * 0.4,
              }}
            />
            
            {/* Qubit grid */}
            <div className="grid gap-[1.5px] relative z-10" style={{ gridTemplateColumns: `repeat(${COLS}, 7px)` }}>
              {QUBIT_CELLS.map((cell, i) => {
                const cellPulse = Math.sin(pulse * 0.04 + i * 0.3) * 0.3 + 0.7;
                const baseAlpha = cell.intensity * cellPulse;
                
                return (
                  <div
                    key={i}
                    className="w-[7px] h-[7px] rounded-[1px]"
                    style={{
                      background: cell.isActive
                        ? `rgba(147, 130, 255, ${0.2 + baseAlpha * 0.6})`
                        : 'rgba(30, 20, 60, 0.4)',
                      boxShadow: cell.isActive && cell.intensity > 0.5
                        ? `0 0 ${3 + cellPulse * 2}px rgba(147, 100, 255, ${baseAlpha * 0.5})`
                        : 'none',
                    }}
                  />
                );
              })}
            </div>
            
            {/* Chip label */}
            <div className="text-center mt-0.5">
              <span className="text-[4px] text-purple-400/40 tracking-[0.2em]" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
                QPU TOPOLOGY
              </span>
            </div>
          </div>
        </div>

        {/* Right: Key Metrics */}
        <div className="flex-1 flex flex-col justify-between min-w-0">
          {/* Logical Qubits — main number */}
          <div>
            <div className="flex items-baseline gap-1">
              <span className="text-lg sm:text-xl font-bold text-white hud-text-glow-subtle" style={{ fontFamily: 'Orbitron, sans-serif' }}>
                {quantum.qubits}
              </span>
              <span className="text-[6px] text-cyan-500/40 tracking-wider" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                LOGICAL
              </span>
            </div>
            <div className="text-[7px] text-cyan-500/30" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
              {quantum.physicalQubits.toLocaleString()} physical · QV {quantum.volume.toLocaleString()}
            </div>
          </div>

          {/* Error rate with visual indicator */}
          <div className="mt-1.5">
            <div className="flex items-center gap-1 mb-0.5">
              <span className="text-[6px] text-cyan-500/40 tracking-wider" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                ERROR RATE
              </span>
              <span className="text-[8px] font-bold text-purple-300/80" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
                {quantum.errorRate}
              </span>
            </div>
            {/* Error rate scale: 10^-1 to 10^-6 */}
            <div className="flex gap-[2px] items-end h-[10px]">
              {[1, 2, 3, 4, 5, 6].map((exp) => {
                const currentExp = Math.log10(1 / quantum.errorRate);
                const filled = currentExp >= exp;
                const partial = !filled && currentExp > exp - 1;
                return (
                  <div key={exp} className="flex-1 flex flex-col items-center gap-[1px]">
                    <div 
                      className="w-full rounded-sm"
                      style={{ 
                        height: `${3 + exp}px`,
                        background: filled 
                          ? 'linear-gradient(180deg, rgba(147, 130, 255, 0.7), rgba(0, 240, 255, 0.5))'
                          : partial
                            ? 'rgba(147, 130, 255, 0.25)'
                            : 'rgba(30, 20, 60, 0.4)',
                        boxShadow: filled ? '0 0 4px rgba(147, 130, 255, 0.3)' : 'none',
                      }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between text-[4px] text-cyan-500/25 mt-[1px]" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
              <span>10⁻¹</span>
              <span>10⁻⁶ FT</span>
            </div>
          </div>

          {/* Fault Tolerance Progress Bar */}
          <div className="mt-1.5">
            <div className="flex justify-between items-center mb-0.5">
              <span className="text-[5px] text-cyan-500/40 tracking-wider" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                FAULT TOLERANCE
              </span>
              <span className="text-[7px] text-purple-300 font-bold" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
                {progressToFT}%
              </span>
            </div>
            <div className="h-[3px] rounded-full overflow-hidden" style={{ background: 'rgba(0, 51, 102, 0.3)' }}>
              <div 
                className="h-full rounded-full"
                style={{ 
                  width: `${progressToFT}%`,
                  background: 'linear-gradient(90deg, rgba(147, 51, 234, 0.6), rgba(0, 240, 255, 0.8))',
                  boxShadow: '0 0 6px rgba(147, 100, 255, 0.3)',
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom: Leaders ticker */}
      <div className="mt-1.5 pt-1 border-t border-cyan-500/8 flex items-center gap-1.5">
        <span className="text-[6px] text-cyan-500/25 flex-shrink-0" style={{ fontFamily: 'Share Tech Mono, monospace' }}>{">"} LEADERS:</span>
        <div className="flex gap-2 text-[6px] text-purple-400/40 overflow-hidden" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
          {topLeaders.map((leader, i) => (
            <span key={i} className="flex items-center gap-0.5 whitespace-nowrap">
              <span className="w-1 h-1 rounded-full" style={{ background: 'rgba(147, 130, 255, 0.4)' }} />
              {leader}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
