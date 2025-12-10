import { CountdownTimer } from "@/components/CountdownTimer";
import { AIRadarChart } from "@/components/AIRadarChart";
import { ComputeChart } from "@/components/ComputeChart";
import { WorldMap } from "@/components/WorldMap";
import { SINGULARITY_DATA } from "@/lib/data";
import { useAudioEngine } from "@/hooks/useAudioEngine";
import { Volume2, VolumeX } from "lucide-react";
import { useEffect } from "react";

export default function Home() {
  const { initAudio, playHoverSound, playClickSound, playSystemVoice, toggleMute, isMuted, isInitialized } = useAudioEngine();

  useEffect(() => {
    // Play system voice on first interaction if initialized
    if (isInitialized && !isMuted) {
      playSystemVoice();
    }
  }, [isInitialized]);

  return (
    <div className="min-h-screen flex flex-col p-4 md:p-8 relative" onClick={!isInitialized ? initAudio : undefined}>
      {/* Header */}
      <header className="flex justify-between items-center mb-8 border-b border-cyan-500/30 pb-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 border-2 border-cyan-500 rounded-full flex items-center justify-center animate-spin-slow">
            <div className="w-8 h-8 border border-cyan-400 rounded-full"></div>
          </div>
          <div>
            <h1 className="text-2xl md:text-4xl font-bold text-white tracking-widest hud-text-glow">
              SINGULARITY <span className="text-cyan-400">COMMAND</span>
            </h1>
            <div className="text-xs text-cyan-500/70 tracking-[0.5em] uppercase">
              System Status: Online // Protocol: Awakening
            </div>
          </div>
        </div>
        <div className="text-right hidden md:block">
          <div className="text-4xl font-bold text-cyan-400">{SINGULARITY_DATA.countdown.sri}%</div>
          <div className="text-xs text-cyan-500/70 uppercase tracking-wider">Readiness Index</div>
        </div>
      </header>

      {/* Main Grid */}
      <main className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Left Column - AI & Science */}
        <div className="md:col-span-3 flex flex-col gap-6">
          <div 
            className="hud-panel p-4 flex-1 min-h-[300px] hover:border-cyan-400/60 transition-colors cursor-crosshair"
            onMouseEnter={playHoverSound}
            onClick={playClickSound}
          >
            <AIRadarChart />
          </div>
          <div 
            className="hud-panel p-4 h-[200px] flex flex-col justify-between hover:border-cyan-400/60 transition-colors cursor-crosshair"
            onMouseEnter={playHoverSound}
            onClick={playClickSound}
          >
            <h3 className="text-cyan-400 text-xs tracking-widest uppercase border-b border-cyan-500/30 pb-2">
              Science Acceleration
            </h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs text-cyan-300 mb-1">
                  <span>New Molecules</span>
                  <span>{SINGULARITY_DATA.science.molecules}/mo</span>
                </div>
                <div className="w-full bg-cyan-900/30 h-1">
                  <div className="bg-cyan-400 h-full w-[75%] animate-pulse"></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs text-cyan-300 mb-1">
                  <span>Auto-Labs</span>
                  <span>{SINGULARITY_DATA.science.labsIndex}</span>
                </div>
                <div className="w-full bg-cyan-900/30 h-1">
                  <div className="bg-cyan-400 h-full w-[62%] animate-pulse"></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Center Column - Countdown */}
        <div className="md:col-span-6 flex flex-col items-center justify-center relative">
          <CountdownTimer />
          
          {/* Decorative Lines connecting to center */}
          <div className="absolute top-1/2 left-0 w-8 h-[1px] bg-cyan-500/50 hidden md:block"></div>
          <div className="absolute top-1/2 right-0 w-8 h-[1px] bg-cyan-500/50 hidden md:block"></div>
          
          <div className="mt-8 w-full">
             <div className="hud-panel p-4">
                <div className="flex justify-between items-center text-xs text-cyan-500/70 uppercase tracking-widest mb-2">
                  <span>System Log</span>
                  <span>Live Feed</span>
                </div>
                <div className="font-mono text-xs text-cyan-300 space-y-1 h-24 overflow-hidden relative">
                  <div className="animate-[slideUp_5s_linear_infinite]">
                    <p>&gt; Detecting new SOTA model release...</p>
                    <p>&gt; Optimizing energy grid for cluster 4...</p>
                    <p>&gt; Neural link stability: 99.8%...</p>
                    <p>&gt; Analyzing global compute distribution...</p>
                    <p>&gt; Robotics production quota exceeded...</p>
                    <p>&gt; Updating risk parameters...</p>
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent pointer-events-none"></div>
                </div>
             </div>
          </div>
        </div>

        {/* Right Column - Compute & Map */}
        <div className="md:col-span-3 flex flex-col gap-6">
          <div 
            className="hud-panel p-4 flex-1 min-h-[250px] hover:border-cyan-400/60 transition-colors cursor-crosshair"
            onMouseEnter={playHoverSound}
            onClick={playClickSound}
          >
            <ComputeChart />
          </div>
          <div 
            className="hud-panel p-4 flex-1 min-h-[250px] hover:border-cyan-400/60 transition-colors cursor-crosshair"
            onMouseEnter={playHoverSound}
            onClick={playClickSound}
          >
            <WorldMap />
          </div>
        </div>

      </main>

      {/* Footer */}
      <footer className="mt-8 border-t border-cyan-500/30 pt-4 flex justify-between items-center text-[10px] text-cyan-500/50 uppercase tracking-widest">
        <div>JARVIS UI v45.2.1 // BUILD 2025.12.10</div>
        <div className="flex gap-4 items-center">
          <button 
            onClick={(e) => { e.stopPropagation(); toggleMute(); playClickSound(); }}
            className="flex items-center gap-2 hover:text-cyan-400 transition-colors"
            onMouseEnter={playHoverSound}
          >
            {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            <span>AUDIO: {isMuted ? 'OFF' : 'ON'}</span>
          </button>
          <span className="w-[1px] h-3 bg-cyan-500/30"></span>
          <span>SECURE CONNECTION</span>
          <span>ENCRYPTION: QUANTUM-256</span>
        </div>
      </footer>
    </div>
  );
}
