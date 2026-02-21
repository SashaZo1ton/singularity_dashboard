import { SINGULARITY_DATA } from "@/lib/data";
import { useAudioEngine } from "@/hooks/useAudioEngine";

export function FusionReactor() {
  const { playHoverSound } = useAudioEngine();

  return (
    <div 
      className="h-full flex flex-col relative overflow-hidden"
      onMouseEnter={playHoverSound}
    >
      <div className="flex justify-between items-center mb-3 sm:mb-4 border-b border-cyan-500/20 pb-2">
        <h3 className="text-cyan-400/80 text-[9px] sm:text-[10px] tracking-[0.15em] uppercase" style={{ fontFamily: 'Orbitron, sans-serif' }}>Nuclear Fusion</h3>
        <span className="text-[8px] sm:text-[9px] text-cyan-500/40 tracking-wider" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Q-FACTOR: {SINGULARITY_DATA.nuclear.fusionQ}</span>
      </div>

      <div className="flex-1 flex items-center justify-center relative">
        {/* Reactor Core Animation — Enhanced */}
        <div className="relative w-28 h-28 sm:w-36 sm:h-36">
          {/* Outer containment ring */}
          <div className="absolute inset-0 rounded-full border border-cyan-500/20 animate-[spin_12s_linear_infinite]"
            style={{ filter: 'drop-shadow(0 0 3px rgba(0, 240, 255, 0.2))' }}
          />
          
          {/* Secondary ring */}
          <div className="absolute inset-1.5 rounded-full border-2 border-cyan-400/15 border-t-cyan-400/40 border-b-transparent animate-[spin_7s_linear_infinite_reverse]"
            style={{ filter: 'drop-shadow(0 0 4px rgba(0, 240, 255, 0.3))' }}
          />
          
          {/* Tertiary ring */}
          <div className="absolute inset-3 rounded-full border border-dashed border-cyan-300/10 animate-[spin_20s_linear_infinite]" />
          
          {/* Ambient glow */}
          <div className="absolute inset-0 rounded-full bg-cyan-500/5 blur-2xl animate-pulse" />
          
          {/* Plasma Core — Enhanced gradient */}
          <div className="absolute inset-7 sm:inset-9 rounded-full flex items-center justify-center overflow-hidden"
            style={{
              background: 'radial-gradient(circle, rgba(0, 240, 255, 0.9) 0%, rgba(0, 191, 255, 0.7) 40%, rgba(0, 100, 200, 0.5) 70%, transparent 100%)',
              boxShadow: '0 0 40px rgba(0, 240, 255, 0.5), 0 0 80px rgba(0, 191, 255, 0.2), inset 0 0 20px rgba(255, 255, 255, 0.3)',
              animation: 'pulse-ring 3s ease-in-out infinite',
            }}
          >
            <span className="text-white font-bold text-sm sm:text-lg relative z-10" style={{ fontFamily: 'Orbitron, sans-serif', textShadow: '0 0 10px rgba(255,255,255,0.8)' }}>
              {SINGULARITY_DATA.nuclear.plasmaTime}s
            </span>
          </div>
        </div>

        {/* Data Points — Enhanced with hud-metric style */}
        <div className="absolute top-0 right-0 hud-metric px-2 py-1.5 text-right">
          <div className="text-[7px] sm:text-[8px] text-cyan-500/50 tracking-widest" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>SMR PROJECTS</div>
          <div className="text-base sm:text-lg font-bold text-white hud-text-glow-subtle" style={{ fontFamily: 'Orbitron, sans-serif' }}>{SINGULARITY_DATA.nuclear.smrProjects}</div>
        </div>
        
        <div className="absolute bottom-0 left-0 hud-metric px-2 py-1.5">
          <div className="text-[7px] sm:text-[8px] text-cyan-500/50 tracking-widest" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>INVESTMENT</div>
          <div className="text-base sm:text-lg font-bold text-white hud-text-glow-subtle" style={{ fontFamily: 'Orbitron, sans-serif' }}>${SINGULARITY_DATA.nuclear.fusionInvestment}B</div>
        </div>
      </div>
    </div>
  );
}
