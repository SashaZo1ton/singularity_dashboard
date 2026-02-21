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
import { UpdateStatus } from "@/components/UpdateStatus";
import { useEffect, useState, useMemo } from "react";
import { getSingularityEstimate } from "@/lib/sriCalculator";

export default function Home() {
  const { initAudio, playHoverSound, playClickSound, playSystemVoice, playModalOpenSound, playModalCloseSound, toggleMute, isMuted, isInitialized } = useAudioEngine();
  const [modalType, setModalType] = useState<'ai' | 'compute' | 'robotics' | 'fusion' | null>(null);
  const estimate = useMemo(() => getSingularityEstimate(), []);

  useEffect(() => {
    if (isInitialized && !isMuted) {
      playSystemVoice();
    }
  }, [isInitialized]);

  return (
    <div className="min-h-[100dvh] lg:h-[100dvh] w-screen flex flex-col bg-[#030810] text-cyan-500 selection:bg-cyan-500/30 overflow-x-hidden" onClick={!isInitialized ? initAudio : undefined}>
      
      {/* === GLOBAL BACKGROUND LAYERS === */}
      {/* Grid */}
      <div className="fixed inset-0 hud-grid pointer-events-none z-0" />
      {/* Radial vignette */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(3,8,16,0.4)_50%,rgba(3,8,16,0.95)_100%)] pointer-events-none z-0" />
      {/* Scanlines */}
      <div className="fixed inset-0 hud-scanlines z-0" />
      {/* Ambient glow spots */}
      <div className="fixed top-1/4 left-1/4 w-96 h-96 bg-cyan-500/3 rounded-full blur-3xl pointer-events-none z-0" />
      <div className="fixed bottom-1/4 right-1/4 w-64 h-64 bg-blue-500/3 rounded-full blur-3xl pointer-events-none z-0" />

      {/* === HEADER === */}
      <header className="flex-none border-b border-cyan-500/15 bg-[#030810]/90 backdrop-blur-md flex items-center justify-between px-3 sm:px-4 lg:px-6 py-2 relative z-20"
        style={{ boxShadow: '0 1px 20px rgba(0, 240, 255, 0.03)' }}
      >
        {/* Logo */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="w-7 h-7 sm:w-8 sm:h-8 border border-cyan-500/40 rounded-full flex items-center justify-center animate-[spin_10s_linear_infinite] relative"
            style={{ filter: 'drop-shadow(0 0 4px rgba(0, 240, 255, 0.3))' }}
          >
            <div className="w-4 h-4 sm:w-5 sm:h-5 border border-cyan-400/50 rounded-full animate-[spin_3s_linear_infinite_reverse]" />
            <div className="absolute inset-0 rounded-full bg-cyan-500/5 blur-sm" />
          </div>
          <h1 className="text-sm sm:text-lg lg:text-xl font-bold text-white tracking-[0.15em] sm:tracking-[0.2em] hud-text-glow" style={{ fontFamily: 'Orbitron, sans-serif' }}>
            SINGULARITY <span className="text-cyan-400">INDEX</span>
          </h1>
        </div>
        
        {/* Center — Desktop only */}
        <div className="hidden lg:flex flex-col items-center justify-center gap-1">
          <div className="px-4 py-1 border border-cyan-500/20 rounded-full text-[9px] tracking-[0.3em] text-cyan-400/50"
            style={{ fontFamily: 'Space Grotesk, sans-serif', background: 'rgba(0, 240, 255, 0.03)' }}
          >
            Zo1ton incorporation 2025
          </div>
          <div className="w-32 h-4">
            <AudioVisualizer />
          </div>
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* SRI Index */}
          <div className="text-right">
            <div className="text-lg sm:text-xl lg:text-2xl font-bold text-white leading-none hud-text-glow" style={{ fontFamily: 'Orbitron, sans-serif' }}>{estimate.sri}%</div>
            <div className="text-[6px] sm:text-[7px] text-cyan-500/50 tracking-[0.3em]" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>SRI INDEX</div>
          </div>
          
          <div className="w-px h-6 sm:h-8 bg-cyan-500/20" />
          
          <UpdateStatus />
          
          <div className="w-px h-6 sm:h-8 bg-cyan-500/20 hidden sm:block" />
          
          <VoiceControl />
          
          <button 
            onClick={(e) => { e.stopPropagation(); toggleMute(); playClickSound(); }}
            className="w-8 h-8 sm:w-9 sm:h-9 lg:w-10 lg:h-10 flex items-center justify-center hover:bg-cyan-500/10 rounded-full transition-colors border border-cyan-500/20 hover:border-cyan-400/40"
            title={isMuted ? 'Включить звук' : 'Выключить звук'}
          >
            {isMuted ? <VolumeX size={15} className="text-cyan-500/60" /> : <Volume2 size={15} className="text-cyan-400/80" />}
          </button>
        </div>
      </header>

      {/* === MAIN CONTENT === */}
      <main className="flex-1 min-h-0 p-2.5 sm:p-4 lg:p-5 grid grid-cols-1 lg:grid-cols-4 gap-2.5 sm:gap-3.5 lg:gap-5 relative z-10 overflow-y-auto lg:overflow-hidden">
        
        {/* LEFT COLUMN: Intelligence & Compute */}
        <div className="flex flex-col gap-2.5 sm:gap-3.5 lg:gap-5 h-auto lg:h-full order-2 lg:order-1">
          {/* AI Panel */}
          <div 
            onClick={() => { setModalType('ai'); playModalOpenSound(); }}
            className="flex-1 min-h-[200px] sm:min-h-[220px] lg:min-h-[250px] hud-panel p-3 sm:p-4 flex flex-col hover:border-cyan-400/40 transition-all duration-500 lg:hover:scale-[1.015] group cursor-pointer relative"
          >
            <div className="hud-panel-corners absolute inset-0 pointer-events-none" />
            <div className="absolute top-2 right-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all duration-300 text-cyan-400/70 text-[8px] sm:text-[9px] border border-cyan-500/20 px-2 py-0.5 z-20"
              style={{ fontFamily: 'Space Grotesk, sans-serif', background: 'rgba(3, 8, 16, 0.8)' }}
            >CLICK FOR DETAILS</div>
            <div className="flex items-center gap-2 mb-2 text-cyan-400/70 border-b border-cyan-500/15 pb-2">
              <Brain size={13} className="sm:w-4 sm:h-4" />
              <span className="text-[9px] sm:text-[10px] tracking-[0.2em] font-bold" style={{ fontFamily: 'Orbitron, sans-serif' }}>ARTIFICIAL INTELLIGENCE</span>
            </div>
            <div className="flex-1 relative">
              <AIRadarChart />
            </div>
          </div>

          {/* Compute Panel */}
          <div 
            onClick={() => { setModalType('compute'); playModalOpenSound(); }}
            className="flex-1 min-h-[220px] sm:min-h-[250px] lg:min-h-[280px] hud-panel p-3 sm:p-4 flex flex-col hover:border-cyan-400/40 transition-all duration-500 lg:hover:scale-[1.015] group cursor-pointer relative"
          >
            <div className="hud-panel-corners absolute inset-0 pointer-events-none" />
            <div className="absolute top-2 right-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all duration-300 text-cyan-400/70 text-[8px] sm:text-[9px] border border-cyan-500/20 px-2 py-0.5 z-20"
              style={{ fontFamily: 'Space Grotesk, sans-serif', background: 'rgba(3, 8, 16, 0.8)' }}
            >CLICK FOR DETAILS</div>
            <div className="flex items-center gap-2 mb-3 text-cyan-400/70 border-b border-cyan-500/15 pb-2">
              <Cpu size={13} className="sm:w-4 sm:h-4" />
              <span className="text-[9px] sm:text-[10px] tracking-[0.2em] font-bold" style={{ fontFamily: 'Orbitron, sans-serif' }}>COMPUTE & QUANTUM</span>
            </div>
            <div className="flex flex-col gap-3">
              <div className="relative">
                <ComputeChart />
              </div>
              <div className="relative border-t border-cyan-500/15 pt-3">
                <QuantumProcessor />
              </div>
            </div>
          </div>
        </div>

        {/* CENTER COLUMN: The Core (Double Width) */}
        <div className="lg:col-span-2 flex flex-col gap-2.5 sm:gap-3.5 lg:gap-5 h-auto lg:h-full relative order-1 lg:order-2">
          
          {/* 3D Core Visualization */}
          <div className="flex-[2] relative min-h-[250px] sm:min-h-[300px] lg:min-h-0 overflow-hidden"
            style={{
              border: '1px solid rgba(0, 240, 255, 0.1)',
              background: 'radial-gradient(ellipse at center, rgba(0, 240, 255, 0.02) 0%, transparent 70%)',
            }}
          >
            <div className="absolute inset-0 z-0">
              <AICore3D />
            </div>
            
            {/* Floating Countdown Overlay */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="px-4 sm:px-8 py-4 pointer-events-auto">
                <CountdownTimer />
              </div>
            </div>

            {/* Corner brackets */}
            <div className="absolute top-0 left-0 w-4 h-4 sm:w-5 sm:h-5 border-t-2 border-l-2 border-cyan-500/50" style={{ filter: 'drop-shadow(0 0 3px rgba(0,240,255,0.3))' }} />
            <div className="absolute top-0 right-0 w-4 h-4 sm:w-5 sm:h-5 border-t-2 border-r-2 border-cyan-500/30" />
            <div className="absolute bottom-0 left-0 w-4 h-4 sm:w-5 sm:h-5 border-b-2 border-l-2 border-cyan-500/30" />
            <div className="absolute bottom-0 right-0 w-4 h-4 sm:w-5 sm:h-5 border-b-2 border-r-2 border-cyan-500/50" style={{ filter: 'drop-shadow(0 0 3px rgba(0,240,255,0.3))' }} />
            
            {/* Scanlines */}
            <div className="absolute inset-0 hud-scanlines pointer-events-none" />
          </div>

          {/* News Feed Terminal */}
          <div className="flex-1 min-h-[250px] sm:min-h-[280px] lg:min-h-[200px] hud-panel overflow-hidden flex flex-col relative">
            <div className="hud-panel-corners absolute inset-0 pointer-events-none" />
            <div className="px-3 sm:px-4 py-2 border-b border-cyan-500/15 flex items-center justify-between"
              style={{ background: 'linear-gradient(180deg, rgba(0, 240, 255, 0.03), transparent)' }}
            >
              <div className="flex items-center gap-2 text-cyan-400/70">
                <Activity size={13} />
                <span className="text-[8px] sm:text-[9px] tracking-[0.2em] font-bold" style={{ fontFamily: 'Orbitron, sans-serif' }}>GLOBAL INTELLIGENCE FEED</span>
              </div>
              <div className="flex gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-red-500/80 animate-pulse" />
                <div className="w-1.5 h-1.5 rounded-full bg-yellow-500/80 animate-pulse" style={{ animationDelay: '0.1s' }} />
                <div className="w-1.5 h-1.5 rounded-full bg-green-500/80 animate-pulse" style={{ animationDelay: '0.2s' }} />
              </div>
            </div>
            <div className="flex-1 relative overflow-hidden">
              <NewsFeed />
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Robotics & Fusion */}
        <div className="flex flex-col gap-2.5 sm:gap-3.5 lg:gap-5 h-auto lg:h-full order-3 lg:order-3">
          {/* Robotics Panel */}
          <div 
            onClick={() => { setModalType('robotics'); playModalOpenSound(); }}
            className="flex-1 min-h-[200px] sm:min-h-[220px] lg:min-h-[250px] hud-panel p-3 sm:p-4 flex flex-col hover:border-cyan-400/40 transition-all duration-500 lg:hover:scale-[1.015] group cursor-pointer relative"
          >
            <div className="hud-panel-corners absolute inset-0 pointer-events-none" />
            <div className="absolute top-2 right-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all duration-300 text-cyan-400/70 text-[8px] sm:text-[9px] border border-cyan-500/20 px-2 py-0.5 z-20"
              style={{ fontFamily: 'Space Grotesk, sans-serif', background: 'rgba(3, 8, 16, 0.8)' }}
            >CLICK FOR DETAILS</div>
            <div className="flex items-center gap-2 mb-2 text-cyan-400/70 border-b border-cyan-500/15 pb-2">
              <Bot size={13} className="sm:w-4 sm:h-4" />
              <span className="text-[9px] sm:text-[10px] tracking-[0.2em] font-bold" style={{ fontFamily: 'Orbitron, sans-serif' }}>ROBOTICS & AUTOMATION</span>
            </div>
            <div className="flex-1 flex flex-col justify-between">
              <div className="flex justify-between items-end">
                <div className="text-3xl sm:text-4xl font-bold text-white tracking-tighter hud-text-glow-subtle" style={{ fontFamily: 'Orbitron, sans-serif' }}>{SINGULARITY_DATA.robotics.humanoidsProduced.toLocaleString()}</div>
                <div className="text-[7px] sm:text-[8px] text-cyan-500/40 mb-1 tracking-[0.2em]" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>UNITS ACTIVE</div>
              </div>
              
              <div className="space-y-3 sm:space-y-4 my-auto">
                <div className="space-y-1">
                  <div className="flex justify-between text-[7px] sm:text-[8px] text-cyan-400/60" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                    <span className="tracking-wider">GLOBAL DEPLOYMENT</span>
                    <span style={{ fontFamily: 'Share Tech Mono, monospace' }}>72%</span>
                  </div>
                  <div className="w-full hud-progress h-1.5 rounded-full">
                    <div className="hud-progress-bar h-full w-[72%] rounded-full" />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-2">
                  <div className="hud-metric">
                    <div className="text-[6px] sm:text-[7px] text-cyan-500/45 tracking-widest" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>UNIT COST</div>
                    <div className="text-xs sm:text-sm text-white font-bold" style={{ fontFamily: 'Share Tech Mono, monospace' }}>${SINGULARITY_DATA.robotics.costPerUnit.toLocaleString()}</div>
                  </div>
                  <div className="hud-metric">
                    <div className="text-[6px] sm:text-[7px] text-cyan-500/45 tracking-widest" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>AUTONOMY</div>
                    <div className="text-xs sm:text-sm text-white font-bold" style={{ fontFamily: 'Share Tech Mono, monospace' }}>LEVEL {SINGULARITY_DATA.robotics.autonomyLevel}</div>
                  </div>
                </div>
              </div>

              <div className="mt-2 text-[7px] sm:text-[8px] text-cyan-500/30 border-t border-cyan-500/10 pt-2 leading-relaxed" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
                {">"} SYSTEMS: {SINGULARITY_DATA.robotics.keyPlayers.join(" / ")}
              </div>
            </div>
          </div>

          {/* Fusion Panel */}
          <div 
            onClick={() => { setModalType('fusion'); playModalOpenSound(); }}
            className="flex-1 min-h-[200px] sm:min-h-[220px] lg:min-h-[250px] hud-panel p-3 sm:p-4 flex flex-col hover:border-cyan-400/40 transition-all duration-500 lg:hover:scale-[1.015] group cursor-pointer relative"
          >
            <div className="hud-panel-corners absolute inset-0 pointer-events-none" />
            <div className="absolute top-2 right-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all duration-300 text-cyan-400/70 text-[8px] sm:text-[9px] border border-cyan-500/20 px-2 py-0.5 z-20"
              style={{ fontFamily: 'Space Grotesk, sans-serif', background: 'rgba(3, 8, 16, 0.8)' }}
            >CLICK FOR DETAILS</div>
            <div className="flex items-center gap-2 mb-2 text-cyan-400/70 border-b border-cyan-500/15 pb-2">
              <Atom size={13} className="sm:w-4 sm:h-4" />
              <span className="text-[9px] sm:text-[10px] tracking-[0.2em] font-bold" style={{ fontFamily: 'Orbitron, sans-serif' }}>NUCLEAR FUSION</span>
            </div>
            <div className="flex-1 relative">
              <FusionReactor />
            </div>
          </div>
        </div>

      </main>

      {/* === FOOTER === */}
      <footer className="hidden sm:block fixed bottom-0 w-full p-2 text-center z-50 pointer-events-none">
        <div className="text-[9px] text-cyan-500/20 tracking-[0.25em]" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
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
