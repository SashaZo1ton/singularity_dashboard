import { CountdownTimer } from "@/components/CountdownTimer";
import { AIRadarChart } from "@/components/AIRadarChart";
import { ComputeChart } from "@/components/ComputeChart";
import { FusionReactor } from "@/components/FusionReactor";
import { QuantumProcessor } from "@/components/QuantumProcessor";
import { NewsFeed } from "@/components/NewsFeed";
import { AICore3D } from "@/components/AICore3D";
import { SINGULARITY_DATA } from "@/lib/data";
import { useAudioEngine } from "@/hooks/useAudioEngine";
import { Volume2, VolumeX, Cpu, Atom, Brain, Bot, Activity } from "lucide-react";
import { AudioVisualizer } from "@/components/AudioVisualizer";
import { DetailModal } from "@/components/DetailModal";
import { BreakthroughToast } from "@/components/BreakthroughToast";
import { VoiceControl } from "@/components/VoiceControl";
import { useEffect, useState } from "react";

export default function Home() {
  const { initAudio, playHoverSound, playClickSound, playSystemVoice, playModalOpenSound, playModalCloseSound, toggleMute, isMuted, isInitialized } = useAudioEngine();
  const [modalType, setModalType] = useState<'ai' | 'compute' | 'robotics' | 'fusion' | null>(null);

  useEffect(() => {
    if (isInitialized && !isMuted) {
      playSystemVoice();
    }
  }, [isInitialized]);

  return (
    <div className="h-[100dvh] w-screen flex flex-col bg-[#050A14] overflow-hidden text-cyan-500 font-sans selection:bg-cyan-500/30" onClick={!isInitialized ? initAudio : undefined}>
      
      {/* Global Background Effects */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(0,240,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(0,240,255,0.02)_1px,transparent_1px)] bg-[size:50px_50px] pointer-events-none"></div>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,#050A14_100%)] pointer-events-none"></div>

      {/* Header - Compact & Symmetric */}
      <header className="flex-none h-auto lg:h-16 border-b border-cyan-500/20 bg-[#050A14]/80 backdrop-blur-sm flex flex-col lg:flex-row items-center justify-between px-4 lg:px-6 py-2 lg:py-0 relative z-20 gap-2 lg:gap-0">
        <div className="flex items-center gap-3 w-full lg:w-1/3 justify-between lg:justify-start">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 border border-cyan-500 rounded-full flex items-center justify-center animate-[spin_10s_linear_infinite]">
              <div className="w-5 h-5 border border-cyan-400 rounded-full animate-[spin_3s_linear_infinite_reverse]"></div>
            </div>
            <div>
              <h1 className="text-lg lg:text-xl font-bold text-white tracking-[0.2em] hud-text-glow font-display">
                SINGULARITY <span className="text-cyan-400">INDEX</span>
              </h1>
            </div>
          </div>
          
          {/* Mobile Controls */}
          <div className="flex items-center gap-1 lg:hidden">
            <VoiceControl />
            <div className="w-px h-6 bg-cyan-500/30 mx-1"></div>
            <button 
              onClick={(e) => { e.stopPropagation(); toggleMute(); playClickSound(); }}
              className="w-9 h-9 flex items-center justify-center hover:bg-cyan-500/10 rounded-full transition-colors border border-cyan-500/30"
              title={isMuted ? 'Включить звук' : 'Выключить звук'}
            >
              {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
          </div>
        </div>
        
        <div className="w-full lg:w-1/3 flex flex-col items-center justify-center gap-1 order-3 lg:order-2">
          <div className="px-4 py-1 border border-cyan-500/30 rounded-full bg-cyan-950/30 text-[10px] tracking-[0.3em] text-cyan-300">
            Zo1ton incorporation 2025
          </div>
          <div className="w-32 h-4 hidden lg:block">
            <AudioVisualizer />
          </div>
        </div>

        <div className="w-full lg:w-1/3 flex justify-between lg:justify-end items-center gap-3 order-2 lg:order-3 border-t lg:border-t-0 border-cyan-500/10 pt-2 lg:pt-0">
          <div className="lg:hidden w-32 h-4">
            <AudioVisualizer />
          </div>
          <div className="flex items-center gap-3 ml-auto">
            {/* SRI Index */}
            <div className="text-right">
              <div className="text-xl lg:text-2xl font-bold text-white leading-none">{SINGULARITY_DATA.countdown.sri}%</div>
              <div className="text-[8px] text-cyan-500/70 tracking-widest">SRI INDEX</div>
            </div>
            
            {/* Divider */}
            <div className="hidden lg:block w-px h-8 bg-cyan-500/30"></div>
            
            {/* JARVIS Voice Control - Desktop */}
            <div className="hidden lg:flex items-center gap-2">
              <VoiceControl />
            </div>
            
            {/* Divider */}
            <div className="hidden lg:block w-px h-8 bg-cyan-500/30"></div>
            
            {/* Sound Toggle - Desktop */}
            <button 
              onClick={(e) => { e.stopPropagation(); toggleMute(); playClickSound(); }}
              className="hidden lg:flex w-10 h-10 items-center justify-center hover:bg-cyan-500/10 rounded-full transition-colors border border-cyan-500/30"
              onMouseEnter={playHoverSound}
              title={isMuted ? 'Включить звук' : 'Выключить звук'}
            >
              {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content - Rubber Grid Layout */}
      <main className="flex-1 min-h-0 p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-4 gap-4 lg:gap-6 relative z-10 overflow-y-auto lg:overflow-hidden">
        
        {/* Left Column: Intelligence & Compute */}
        <div className="flex flex-col gap-4 lg:gap-6 h-auto lg:h-full order-2 lg:order-1">
          {/* AI Panel */}
          <div 
            onClick={() => { setModalType('ai'); playModalOpenSound(); }}
            className="flex-1 min-h-[250px] hud-panel p-4 flex flex-col hover:border-cyan-400/80 transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_0_30px_rgba(34,211,238,0.1)] group bg-[#050A14]/50 backdrop-blur-sm cursor-pointer relative transform"
          >
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity text-cyan-400 text-[10px] font-mono border border-cyan-500/30 px-2 py-1 rounded bg-black/60 z-20">CLICK FOR DETAILS</div>
            <div className="flex items-center gap-2 mb-2 text-cyan-400 border-b border-cyan-500/20 pb-2">
              <Brain size={16} />
              <span className="text-xs tracking-widest font-bold">ARTIFICIAL INTELLIGENCE</span>
            </div>
            <div className="flex-1 relative">
              <AIRadarChart />
            </div>
          </div>

          {/* Compute Panel */}
          <div 
            onClick={() => { setModalType('compute'); playModalOpenSound(); }}
            className="flex-1 min-h-[280px] hud-panel p-4 flex flex-col hover:border-cyan-400/80 transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_0_30px_rgba(34,211,238,0.1)] group bg-[#050A14]/50 backdrop-blur-sm cursor-pointer relative transform"
          >
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity text-cyan-400 text-[10px] font-mono border border-cyan-500/30 px-2 py-1 rounded bg-black/60 z-20">CLICK FOR DETAILS</div>
            <div className="flex items-center gap-2 mb-3 text-cyan-400 border-b border-cyan-500/20 pb-2">
              <Cpu size={16} />
              <span className="text-xs tracking-widest font-bold">COMPUTE & QUANTUM</span>
            </div>
            <div className="flex flex-col gap-3">
              {/* Compute Chart Section */}
              <div className="relative">
                <ComputeChart />
              </div>
              {/* Quantum Section */}
              <div className="relative border-t border-cyan-500/20 pt-3">
                <QuantumProcessor />
              </div>
            </div>
          </div>
        </div>

        {/* Center Column: The Core (Double Width) */}
        <div className="lg:col-span-2 flex flex-col gap-4 lg:gap-6 h-auto lg:h-full relative order-1 lg:order-2">
          
          {/* 3D Core Visualization */}
          <div className="flex-[2] relative min-h-[350px] lg:min-h-0 rounded-lg border border-cyan-500/10 bg-transparent overflow-hidden">
            <div className="absolute inset-0 z-0">
              <AICore3D />
            </div>
            
            {/* Floating Countdown Overlay */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="px-8 py-4">
                <CountdownTimer />
              </div>
            </div>

            {/* Decorative Corners */}
            <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-cyan-500"></div>
            <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-cyan-500"></div>
            <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-cyan-500"></div>
            <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-cyan-500"></div>
          </div>

          {/* News Feed Terminal */}
          <div className="flex-1 min-h-[200px] hud-panel overflow-hidden flex flex-col bg-[#050A14]/80 backdrop-blur-sm">
            <div className="px-4 py-2 border-b border-cyan-500/20 flex items-center justify-between bg-cyan-950/20">
              <div className="flex items-center gap-2 text-cyan-400">
                <Activity size={14} />
                <span className="text-[10px] tracking-widest font-bold">GLOBAL INTELLIGENCE FEED</span>
              </div>
              <div className="flex gap-1">
                <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
                <div className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse delay-75"></div>
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse delay-150"></div>
              </div>
            </div>
            <div className="flex-1 relative overflow-hidden">
              <NewsFeed />
            </div>
          </div>
        </div>

        {/* Right Column: Robotics & Fusion */}
        <div className="flex flex-col gap-4 lg:gap-6 h-auto lg:h-full order-3 lg:order-3">
          {/* Robotics Panel */}
          <div 
            onClick={() => { setModalType('robotics'); playModalOpenSound(); }}
            className="flex-1 min-h-[250px] hud-panel p-4 flex flex-col hover:border-cyan-400/80 transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_0_30px_rgba(34,211,238,0.1)] group bg-[#050A14]/50 backdrop-blur-sm cursor-pointer relative transform"
          >
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity text-cyan-400 text-[10px] font-mono border border-cyan-500/30 px-2 py-1 rounded bg-black/60 z-20">CLICK FOR DETAILS</div>
            <div className="flex items-center gap-2 mb-2 text-cyan-400 border-b border-cyan-500/20 pb-2">
              <Bot size={16} />
              <span className="text-xs tracking-widest font-bold">ROBOTICS & AUTOMATION</span>
            </div>
            <div className="flex-1 flex flex-col justify-between">
              <div className="flex justify-between items-end">
                <div className="text-4xl font-bold text-white tracking-tighter">{SINGULARITY_DATA.robotics.humanoidsProduced.toLocaleString()}</div>
                <div className="text-[9px] text-cyan-500/50 mb-1 tracking-widest">UNITS ACTIVE</div>
              </div>
              
              <div className="space-y-4 my-auto">
                <div className="space-y-1">
                  <div className="flex justify-between text-[9px] text-cyan-400">
                    <span>GLOBAL DEPLOYMENT</span>
                    <span>72%</span>
                  </div>
                  <div className="w-full bg-cyan-900/30 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-cyan-400 h-full w-[72%] animate-[pulse_3s_infinite]"></div>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-cyan-900/20 p-2 rounded border border-cyan-500/10">
                    <div className="text-[8px] text-cyan-500/70">UNIT COST</div>
                    <div className="text-sm text-white font-mono">${SINGULARITY_DATA.robotics.costPerUnit.toLocaleString()}</div>
                  </div>
                  <div className="bg-cyan-900/20 p-2 rounded border border-cyan-500/10">
                    <div className="text-[8px] text-cyan-500/70">AUTONOMY</div>
                    <div className="text-sm text-white font-mono">LEVEL {SINGULARITY_DATA.robotics.autonomyLevel}</div>
                  </div>
                </div>
              </div>

              <div className="mt-2 text-[9px] text-cyan-500/40 font-mono border-t border-cyan-500/10 pt-2">
                {">"} SYSTEMS: {SINGULARITY_DATA.robotics.keyPlayers.join(" / ")}
              </div>
            </div>
          </div>

          {/* Fusion Panel */}
          <div 
            onClick={() => { setModalType('fusion'); playModalOpenSound(); }}
            className="flex-1 min-h-[250px] hud-panel p-4 flex flex-col hover:border-cyan-400/80 transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_0_30px_rgba(34,211,238,0.1)] group bg-[#050A14]/50 backdrop-blur-sm cursor-pointer relative transform"
          >
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity text-cyan-400 text-[10px] font-mono border border-cyan-500/30 px-2 py-1 rounded bg-black/60 z-20">CLICK FOR DETAILS</div>
            <div className="flex items-center gap-2 mb-2 text-cyan-400 border-b border-cyan-500/20 pb-2">
              <Atom size={16} />
              <span className="text-xs tracking-widest font-bold">NUCLEAR FUSION</span>
            </div>
            <div className="flex-1 relative">
              <FusionReactor />
            </div>
          </div>
        </div>

      </main>

      {/* Footer */}
      <footer className="fixed bottom-0 w-full p-2 text-center z-50 pointer-events-none">
        <div className="text-[10px] text-cyan-500/30 font-mono tracking-[0.2em]">
          SYSTEM STATUS: NOMINAL • SECURITY LEVEL: ALPHA • CONNECTION: SECURE
        </div>
      </footer>

      {/* Breakthrough Toast Notifications */}
      <BreakthroughToast />

      {/* Detail Modal */}
      <DetailModal 
        isOpen={!!modalType}
        onClose={() => { setModalType(null); playModalCloseSound(); }}
        data={modalType ? SINGULARITY_DATA.details[modalType] : null}
        type={modalType || 'ai'}
      />
    </div>
  );
}
