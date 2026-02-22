import { CountdownTimer } from "@/components/CountdownTimer";
import { AIRadarChart } from "@/components/AIRadarChart";
import { ComputeChart } from "@/components/ComputeChart";
import { FusionReactor } from "@/components/FusionReactor";
import { QuantumProcessor } from "@/components/QuantumProcessor";
import { NewsFeed } from "@/components/NewsFeed";
import { AICore3D } from "@/components/AICore3D";
import { SINGULARITY_DATA } from "@/lib/data";
import { useAudioEngine } from "@/hooks/useAudioEngine";
import { Volume2, VolumeX, Cpu, Atom, Brain, Bot, Activity, Settings } from "lucide-react";
import { AudioVisualizer } from "@/components/AudioVisualizer";
import { DetailModal } from "@/components/DetailModal";
import { BreakthroughToast } from "@/components/BreakthroughToast";
import { VoiceControl } from "@/components/VoiceControl";
import { UpdateStatus } from "@/components/UpdateStatus";
import { useEffect, useState, useMemo } from "react";
import { getSingularityEstimate, SCENARIOS, type ScenarioType } from "@/lib/sriCalculator";
import { ScenarioSwitcher } from "@/components/ScenarioSwitcher";

export default function Home() {
  const { initAudio, musicVolume, setMusicVolume, playHoverSound, playClickSound, playSystemVoice, playModalOpenSound, playModalCloseSound, toggleMute, isMuted, isInitialized } = useAudioEngine();
  const [modalType, setModalType] = useState<'ai' | 'compute' | 'robotics' | 'fusion' | null>(null);
  const [activeScenario, setActiveScenario] = useState<ScenarioType>('base');
  const estimate = useMemo(() => getSingularityEstimate(activeScenario), [activeScenario]);

  useEffect(() => {
    if (isInitialized && !isMuted) {
      playSystemVoice();
    }
  }, [isInitialized]);

  return (
    <div className="min-h-[100dvh] lg:h-[100dvh] w-screen flex flex-col bg-[#030810] text-cyan-500 selection:bg-cyan-500/30 overflow-x-hidden" onClick={!isInitialized ? initAudio : undefined}>
      
      {/* === GLOBAL BACKGROUND LAYERS === */}
      <div className="fixed inset-0 hud-grid pointer-events-none z-0" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(3,8,16,0.4)_50%,rgba(3,8,16,0.95)_100%)] pointer-events-none z-0" />
      <div className="fixed inset-0 hud-scanlines z-0" />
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
        
        {/* Center — SRI Index + scenario progress */}
        <div className="flex flex-col items-center justify-center gap-0.5">
          <div className="flex items-center gap-2">
            {/* Scenario color dot */}
            <div
              className="w-2 h-2 rounded-full animate-pulse"
              style={{
                backgroundColor: SCENARIOS[activeScenario].color,
                boxShadow: `0 0 6px ${SCENARIOS[activeScenario].color}80, 0 0 12px ${SCENARIOS[activeScenario].color}40`,
              }}
            />
            <div className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white leading-none hud-text-glow" style={{ fontFamily: 'Orbitron, sans-serif' }}>
              {Math.round((estimate.sri / SCENARIOS[activeScenario].targetSRI) * 1000) / 10}%
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className="text-[6px] sm:text-[7px] font-bold tracking-[0.15em]"
              style={{ color: SCENARIOS[activeScenario].color, fontFamily: 'Space Grotesk, sans-serif' }}
            >
              {SCENARIOS[activeScenario].label.toUpperCase()}
            </span>
            <span className="text-[6px] sm:text-[7px] text-cyan-500/30">│</span>
            <span className="text-[6px] sm:text-[7px] text-cyan-500/50 tracking-[0.15em]" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              SRI {estimate.sri}% / {SCENARIOS[activeScenario].targetSRI}%
            </span>
          </div>
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <VoiceControl />
          
          <div className="hidden sm:flex items-center gap-1.5">
            <div className="w-20 h-4">
              <AudioVisualizer />
            </div>
          </div>

          <UpdateStatus />
          
          <button className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center hover:bg-cyan-500/10 rounded-full transition-colors border border-cyan-500/20 hover:border-cyan-400/40"
            onMouseEnter={playHoverSound}
          >
            <Settings size={14} className="text-cyan-500/60" />
          </button>
          

          {/* Volume slider + mute button group */}
          <div className="flex items-center gap-1">
            {!isMuted && (
              <div className="hidden sm:flex items-center w-16 lg:w-20 relative group/vol">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={Math.round(musicVolume * 100)}
                  onChange={(e) => { e.stopPropagation(); setMusicVolume(Number(e.target.value) / 100); }}
                  className="volume-slider w-full h-1 appearance-none cursor-pointer"
                  title={`Volume: ${Math.round(musicVolume * 100)}%`}
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            )}
            <button 
              onClick={(e) => { e.stopPropagation(); toggleMute(); playClickSound(); }}
              className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center hover:bg-cyan-500/10 rounded-full transition-colors border border-cyan-500/20 hover:border-cyan-400/40"
              title={isMuted ? 'Включить звук' : 'Выключить звук'}
            >
              {isMuted ? <VolumeX size={14} className="text-cyan-500/60" /> : <Volume2 size={14} className="text-cyan-400/80" />}
            </button>
          </div>
        </div>
      </header>

      {/* === MAIN CONTENT === */}
      <main className="flex-1 min-h-0 p-2 sm:p-3 lg:p-4 grid grid-cols-1 lg:grid-cols-4 gap-2 sm:gap-3 lg:gap-4 relative z-10 overflow-y-auto lg:overflow-hidden">
        
        {/* LEFT COLUMN: AI Radar + Compute Chart */}
        <div className="flex flex-col gap-2 sm:gap-3 lg:gap-4 h-auto lg:h-full order-2 lg:order-1">
          {/* AI Panel */}
          <div 
            onClick={() => { setModalType('ai'); playModalOpenSound(); }}
            onMouseEnter={playHoverSound}
            className="flex-1 min-h-[200px] sm:min-h-[220px] lg:min-h-0 hud-panel p-3 sm:p-4 flex flex-col hover:border-cyan-400/40 transition-all duration-500 lg:hover:scale-[1.01] group cursor-pointer relative"
          >
            <div className="hud-panel-corners absolute inset-0 pointer-events-none" />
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
            onMouseEnter={playHoverSound}
            className="flex-1 min-h-[250px] sm:min-h-[270px] lg:min-h-0 hud-panel p-3 sm:p-4 flex flex-col hover:border-cyan-400/40 transition-all duration-500 lg:hover:scale-[1.01] group cursor-pointer relative"
          >
            <div className="hud-panel-corners absolute inset-0 pointer-events-none" />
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

        {/* Center Column: The Core (Double Width) */}
        <div className="lg:col-span-2 flex flex-col gap-3 sm:gap-4 lg:gap-6 h-auto lg:h-full relative order-1 lg:order-2">
          
          {/* 3D Core Visualization */}
          <div className="flex-[2] relative min-h-[250px] sm:min-h-[300px] lg:min-h-0 rounded-lg border border-cyan-500/10 bg-transparent overflow-hidden">
            <div className="absolute inset-0 z-0">
              <AICore3D />
            </div>
            
            {/* Floating Countdown Overlay */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="px-4 sm:px-8 py-4 pointer-events-auto flex flex-col items-center gap-2">
                <CountdownTimer scenario={activeScenario} />
                <ScenarioSwitcher 
                  activeScenario={activeScenario}
                  onScenarioChange={setActiveScenario}
                  allScenarios={estimate.allScenarios}
                />
              </div>
            </div>

            {/* Decorative Corners */}
            <div className="absolute top-0 left-0 w-3 h-3 sm:w-4 sm:h-4 border-t-2 border-l-2 border-cyan-500"></div>
            <div className="absolute top-0 right-0 w-3 h-3 sm:w-4 sm:h-4 border-t-2 border-r-2 border-cyan-500"></div>
            <div className="absolute bottom-0 left-0 w-3 h-3 sm:w-4 sm:h-4 border-b-2 border-l-2 border-cyan-500"></div>
            <div className="absolute bottom-0 right-0 w-3 h-3 sm:w-4 sm:h-4 border-b-2 border-r-2 border-cyan-500"></div>
          </div>

          {/* News Feed Terminal */}
          <div className="flex-1 min-h-[250px] sm:min-h-[280px] lg:min-h-[180px] hud-panel overflow-hidden flex flex-col relative">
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
        <div className="flex flex-col gap-2 sm:gap-3 lg:gap-4 h-auto lg:h-full order-3 lg:order-3">
          {/* Robotics Panel — with humanoid icon */}
          <div 
            onClick={() => { setModalType('robotics'); playModalOpenSound(); }}
            onMouseEnter={playHoverSound}
            className="flex-1 min-h-[220px] sm:min-h-[240px] lg:min-h-0 hud-panel p-3 sm:p-4 flex flex-col hover:border-cyan-400/40 transition-all duration-500 lg:hover:scale-[1.01] group cursor-pointer relative"
          >
            <div className="hud-panel-corners absolute inset-0 pointer-events-none" />
            <div className="flex items-center gap-2 mb-2 text-cyan-400/70 border-b border-cyan-500/15 pb-2">
              <Bot size={13} className="sm:w-4 sm:h-4" />
              <span className="text-[9px] sm:text-[10px] tracking-[0.2em] font-bold" style={{ fontFamily: 'Orbitron, sans-serif' }}>ROBOTICS & AUTOMATION</span>
            </div>
            <div className="flex-1 flex flex-col justify-between">
              {/* Main stat */}
              <div className="flex justify-between items-start">
                <div>
                  <div className="text-3xl sm:text-4xl font-bold text-white tracking-tighter hud-text-glow-subtle" style={{ fontFamily: 'Orbitron, sans-serif' }}>{SINGULARITY_DATA.robotics.humanoidsProduced.toLocaleString()}</div>
                  <div className="text-[7px] sm:text-[8px] text-cyan-500/40 tracking-[0.2em] mt-0.5" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>HUMANOIDS</div>
                </div>
                {/* Humanoid icon */}
                <div className="relative w-14 h-20 sm:w-16 sm:h-24 flex items-center justify-center">
                  <svg viewBox="0 0 40 60" className="w-full h-full" fill="none">
                    {/* Head */}
                    <circle cx="20" cy="8" r="5" stroke="rgba(0,200,255,0.6)" strokeWidth="1" fill="rgba(0,200,255,0.05)" />
                    {/* Body */}
                    <line x1="20" y1="13" x2="20" y2="35" stroke="rgba(0,200,255,0.5)" strokeWidth="1.2" />
                    {/* Arms */}
                    <line x1="20" y1="18" x2="10" y2="28" stroke="rgba(0,200,255,0.4)" strokeWidth="1" />
                    <line x1="20" y1="18" x2="30" y2="28" stroke="rgba(0,200,255,0.4)" strokeWidth="1" />
                    {/* Legs */}
                    <line x1="20" y1="35" x2="13" y2="50" stroke="rgba(0,200,255,0.4)" strokeWidth="1" />
                    <line x1="20" y1="35" x2="27" y2="50" stroke="rgba(0,200,255,0.4)" strokeWidth="1" />
                    {/* Joints */}
                    <circle cx="20" cy="18" r="1.5" fill="rgba(0,240,255,0.7)" />
                    <circle cx="10" cy="28" r="1" fill="rgba(0,240,255,0.5)" />
                    <circle cx="30" cy="28" r="1" fill="rgba(0,240,255,0.5)" />
                    <circle cx="13" cy="50" r="1" fill="rgba(0,240,255,0.5)" />
                    <circle cx="27" cy="50" r="1" fill="rgba(0,240,255,0.5)" />
                    {/* Glow */}
                    <circle cx="20" cy="8" r="3" fill="rgba(0,200,255,0.15)" />
                  </svg>
                </div>
              </div>

              {/* Progress bars */}
              <div className="space-y-2.5 my-2">
                <div className="space-y-1">
                  <div className="flex justify-between text-[7px] sm:text-[8px] text-cyan-400/60" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                    <span className="tracking-wider">Autonomy level</span>
                    <span style={{ fontFamily: 'Share Tech Mono, monospace' }}>{SINGULARITY_DATA.robotics.autonomyLevel}</span>
                  </div>
                  <div className="w-full hud-progress h-1.5 rounded-full">
                    <div className="hud-progress-bar h-full rounded-full" style={{ width: `${(SINGULARITY_DATA.robotics.autonomyLevel / 5) * 100}%` }} />
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[7px] sm:text-[8px] text-cyan-400/60" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                    <span className="tracking-wider">Cost</span>
                    <span style={{ fontFamily: 'Share Tech Mono, monospace' }}>${SINGULARITY_DATA.robotics.costPerUnit.toLocaleString()}</span>
                  </div>
                  <div className="w-full hud-progress h-1.5 rounded-full">
                    <div className="hud-progress-bar h-full rounded-full" style={{ width: `${Math.min(100, (1 - SINGULARITY_DATA.robotics.costPerUnit / 50000) * 100)}%` }} />
                  </div>
                </div>
              </div>

              {/* Systems list */}
              <div className="text-[7px] sm:text-[8px] text-cyan-500/30 border-t border-cyan-500/10 pt-2 leading-relaxed" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
                {">"} SYSTEMS: {SINGULARITY_DATA.robotics.keyPlayers.join(" / ")}
              </div>
            </div>
          </div>

          {/* Fusion Panel — with tokamak visualization */}
          <div 
            onClick={() => { setModalType('fusion'); playModalOpenSound(); }}
            onMouseEnter={playHoverSound}
            className="flex-1 min-h-[220px] sm:min-h-[240px] lg:min-h-0 hud-panel p-3 sm:p-4 flex flex-col hover:border-cyan-400/40 transition-all duration-500 lg:hover:scale-[1.01] group cursor-pointer relative"
          >
            <div className="hud-panel-corners absolute inset-0 pointer-events-none" />
            <div className="flex items-center gap-2 mb-2 text-cyan-400/70 border-b border-cyan-500/15 pb-2">
              <Atom size={13} className="sm:w-4 sm:h-4" />
              <span className="text-[9px] sm:text-[10px] tracking-[0.2em] font-bold" style={{ fontFamily: 'Orbitron, sans-serif' }}>NUCLEAR FUSION</span>
            </div>
            <div className="flex-1 flex flex-col justify-between">
              {/* Q-factor + Investment */}
              <div className="flex justify-between items-start mb-2">
                <div>
                  <div className="text-[7px] text-cyan-500/50 tracking-wider" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Q-FACTOR</div>
                  <div className="text-lg sm:text-xl text-white font-bold" style={{ fontFamily: 'Share Tech Mono, monospace' }}>{SINGULARITY_DATA.nuclear.fusionQ}</div>
                </div>
                <div className="text-right">
                  <div className="text-[7px] text-cyan-500/50 tracking-wider" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>SMR PROJECTS</div>
                  <div className="text-lg sm:text-xl text-white font-bold" style={{ fontFamily: 'Share Tech Mono, monospace' }}>{SINGULARITY_DATA.nuclear.smrProjects}</div>
                </div>
              </div>

              {/* Tokamak visualization */}
              <div className="flex-1 relative flex items-center justify-center my-2">
                <FusionReactor />
              </div>

              {/* Bottom metrics row */}
              <div className="grid grid-cols-3 gap-2 border-t border-cyan-500/10 pt-2">
                <div className="text-center">
                  <div className="text-[6px] sm:text-[7px] text-cyan-500/45 tracking-wider" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Q-factor</div>
                  <div className="text-xs sm:text-sm text-white font-bold" style={{ fontFamily: 'Share Tech Mono, monospace' }}>{SINGULARITY_DATA.nuclear.fusionQ}</div>
                </div>
                <div className="text-center">
                  <div className="text-[6px] sm:text-[7px] text-cyan-500/45 tracking-wider" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Plasma record time</div>
                  <div className="text-xs sm:text-sm text-white font-bold" style={{ fontFamily: 'Share Tech Mono, monospace' }}>{SINGULARITY_DATA.nuclear.plasmaTime}s</div>
                </div>
                <div className="text-center">
                  <div className="text-[6px] sm:text-[7px] text-cyan-500/45 tracking-wider" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>SMR projects</div>
                  <div className="text-xs sm:text-sm text-white font-bold" style={{ fontFamily: 'Share Tech Mono, monospace' }}>{SINGULARITY_DATA.nuclear.smrProjects}</div>
                </div>
              </div>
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
