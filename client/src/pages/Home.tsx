import { CountdownTimer } from "@/components/CountdownTimer";
import { AIRadarChart } from "@/components/AIRadarChart";
import { ComputeChart } from "@/components/ComputeChart";
import { FusionReactor } from "@/components/FusionReactor";
import { QuantumProcessor } from "@/components/QuantumProcessor";
import { NewsFeed } from "@/components/NewsFeed";
import { SINGULARITY_DATA } from "@/lib/data";
import { useAudioEngine } from "@/hooks/useAudioEngine";
import { Volume2, VolumeX, Cpu, Atom, Brain, Bot } from "lucide-react";
import { useEffect } from "react";

export default function Home() {
  const { initAudio, playHoverSound, playClickSound, playSystemVoice, toggleMute, isMuted, isInitialized } = useAudioEngine();

  useEffect(() => {
    if (isInitialized && !isMuted) {
      playSystemVoice();
    }
  }, [isInitialized]);

  return (
    <div className="min-h-screen flex flex-col p-4 md:p-6 relative bg-[#050A14] overflow-hidden" onClick={!isInitialized ? initAudio : undefined}>
      
      {/* Background Grid & Effects */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(0,240,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,240,255,0.03)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none"></div>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,#050A14_90%)] pointer-events-none"></div>

      {/* Header */}
      <header className="flex justify-between items-end mb-6 border-b border-cyan-500/30 pb-4 relative z-10">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 border-2 border-cyan-500 rounded-full flex items-center justify-center animate-[spin_10s_linear_infinite]">
            <div className="w-8 h-8 border border-cyan-400 rounded-full animate-[spin_3s_linear_infinite_reverse]"></div>
          </div>
          <div>
            <h1 className="text-3xl md:text-5xl font-bold text-white tracking-widest hud-text-glow font-display">
              SINGULARITY <span className="text-cyan-400">NEXUS</span>
            </h1>
            <div className="text-xs text-cyan-500/70 tracking-[0.5em] uppercase mt-1">
              Timeline Convergence: {SINGULARITY_DATA.countdown.targetDate.split('T')[0]}
            </div>
          </div>
        </div>
        <div className="text-right hidden md:block">
          <div className="flex items-end gap-2">
            <div className="text-5xl font-bold text-cyan-400 leading-none">{SINGULARITY_DATA.countdown.sri}%</div>
            <div className="text-sm text-cyan-500/70 mb-1">SRI INDEX</div>
          </div>
        </div>
      </header>

      {/* Main Grid Layout */}
      <main className="flex-1 grid grid-cols-1 md:grid-cols-12 grid-rows-[auto_1fr_auto] gap-6 relative z-10">
        
        {/* Top Row: The 4 Pillars of Singularity */}
        <div className="md:col-span-3 hud-panel p-4 h-[220px] hover:border-cyan-400/60 transition-all group">
          <div className="flex items-center gap-2 mb-2 text-cyan-400">
            <Brain size={16} />
            <span className="text-xs tracking-widest">ARTIFICIAL INTELLIGENCE</span>
          </div>
          <div className="h-[calc(100%-24px)]">
            <AIRadarChart />
          </div>
        </div>

        <div className="md:col-span-3 hud-panel p-4 h-[220px] hover:border-cyan-400/60 transition-all group">
          <div className="flex items-center gap-2 mb-2 text-cyan-400">
            <Cpu size={16} />
            <span className="text-xs tracking-widest">COMPUTE & QUANTUM</span>
          </div>
          <div className="h-[calc(100%-24px)] flex flex-col gap-2">
            <div className="flex-1 border-b border-cyan-500/10 pb-2">
              <ComputeChart />
            </div>
            <div className="h-[80px]">
              <QuantumProcessor />
            </div>
          </div>
        </div>

        <div className="md:col-span-3 hud-panel p-4 h-[220px] hover:border-cyan-400/60 transition-all group">
          <div className="flex items-center gap-2 mb-2 text-cyan-400">
            <Bot size={16} />
            <span className="text-xs tracking-widest">ROBOTICS & AUTOMATION</span>
          </div>
          <div className="flex flex-col justify-between h-[calc(100%-24px)]">
            <div className="flex justify-between items-end">
              <div className="text-3xl font-bold text-white">{SINGULARITY_DATA.robotics.humanoidsProduced.toLocaleString()}</div>
              <div className="text-[10px] text-cyan-500/50 mb-1">UNITS DEPLOYED</div>
            </div>
            <div className="w-full bg-cyan-900/30 h-1 my-2">
              <div className="bg-cyan-400 h-full w-[65%] animate-pulse"></div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[10px] text-cyan-300">
              <div>COST: ${SINGULARITY_DATA.robotics.costPerUnit.toLocaleString()}</div>
              <div>AUTONOMY: L{SINGULARITY_DATA.robotics.autonomyLevel}</div>
            </div>
            <div className="mt-2 text-[10px] text-cyan-500/50">
              KEY PLAYERS: {SINGULARITY_DATA.robotics.keyPlayers.join(", ")}
            </div>
          </div>
        </div>

        <div className="md:col-span-3 hud-panel p-4 h-[220px] hover:border-cyan-400/60 transition-all group">
          <div className="flex items-center gap-2 mb-2 text-cyan-400">
            <Atom size={16} />
            <span className="text-xs tracking-widest">NUCLEAR FUSION</span>
          </div>
          <div className="h-[calc(100%-24px)]">
            <FusionReactor />
          </div>
        </div>

        {/* Middle Row: Countdown & News */}
        <div className="md:col-span-8 flex flex-col justify-center items-center relative min-h-[300px]">
          <div className="absolute inset-0 flex items-center justify-center opacity-20 pointer-events-none">
            <div className="w-[500px] h-[500px] border border-cyan-500/30 rounded-full animate-[spin_60s_linear_infinite]"></div>
            <div className="absolute w-[400px] h-[400px] border border-cyan-500/20 rounded-full animate-[spin_40s_linear_infinite_reverse]"></div>
          </div>
          <CountdownTimer />
        </div>

        <div className="md:col-span-4 h-[300px]">
          <NewsFeed />
        </div>

      </main>

      {/* Footer */}
      <footer className="mt-6 border-t border-cyan-500/30 pt-4 flex justify-between items-center text-[10px] text-cyan-500/50 uppercase tracking-widest relative z-10">
        <div>SINGULARITY DASHBOARD v2.0 // QUANTUM READY</div>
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
          <span className="animate-pulse text-cyan-400">LIVE DATA STREAM</span>
        </div>
      </footer>
    </div>
  );
}
