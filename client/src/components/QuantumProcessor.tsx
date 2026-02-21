import { SINGULARITY_DATA } from "@/lib/data";
import { useAudioEngine } from "@/hooks/useAudioEngine";

export function QuantumProcessor() {
  const { playHoverSound } = useAudioEngine();

  return (
    <div 
      className="flex flex-col relative overflow-hidden"
      onMouseEnter={playHoverSound}
      style={{ height: '130px' }}
    >
      <div className="flex justify-between items-center mb-1.5 sm:mb-2 border-b border-cyan-500/20 pb-1">
        <h3 className="text-cyan-400/80 text-[9px] sm:text-[10px] tracking-[0.15em] uppercase" style={{ fontFamily: 'Orbitron, sans-serif' }}>Quantum Computing</h3>
        <span className="text-[7px] sm:text-[8px] text-cyan-500/40 tracking-widest" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>LOGICAL QUBITS</span>
      </div>

      <div className="flex-1 grid grid-cols-2 gap-2 sm:gap-3">
        {/* Qubit Visualization — enhanced with glow */}
        <div className="relative flex items-center justify-center border border-cyan-500/15 bg-gradient-to-br from-cyan-950/20 to-transparent rounded-sm p-1.5 sm:p-2 overflow-hidden">
          {/* Background pulse */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,240,255,0.06)_0%,transparent_70%)] animate-pulse" />
          
          <div className="grid grid-cols-4 gap-0.5 sm:gap-1 relative z-10">
            {Array.from({ length: 16 }).map((_, i) => (
              <div 
                key={i} 
                className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full relative"
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                <div className="absolute inset-0 rounded-full bg-cyan-400 animate-pulse" style={{ animationDelay: `${i * 0.1}s` }} />
                <div className="absolute inset-0 rounded-full bg-cyan-400/30 blur-sm animate-pulse" style={{ animationDelay: `${i * 0.1}s` }} />
              </div>
            ))}
          </div>
        </div>

        {/* Metrics — enhanced */}
        <div className="flex flex-col justify-center space-y-2 sm:space-y-2.5">
          <div>
            <div className="text-xl sm:text-2xl font-bold text-white leading-none hud-text-glow-subtle" style={{ fontFamily: 'Orbitron, sans-serif' }}>
              {SINGULARITY_DATA.quantum.qubits}
            </div>
            <div className="w-full hud-progress h-1.5 mt-1.5 rounded-full">
              <div className="hud-progress-bar h-full w-[45%] rounded-full" />
            </div>
          </div>
          
          <div className="flex justify-between items-center text-[7px] sm:text-[8px]">
            <span className="text-cyan-500/50 tracking-wider" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>ERR RATE</span>
            <span className="text-cyan-300 font-bold" style={{ fontFamily: 'Share Tech Mono, monospace' }}>{SINGULARITY_DATA.quantum.errorRate}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
