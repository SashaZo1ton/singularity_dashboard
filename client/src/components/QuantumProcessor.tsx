import { SINGULARITY_DATA } from "@/lib/data";
import { useAudioEngine } from "@/hooks/useAudioEngine";

export function QuantumProcessor() {
  const { playHoverSound } = useAudioEngine();

  return (
    <div 
      className="h-full flex flex-col relative overflow-hidden"
      onMouseEnter={playHoverSound}
    >
      <div className="flex justify-between items-center mb-4 border-b border-cyan-500/30 pb-2" style={{width: '346px', height: '36px'}}>
        <h3 className="text-cyan-400 text-xs tracking-widest uppercase" style={{height: '16px'}}>Quantum Computing</h3>
        <span className="text-[10px] text-cyan-500/50" style={{height: '17px'}}>ERR: {SINGULARITY_DATA.quantum.errorRate}%</span>
      </div>

      <div className="flex-1 grid grid-cols-2 gap-4">
        {/* Qubit Visualization */}
        <div className="relative flex items-center justify-center border border-cyan-500/20 bg-cyan-900/10">
          <div className="grid grid-cols-4 gap-1">
            {Array.from({ length: 16 }).map((_, i) => (
              <div 
                key={i} 
                className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"
                style={{ animationDelay: `${i * 0.1}s` }}
              ></div>
            ))}
          </div>
          <div className="absolute bottom-2 text-[10px] text-cyan-500/70">COHERENCE STATE</div>
        </div>

        {/* Metrics */}
        <div className="flex flex-col justify-center space-y-4">
          <div>
            <div className="text-[10px] text-cyan-500/70 mb-1">LOGICAL QUBITS</div>
            <div className="text-2xl font-bold text-white font-mono">{SINGULARITY_DATA.quantum.qubits}</div>
            <div className="w-full bg-cyan-900/30 h-1 mt-1">
              <div className="bg-cyan-400 h-full w-[45%]"></div>
            </div>
          </div>
          
          <div>
            <div className="text-[10px] text-cyan-500/70 mb-1">QUANTUM VOLUME</div>
            <div className="text-xl font-bold text-cyan-300 font-mono">{SINGULARITY_DATA.quantum.volume}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
