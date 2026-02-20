import { SINGULARITY_DATA } from "@/lib/data";
import { useAudioEngine } from "@/hooks/useAudioEngine";

export function FusionReactor() {
  const { playHoverSound } = useAudioEngine();

  return (
    <div 
      className="h-full flex flex-col relative overflow-hidden"
      onMouseEnter={playHoverSound}
    >
      <div className="flex justify-between items-center mb-3 sm:mb-4 border-b border-cyan-500/30 pb-2">
        <h3 className="text-cyan-400 text-[10px] sm:text-xs tracking-widest uppercase">Nuclear Fusion</h3>
        <span className="text-[9px] sm:text-[10px] text-cyan-500/50">Q-FACTOR: {SINGULARITY_DATA.nuclear.fusionQ}</span>
      </div>

      <div className="flex-1 flex items-center justify-center relative">
        {/* Reactor Core Animation */}
        <div className="relative w-24 h-24 sm:w-32 sm:h-32">
          <div className="absolute inset-0 rounded-full border-2 border-cyan-500/30 animate-[spin_10s_linear_infinite]"></div>
          <div className="absolute inset-2 rounded-full border border-cyan-400/50 animate-[spin_5s_linear_infinite_reverse]"></div>
          <div className="absolute inset-0 rounded-full bg-cyan-500/10 blur-xl animate-pulse"></div>
          
          {/* Plasma Core */}
          <div className="absolute inset-6 sm:inset-8 rounded-full bg-gradient-to-br from-cyan-300 to-blue-600 animate-pulse shadow-[0_0_30px_rgba(6,182,212,0.6)] flex items-center justify-center">
            <span className="text-white font-bold text-sm sm:text-lg">{SINGULARITY_DATA.nuclear.plasmaTime}s</span>
          </div>
        </div>

        {/* Data Points */}
        <div className="absolute top-0 right-0 text-[9px] sm:text-[10px] text-right space-y-0.5 sm:space-y-1">
          <div className="text-cyan-300">SMR PROJECTS</div>
          <div className="text-white font-mono text-base sm:text-lg">{SINGULARITY_DATA.nuclear.smrProjects}</div>
        </div>
        
        <div className="absolute bottom-0 left-0 text-[9px] sm:text-[10px] space-y-0.5 sm:space-y-1">
          <div className="text-cyan-300">INVESTMENT</div>
          <div className="text-white font-mono text-base sm:text-lg">${SINGULARITY_DATA.nuclear.fusionInvestment}B</div>
        </div>
      </div>
    </div>
  );
}
