import { SINGULARITY_DATA } from "@/lib/data";
import { useAudioEngine } from "@/hooks/useAudioEngine";

const quantum = SINGULARITY_DATA.quantum;

// Qubit grid — 6x4 = 24 cells representing logical qubits
const QUBIT_GRID = Array.from({ length: 24 }, (_, i) => ({
  active: i < 20, // 20 of 24 active
  entangled: i < 16, // 16 entangled pairs
  color: i < 8 ? 'high' : i < 16 ? 'mid' : i < 20 ? 'low' : 'off',
}));

export function QuantumProcessor() {
  const { playHoverSound } = useAudioEngine();

  const errorRate = quantum.errorRate;
  const targetRate = 0.000001; // 10^-6 fault tolerant
  const progressToFT = Math.min(100, Math.round((Math.log10(1 / errorRate) / Math.log10(1 / targetRate)) * 100));

  return (
    <div className="w-full" onMouseEnter={playHoverSound}>
      {/* Header */}
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-1.5">
          <span className="text-[8px] sm:text-[9px] tracking-[0.2em] text-cyan-400/60 font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            QUANTUM COMPUTING
          </span>
          <span className="text-[6px] px-1 py-0.5 rounded-sm bg-purple-500/20 text-purple-300 border border-purple-500/30 tracking-wider" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
            ENTANGLED
          </span>
        </div>
      </div>

      {/* Main content — two columns */}
      <div className="flex gap-3">
        {/* Left: Qubit grid visualization */}
        <div className="flex-shrink-0">
          <div className="grid grid-cols-6 gap-[2px]" style={{ width: '60px' }}>
            {QUBIT_GRID.map((q, i) => (
              <div
                key={i}
                className="w-[8px] h-[8px] rounded-[1px]"
                style={{
                  background: q.color === 'high' 
                    ? 'rgba(0, 240, 255, 0.7)' 
                    : q.color === 'mid' 
                      ? 'rgba(0, 240, 255, 0.4)' 
                      : q.color === 'low' 
                        ? 'rgba(0, 240, 255, 0.2)' 
                        : 'rgba(0, 51, 102, 0.3)',
                  boxShadow: q.active ? '0 0 3px rgba(0, 240, 255, 0.3)' : 'none',
                  animation: q.entangled ? `pulse ${1.5 + (i % 4) * 0.3}s ease-in-out infinite` : 'none',
                }}
              />
            ))}
          </div>
          <div className="text-[4px] text-cyan-500/30 text-center mt-0.5 tracking-wider" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
            QUBIT LATTICE
          </div>
        </div>

        {/* Right: Metrics */}
        <div className="flex-1 flex flex-col justify-between">
          {/* Logical Qubits */}
          <div className="flex items-baseline gap-1.5">
            <span className="text-lg font-bold text-white hud-text-glow-subtle" style={{ fontFamily: 'Orbitron, sans-serif' }}>
              {quantum.qubits}
            </span>
            <span className="text-[5px] text-cyan-500/40 tracking-wider" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              LOGICAL / {quantum.physicalQubits} physical
            </span>
          </div>

          {/* Quantum Volume */}
          <div className="flex items-baseline gap-1.5">
            <span className="text-[11px] font-bold text-cyan-300" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
              {quantum.volume.toLocaleString()}
            </span>
            <span className="text-[4px] text-cyan-500/40 tracking-wider" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              QUANTUM VOLUME
            </span>
          </div>

          {/* Error Rate → Fault Tolerant progress */}
          <div>
            <div className="flex justify-between items-center mb-0.5">
              <span className="text-[5px] text-cyan-500/40 tracking-wider" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                ERR {quantum.errorRate}% → FAULT TOLERANT (10⁻⁶)
              </span>
              <span className="text-[6px] text-cyan-300 font-bold" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
                {progressToFT}%
              </span>
            </div>
            <div className="h-[3px] bg-cyan-950/50 rounded-full overflow-hidden">
              <div 
                className="h-full rounded-full"
                style={{ 
                  width: `${progressToFT}%`,
                  background: 'linear-gradient(90deg, rgba(147, 51, 234, 0.6), rgba(0, 240, 255, 0.8))',
                  boxShadow: '0 0 6px rgba(0, 240, 255, 0.3)',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
