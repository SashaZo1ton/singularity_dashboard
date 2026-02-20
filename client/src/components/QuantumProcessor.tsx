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
      <div className="flex justify-between items-center mb-1.5 sm:mb-2 border-b border-cyan-500/30 pb-1">
        <h3 className="text-cyan-400 text-[9px] sm:text-[10px] tracking-widest uppercase">Quantum Computing</h3>
        <span className="text-[8px] sm:text-[9px] text-cyan-500/50">LOGICAL QUBITS</span>
      </div>

      <div className="flex-1 grid grid-cols-2 gap-2 sm:gap-3">
        {/* Qubit Visualization */}
        <div className="relative flex items-center justify-center border border-cyan-500/20 bg-cyan-900/10 rounded p-1.5 sm:p-2">
          <div className="grid grid-cols-4 gap-0.5 sm:gap-1">
            {Array.from({ length: 16 }).map((_, i) => (
              <div 
                key={i} 
                className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-cyan-400 animate-pulse"
                style={{ animationDelay: `${i * 0.1}s` }}
              ></div>
            ))}
          </div>
        </div>

        {/* Metrics */}
        <div className="flex flex-col justify-center space-y-1.5 sm:space-y-2">
          <div>
            <div className="text-xl sm:text-2xl font-bold text-white font-mono leading-none">{SINGULARITY_DATA.quantum.qubits}</div>
            <div className="w-full bg-cyan-900/30 h-1 mt-1 rounded-full overflow-hidden">
              <div className="bg-cyan-400 h-full w-[45%]"></div>
            </div>
          </div>
          
          <div className="flex justify-between items-center text-[8px] sm:text-[9px]">
            <span className="text-cyan-500/70">ERR RATE</span>
            <span className="text-cyan-300 font-mono">{SINGULARITY_DATA.quantum.errorRate}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
