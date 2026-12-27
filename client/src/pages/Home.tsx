import { lazy, Suspense, useEffect, useRef, useState, useMemo } from "react";
import { Link } from "wouter";

import { NewsFeed } from "@/components/NewsFeed";
import { SINGULARITY_DATA } from "@/lib/data";
import { useAudioEngine } from "@/hooks/useAudioEngine";
import {
  Volume2,
  VolumeX,
  Cpu,
  Atom,
  Brain,
  Bot,
  Activity,
  SlidersHorizontal,
} from "lucide-react";
import { BreakthroughToast } from "@/components/BreakthroughToast";
import { AudioEngineProvider } from "@/components/AudioEngineProvider";
import type { VoiceControlHandle } from "@/components/VoiceControl";
import { AccountButton } from "@/components/AccountButton";
import { UpdateStatus } from "@/components/UpdateStatus";
import { IndexSummary } from "@/components/IndexSummary";
import { useSRIInputs } from "@/hooks/useSRIInputs";
import { useMountAfterFirstOpen } from "@/hooks/useMountAfterFirstOpen";
import { useSession } from "@/hooks/useSession";
import {
  oneOf,
  STORAGE_KEYS,
  usePersistentState,
} from "@/hooks/usePersistentState";
import {
  getSingularityEstimate,
  SCENARIO_LIST,
  type ScenarioType,
} from "@shared/sri";
import { ScenarioSwitcher } from "@/components/ScenarioSwitcher";
import { CountdownTimer } from "@/components/CountdownTimer";

// Lazy-loaded heavy components (split into separate chunks)
const AIRadarChart = lazy(() =>
  import("@/components/AIRadarChart").then(m => ({ default: m.AIRadarChart }))
);
const ComputeChart = lazy(() =>
  import("@/components/ComputeChart").then(m => ({ default: m.ComputeChart }))
);
const QuantumProcessor = lazy(() =>
  import("@/components/QuantumProcessor").then(m => ({
    default: m.QuantumProcessor,
  }))
);
const AudioVisualizer = lazy(() =>
  import("@/components/AudioVisualizer").then(m => ({
    default: m.AudioVisualizer,
  }))
);
const DetailModal = lazy(() =>
  import("@/components/DetailModal").then(m => ({ default: m.DetailModal }))
);
const VoiceControl = lazy(() =>
  import("@/components/VoiceControl").then(m => ({ default: m.VoiceControl }))
);
const SRITrendModal = lazy(() =>
  import("@/components/SRITrendModal").then(m => ({ default: m.SRITrendModal }))
);
const OwnerPanel = lazy(() =>
  import("@/components/OwnerPanel").then(m => ({ default: m.OwnerPanel }))
);

// Tiny fallback for lazy panels
const PanelSkeleton = () => (
  <div className="w-full h-full flex items-center justify-center opacity-20">
    <div className="w-8 h-8 rounded-full border border-cyan-500/40 animate-pulse" />
  </div>
);

/** The dashboard, with one audio engine shared by everything on it. */
export default function Home() {
  return (
    <AudioEngineProvider>
      <Dashboard />
    </AudioEngineProvider>
  );
}

function Dashboard() {
  const assistantRef = useRef<VoiceControlHandle>(null);
  const {
    initAudio,
    musicVolume,
    setMusicVolume,
    playHoverSound,
    playClickSound,
    playSystemVoice,
    playModalOpenSound,
    playModalCloseSound,
    toggleMute,
    isMuted,
    isInitialized,
  } = useAudioEngine();
  const [modalType, setModalType] = useState<
    "ai" | "compute" | "robotics" | "fusion" | null
  >(null);
  const [showTrend, setShowTrend] = useState(false);
  const [showOwner, setShowOwner] = useState(false);
  const [activeScenario, setActiveScenario] = usePersistentState<ScenarioType>(
    STORAGE_KEYS.scenario,
    "base",
    oneOf(SCENARIO_LIST)
  );
  // Ingested values and recorded history where available, compiled-in
  // hand-verified numbers and the reconstruction elsewhere.
  const inputs = useSRIInputs();
  const estimate = useMemo(
    () => getSingularityEstimate(activeScenario, new Date(), inputs),
    [activeScenario, inputs]
  );
  // Keep each modal's chunk off the critical path until it is first opened.
  const detailMounted = useMountAfterFirstOpen(modalType !== null);
  const ownerMounted = useMountAfterFirstOpen(showOwner);

  // Owner-only controls. The server enforces the same rule on every mutation
  // the panel can reach; this query only decides whether to draw the button,
  // so a visitor never downloads the panel's chunk.
  const { isOwner } = useSession();

  // The active scenario's projection, including its uncertainty range. Passed
  // to the countdown so the clock and the headline cannot disagree.
  const activeEstimate =
    estimate.allScenarios.find(s => s.scenario.type === activeScenario) ??
    estimate.allScenarios[0];

  useEffect(() => {
    if (isInitialized && !isMuted) {
      playSystemVoice();
    }
  }, [isInitialized, isMuted, playSystemVoice]);

  return (
    <div
      className="min-h-[100dvh] lg:h-[100dvh] w-full max-w-[100dvw] flex flex-col bg-[#030810] text-cyan-500 selection:bg-cyan-500/30 overflow-x-hidden"
      onClick={!isInitialized ? initAudio : undefined}
    >
      {/* SEO: visually hidden H2 for crawlers */}
      <h2 className="sr-only">
        Real-Time AI &amp; Technology Progress Toward Singularity
      </h2>

      {/* === GLOBAL BACKGROUND LAYERS === */}
      <div className="fixed inset-0 hud-grid pointer-events-none z-0" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(3,8,16,0.4)_50%,rgba(3,8,16,0.95)_100%)] pointer-events-none z-0" />
      <div className="fixed inset-0 hud-scanlines z-0" />
      <div className="fixed top-1/4 left-1/4 w-96 h-96 bg-cyan-500/3 rounded-full blur-3xl pointer-events-none z-0" />
      <div className="fixed bottom-1/4 right-1/4 w-64 h-64 bg-blue-500/3 rounded-full blur-3xl pointer-events-none z-0" />

      {/*
        === HEADER ===

        Two tiers below `lg`, one above. The three groups (brand, index,
        controls) each assumed desktop room; at 320px they collided — the
        wordmark wrapped into the index figure and the band wrapped onto three
        lines. Below `lg` the index gets its own full-width row instead.
      */}
      <header
        className="flex-none border-b border-cyan-500/15 bg-[#030810]/90 backdrop-blur-md relative z-20"
        style={{ boxShadow: "0 1px 20px rgba(0, 240, 255, 0.03)" }}
      >
        <div className="flex items-center justify-between gap-2 px-3 sm:px-4 lg:px-6 py-2">
          {/* Logo */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div
              className="w-7 h-7 sm:w-8 sm:h-8 flex-shrink-0 border border-cyan-500/40 rounded-full hidden min-[380px]:flex items-center justify-center animate-[spin_10s_linear_infinite] relative"
              style={{ filter: "drop-shadow(0 0 4px rgba(0, 240, 255, 0.3))" }}
            >
              <div className="w-4 h-4 sm:w-5 sm:h-5 border border-cyan-400/50 rounded-full animate-[spin_3s_linear_infinite_reverse]" />
              <div className="absolute inset-0 rounded-full bg-cyan-500/5 blur-sm" />
            </div>
            {/* The emblem yields to the wordmark on the narrowest phones.
                Wraps to two lines below `sm` and only there. The brand box
                shrinks to share the row, but a nowrap heading keeps its full
                intrinsic width and spills out of that box — which is how the
                wordmark ended up drawn over the voice controls at 320px. */}
            <h1
              className="text-[10px] leading-[1.2] sm:text-lg lg:text-xl font-bold text-white tracking-[0.08em] sm:tracking-[0.2em] hud-text-glow sm:whitespace-nowrap"
              style={{ fontFamily: "Orbitron, sans-serif" }}
            >
              SINGULARITY <span className="text-cyan-400">INDEX</span>
            </h1>
          </div>

          {/* Index — centre column on wide screens only; see the mobile row
              below. Clicking opens the trend chart, breakdown and methodology,
              since the figure is where "where does this come from?" is asked. */}
          <IndexSummary
            className="hidden lg:flex"
            layout="stacked"
            scenario={activeScenario}
            sri={estimate.sri}
            uncertainty={estimate.uncertainty}
            dataQuality={estimate.dataQuality}
            onOpen={() => {
              playClickSound();
              setShowTrend(true);
            }}
            onHover={playHoverSound}
          />

          {/* Right controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            <Suspense fallback={null}>
              <VoiceControl ref={assistantRef} />
            </Suspense>

            <div className="hidden md:flex items-center gap-1.5">
              <div className="w-20 h-4">
                <Suspense fallback={null}>
                  <AudioVisualizer />
                </Suspense>
              </div>
            </div>

            <UpdateStatus />

            {/* Owner-only. The Settings button that used to sit here did
                nothing — it had no onClick — and was removed; this is the
                control it was always implying. */}
            {isOwner && (
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setShowOwner(true);
                }}
                onMouseEnter={playHoverSound}
                title="Owner control"
                aria-label="Owner control"
                className="p-1.5 border border-cyan-500/25 text-cyan-400/70 hover:border-cyan-400/60 hover:text-cyan-300 hover:bg-cyan-500/5 transition-colors flex-shrink-0"
              >
                <SlidersHorizontal size={13} />
              </button>
            )}

            {/* Volume slider + mute button group */}
            <div className="flex items-center gap-1">
              {!isMuted && (
                <div className="hidden sm:flex items-center w-16 lg:w-20 relative group/vol">
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={Math.round(musicVolume * 100)}
                    onChange={e => {
                      e.stopPropagation();
                      setMusicVolume(Number(e.target.value) / 100);
                    }}
                    className="volume-slider w-full h-1 appearance-none cursor-pointer"
                    title={`Volume: ${Math.round(musicVolume * 100)}%`}
                    onClick={e => e.stopPropagation()}
                  />
                </div>
              )}
              <button
                onClick={e => {
                  e.stopPropagation();
                  toggleMute();
                  playClickSound();
                }}
                className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center hover:bg-cyan-500/10 rounded-full transition-colors border border-cyan-500/20 hover:border-cyan-400/40"
                title={isMuted ? "Включить звук" : "Выключить звук"}
              >
                {isMuted ? (
                  <VolumeX size={14} className="text-cyan-500/60" />
                ) : (
                  <Volume2 size={14} className="text-cyan-400/80" />
                )}
              </button>
            </div>

            <Link
              href="/pricing"
              className="hidden lg:flex h-9 items-center rounded-full border border-cyan-500/20 px-3 text-[10px] tracking-wider text-cyan-400/80 transition-colors hover:border-cyan-400/40 hover:bg-cyan-500/10"
            >
              PRICING
            </Link>

            <AccountButton />
          </div>
        </div>

        {/* Index — its own row below `lg`, where the top row has no room. */}
        <IndexSummary
          className="lg:hidden border-t border-cyan-500/10"
          layout="inline"
          scenario={activeScenario}
          sri={estimate.sri}
          uncertainty={estimate.uncertainty}
          dataQuality={estimate.dataQuality}
          onOpen={() => {
            playClickSound();
            setShowTrend(true);
          }}
          onHover={playHoverSound}
        />
      </header>

      {/* === MAIN CONTENT === */}
      <main className="flex-none lg:flex-1 min-h-0 p-2 sm:p-3 lg:p-4 grid grid-cols-1 lg:grid-cols-4 min-w-0 gap-2 sm:gap-3 lg:gap-4 relative z-10 overflow-visible lg:overflow-hidden">
        {/* LEFT COLUMN: AI Radar + Compute Chart */}
        <div className="flex flex-col min-w-0 gap-2 sm:gap-3 lg:gap-4 h-auto lg:h-full order-2 lg:order-1">
          {/* AI Panel */}
          <div
            onClick={() => {
              setModalType("ai");
              playModalOpenSound();
            }}
            onMouseEnter={playHoverSound}
            className="flex-1 min-h-[200px] sm:min-h-[220px] lg:min-h-0 hud-panel p-3 sm:p-4 flex flex-col hover:border-cyan-400/40 transition-all duration-500 lg:hover:scale-[1.01] group cursor-pointer relative"
          >
            <div className="hud-panel-corners absolute inset-0 pointer-events-none" />
            <div className="flex items-center gap-2 mb-2 text-cyan-400/70 border-b border-cyan-500/15 pb-2">
              <Brain size={13} className="sm:w-4 sm:h-4" />
              <span
                className="text-[9px] sm:text-[10px] tracking-[0.2em] font-bold"
                style={{ fontFamily: "Orbitron, sans-serif" }}
              >
                ARTIFICIAL INTELLIGENCE
              </span>
            </div>
            <div className="flex-1 relative">
              <Suspense fallback={<PanelSkeleton />}>
                <AIRadarChart />
              </Suspense>
            </div>
          </div>

          {/* Compute Panel */}
          <div
            onClick={() => {
              setModalType("compute");
              playModalOpenSound();
            }}
            onMouseEnter={playHoverSound}
            className="flex-1 min-h-[250px] sm:min-h-[270px] lg:min-h-0 hud-panel p-3 sm:p-4 flex flex-col hover:border-cyan-400/40 transition-all duration-500 lg:hover:scale-[1.01] group cursor-pointer relative overflow-hidden"
          >
            <div className="hud-panel-corners absolute inset-0 pointer-events-none" />
            {/* Subtle dot grid background */}
            <div
              className="absolute inset-0 opacity-[0.015] pointer-events-none"
              style={{
                backgroundImage:
                  "radial-gradient(circle, rgba(0,240,255,1) 0.5px, transparent 0.5px)",
                backgroundSize: "12px 12px",
              }}
            />
            <div className="flex items-center gap-2 mb-2 text-cyan-400/70 border-b border-cyan-500/15 pb-2 relative z-10">
              <Cpu size={13} className="sm:w-4 sm:h-4" />
              <span
                className="text-[9px] sm:text-[10px] tracking-[0.2em] font-bold"
                style={{ fontFamily: "Orbitron, sans-serif" }}
              >
                COMPUTE & QUANTUM
              </span>
              <div className="ml-auto flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-cyan-400/80 animate-pulse" />
                <span
                  className="text-[7px] text-cyan-400/60"
                  style={{ fontFamily: "Share Tech Mono, monospace" }}
                >
                  ONLINE
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-2 flex-1 relative z-10 justify-evenly">
              <div className="relative">
                <Suspense fallback={<PanelSkeleton />}>
                  <ComputeChart />
                </Suspense>
              </div>
              <div className="relative border-t border-cyan-500/10 pt-2">
                <Suspense fallback={<PanelSkeleton />}>
                  <QuantumProcessor />
                </Suspense>
              </div>
            </div>
          </div>
        </div>

        {/* Center Column: The Core (Double Width) */}
        <div className="lg:col-span-2 flex min-w-0 flex-col gap-3 sm:gap-4 lg:gap-6 h-auto lg:h-full relative order-1 lg:order-2">
          {/* 3D Core Visualization */}
          <div className="flex-[2] relative min-h-[250px] sm:min-h-[300px] lg:min-h-0 rounded-lg border border-cyan-500/10 bg-transparent lg:overflow-hidden">
            {/*
              On large screens this panel has a fixed height, so the countdown
              is centred with an absolute overlay. Below `lg` it must stay in
              normal flow: the overlay was absolute at every breakpoint, and
              since the timer alone fills a phone's width, the scenario switcher
              overflowed the 250px container and was clipped away entirely —
              scenario selection was unreachable on mobile.
            */}
            <div className="lg:absolute lg:inset-0 flex flex-col items-center justify-center py-3 lg:py-0 lg:pointer-events-none">
              <div className="px-2 sm:px-8 py-2 pointer-events-auto flex min-w-0 flex-col items-center gap-2 w-full max-w-[420px]">
                <CountdownTimer
                  estimate={activeEstimate}
                  onAsk={() => assistantRef.current?.toggle()}
                />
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
            <div
              className="px-3 sm:px-4 py-2 border-b border-cyan-500/15 flex items-center justify-between"
              style={{
                background:
                  "linear-gradient(180deg, rgba(0, 240, 255, 0.03), transparent)",
              }}
            >
              <div className="flex items-center gap-2 text-cyan-400/70">
                <Activity size={13} />
                <span
                  className="text-[8px] sm:text-[9px] tracking-[0.2em] font-bold"
                  style={{ fontFamily: "Orbitron, sans-serif" }}
                >
                  GLOBAL INTELLIGENCE FEED
                </span>
              </div>
              <div className="flex gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-red-500/80 animate-pulse" />
                <div
                  className="w-1.5 h-1.5 rounded-full bg-yellow-500/80 animate-pulse"
                  style={{ animationDelay: "0.1s" }}
                />
                <div
                  className="w-1.5 h-1.5 rounded-full bg-green-500/80 animate-pulse"
                  style={{ animationDelay: "0.2s" }}
                />
              </div>
            </div>
            <div className="flex-1 relative overflow-hidden">
              <NewsFeed />
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Robotics & Fusion */}
        <div className="flex min-w-0 flex-col gap-2 sm:gap-3 lg:gap-4 h-auto lg:h-full order-3 lg:order-3">
          {/* Robotics Panel — HUD Blueprint Style */}
          <div
            onClick={() => {
              setModalType("robotics");
              playModalOpenSound();
            }}
            onMouseEnter={playHoverSound}
            className="flex-1 min-h-[220px] sm:min-h-[240px] lg:min-h-0 hud-panel p-3 sm:p-4 flex flex-col hover:border-cyan-400/40 transition-all duration-500 lg:hover:scale-[1.01] group cursor-pointer relative overflow-hidden"
          >
            <div className="hud-panel-corners absolute inset-0 pointer-events-none" />
            {/* Subtle blueprint grid background */}
            <div
              className="absolute inset-0 opacity-[0.03] pointer-events-none"
              style={{
                backgroundImage:
                  "linear-gradient(rgba(0,240,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,1) 1px, transparent 1px)",
                backgroundSize: "20px 20px",
              }}
            />

            <div className="flex items-center gap-2 mb-2 text-cyan-400/70 border-b border-cyan-500/15 pb-2 relative z-10">
              <Bot size={13} className="sm:w-4 sm:h-4" />
              <span
                className="text-[9px] sm:text-[10px] tracking-[0.2em] font-bold"
                style={{ fontFamily: "Orbitron, sans-serif" }}
              >
                ROBOTICS & AUTOMATION
              </span>
              <div className="ml-auto flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-green-400/80 animate-pulse" />
                <span
                  className="text-[7px] text-green-400/60"
                  style={{ fontFamily: "Share Tech Mono, monospace" }}
                >
                  ACTIVE
                </span>
              </div>
            </div>

            <div className="flex-1 flex flex-col justify-between relative z-10">
              {/* Top row: Main stat + HUD Robot Blueprint */}
              <div className="flex justify-between items-start gap-2">
                <div className="flex-1">
                  <div
                    className="text-2xl sm:text-3xl font-bold text-white tracking-tighter hud-text-glow-subtle"
                    style={{ fontFamily: "Orbitron, sans-serif" }}
                  >
                    {SINGULARITY_DATA.robotics.humanoidsProduced.toLocaleString()}
                  </div>
                  <div
                    title="Counterpoint Research; see the SRI methodology for the source"
                    className="text-[7px] sm:text-[8px] text-cyan-500/40 tracking-[0.2em] mt-0.5"
                    style={{ fontFamily: "Space Grotesk, sans-serif" }}
                  >
                    UNITS SHIPPED SINCE 2025
                  </div>

                  {/* Mini production growth sparkline */}
                  <div className="mt-2 flex items-end gap-[2px] h-6">
                    {[50, 200, 1500, 8000, 25000, 54000].map((v, i) => (
                      <div
                        key={i}
                        className="flex-1 rounded-t-sm transition-all"
                        style={{
                          height: `${Math.max(3, (v / 54000) * 100)}%`,
                          background:
                            i === 5
                              ? "linear-gradient(180deg, rgba(0,240,255,0.8), rgba(0,240,255,0.3))"
                              : "rgba(0,240,255,0.15)",
                          boxShadow:
                            i === 5 ? "0 0 6px rgba(0,240,255,0.4)" : "none",
                        }}
                      />
                    ))}
                  </div>
                  <div
                    className="flex justify-between text-[6px] text-cyan-500/25 mt-0.5"
                    style={{ fontFamily: "Share Tech Mono, monospace" }}
                  >
                    <span>'21</span>
                    <span>'26</span>
                  </div>
                </div>

                {/* HUD Robot Blueprint — detailed technical drawing */}
                <div className="relative w-16 h-24 sm:w-20 sm:h-28 flex-shrink-0">
                  <svg
                    viewBox="0 0 60 90"
                    className="w-full h-full"
                    fill="none"
                  >
                    {/* Head — visor style */}
                    <rect
                      x="20"
                      y="2"
                      width="20"
                      height="14"
                      rx="3"
                      stroke="rgba(0,240,255,0.5)"
                      strokeWidth="0.8"
                      fill="rgba(0,240,255,0.03)"
                    />
                    <line
                      x1="22"
                      y1="8"
                      x2="38"
                      y2="8"
                      stroke="rgba(0,240,255,0.6)"
                      strokeWidth="0.6"
                    />
                    <circle cx="26" cy="8" r="1.5" fill="rgba(0,240,255,0.5)" />
                    <circle cx="34" cy="8" r="1.5" fill="rgba(0,240,255,0.5)" />
                    {/* Neck */}
                    <line
                      x1="30"
                      y1="16"
                      x2="30"
                      y2="20"
                      stroke="rgba(0,240,255,0.4)"
                      strokeWidth="0.8"
                    />
                    {/* Torso — armored plates */}
                    <path
                      d="M18 20 L42 20 L44 45 L16 45 Z"
                      stroke="rgba(0,240,255,0.45)"
                      strokeWidth="0.8"
                      fill="rgba(0,240,255,0.02)"
                    />
                    <line
                      x1="30"
                      y1="20"
                      x2="30"
                      y2="45"
                      stroke="rgba(0,240,255,0.15)"
                      strokeWidth="0.5"
                      strokeDasharray="2 2"
                    />
                    {/* Arc reactor core */}
                    <circle
                      cx="30"
                      cy="30"
                      r="4"
                      stroke="rgba(0,240,255,0.6)"
                      strokeWidth="0.6"
                      fill="rgba(0,240,255,0.08)"
                    />
                    <circle cx="30" cy="30" r="2" fill="rgba(0,240,255,0.3)">
                      <animate
                        attributeName="opacity"
                        values="0.3;0.7;0.3"
                        dur="2s"
                        repeatCount="indefinite"
                      />
                    </circle>
                    {/* Arms — articulated */}
                    <path
                      d="M18 22 L8 32 L6 42"
                      stroke="rgba(0,240,255,0.4)"
                      strokeWidth="0.8"
                      fill="none"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M42 22 L52 32 L54 42"
                      stroke="rgba(0,240,255,0.4)"
                      strokeWidth="0.8"
                      fill="none"
                      strokeLinejoin="round"
                    />
                    {/* Arm joints */}
                    <circle
                      cx="8"
                      cy="32"
                      r="1.5"
                      stroke="rgba(0,240,255,0.5)"
                      strokeWidth="0.5"
                      fill="rgba(0,240,255,0.1)"
                    />
                    <circle
                      cx="52"
                      cy="32"
                      r="1.5"
                      stroke="rgba(0,240,255,0.5)"
                      strokeWidth="0.5"
                      fill="rgba(0,240,255,0.1)"
                    />
                    {/* Hands */}
                    <circle
                      cx="6"
                      cy="42"
                      r="2"
                      stroke="rgba(0,240,255,0.3)"
                      strokeWidth="0.5"
                      fill="rgba(0,240,255,0.05)"
                    />
                    <circle
                      cx="54"
                      cy="42"
                      r="2"
                      stroke="rgba(0,240,255,0.3)"
                      strokeWidth="0.5"
                      fill="rgba(0,240,255,0.05)"
                    />
                    {/* Legs — mechanical */}
                    <path
                      d="M22 45 L20 62 L18 75"
                      stroke="rgba(0,240,255,0.4)"
                      strokeWidth="0.8"
                      fill="none"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M38 45 L40 62 L42 75"
                      stroke="rgba(0,240,255,0.4)"
                      strokeWidth="0.8"
                      fill="none"
                      strokeLinejoin="round"
                    />
                    {/* Knee joints */}
                    <circle
                      cx="20"
                      cy="62"
                      r="1.5"
                      stroke="rgba(0,240,255,0.5)"
                      strokeWidth="0.5"
                      fill="rgba(0,240,255,0.1)"
                    />
                    <circle
                      cx="40"
                      cy="62"
                      r="1.5"
                      stroke="rgba(0,240,255,0.5)"
                      strokeWidth="0.5"
                      fill="rgba(0,240,255,0.1)"
                    />
                    {/* Feet */}
                    <rect
                      x="14"
                      y="74"
                      width="8"
                      height="3"
                      rx="1"
                      stroke="rgba(0,240,255,0.3)"
                      strokeWidth="0.5"
                      fill="rgba(0,240,255,0.05)"
                    />
                    <rect
                      x="38"
                      y="74"
                      width="8"
                      height="3"
                      rx="1"
                      stroke="rgba(0,240,255,0.3)"
                      strokeWidth="0.5"
                      fill="rgba(0,240,255,0.05)"
                    />
                    {/* Technical annotations — dimension lines */}
                    <line
                      x1="2"
                      y1="2"
                      x2="2"
                      y2="77"
                      stroke="rgba(0,240,255,0.15)"
                      strokeWidth="0.3"
                      strokeDasharray="1 2"
                    />
                    <line
                      x1="1"
                      y1="2"
                      x2="3"
                      y2="2"
                      stroke="rgba(0,240,255,0.2)"
                      strokeWidth="0.3"
                    />
                    <line
                      x1="1"
                      y1="77"
                      x2="3"
                      y2="77"
                      stroke="rgba(0,240,255,0.2)"
                      strokeWidth="0.3"
                    />
                    {/* Scanning line animation */}
                    <line
                      x1="5"
                      y1="0"
                      x2="55"
                      y2="0"
                      stroke="rgba(0,240,255,0.4)"
                      strokeWidth="0.5"
                    >
                      <animateTransform
                        attributeName="transform"
                        type="translate"
                        values="0,0;0,85;0,0"
                        dur="4s"
                        repeatCount="indefinite"
                      />
                      <animate
                        attributeName="opacity"
                        values="0.6;0.1;0.6"
                        dur="4s"
                        repeatCount="indefinite"
                      />
                    </line>
                  </svg>
                </div>
              </div>

              {/* Metrics grid — 3 columns */}
              <div className="grid grid-cols-3 gap-1.5 my-2">
                <div
                  className="text-center p-1.5 rounded"
                  style={{
                    background: "rgba(0,240,255,0.03)",
                    border: "1px solid rgba(0,240,255,0.08)",
                  }}
                >
                  <div
                    className="text-sm sm:text-base font-bold text-white"
                    style={{ fontFamily: "Share Tech Mono, monospace" }}
                  >
                    {SINGULARITY_DATA.robotics.autonomyLevel}
                  </div>
                  <div
                    className="text-[6px] text-cyan-500/40 tracking-wider"
                    style={{ fontFamily: "Space Grotesk, sans-serif" }}
                  >
                    AUTONOMY
                  </div>
                  <div
                    className="w-full h-0.5 mt-1 rounded-full"
                    style={{ background: "rgba(0,240,255,0.1)" }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${(SINGULARITY_DATA.robotics.autonomyLevel / 5) * 100}%`,
                        background:
                          "linear-gradient(90deg, rgba(0,255,136,0.6), rgba(0,240,255,0.8))",
                        boxShadow: "0 0 4px rgba(0,240,255,0.4)",
                      }}
                    />
                  </div>
                </div>
                <div
                  className="text-center p-1.5 rounded"
                  style={{
                    background: "rgba(0,240,255,0.03)",
                    border: "1px solid rgba(0,240,255,0.08)",
                  }}
                >
                  <div
                    className="text-sm sm:text-base font-bold text-white"
                    style={{ fontFamily: "Share Tech Mono, monospace" }}
                  >
                    ${(SINGULARITY_DATA.robotics.costPerUnit / 1000).toFixed(1)}
                    K
                  </div>
                  <div
                    className="text-[6px] text-cyan-500/40 tracking-wider"
                    style={{ fontFamily: "Space Grotesk, sans-serif" }}
                  >
                    UNIT COST
                  </div>
                  <div
                    className="w-full h-0.5 mt-1 rounded-full"
                    style={{ background: "rgba(0,240,255,0.1)" }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, (1 - SINGULARITY_DATA.robotics.costPerUnit / 50000) * 100)}%`,
                        background:
                          "linear-gradient(90deg, rgba(255,191,0,0.6), rgba(0,240,255,0.8))",
                        boxShadow: "0 0 4px rgba(0,240,255,0.4)",
                      }}
                    />
                  </div>
                </div>
                <div
                  className="text-center p-1.5 rounded"
                  style={{
                    background: "rgba(0,240,255,0.03)",
                    border: "1px solid rgba(0,240,255,0.08)",
                  }}
                >
                  <div
                    className="text-sm sm:text-base font-bold text-white"
                    style={{ fontFamily: "Share Tech Mono, monospace" }}
                  >
                    3B
                  </div>
                  <div
                    className="text-[6px] text-cyan-500/40 tracking-wider"
                    style={{ fontFamily: "Space Grotesk, sans-serif" }}
                  >
                    2060 FCST
                  </div>
                  <div
                    className="w-full h-0.5 mt-1 rounded-full"
                    style={{ background: "rgba(0,240,255,0.1)" }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: "1.8%",
                        background:
                          "linear-gradient(90deg, rgba(0,240,255,0.4), rgba(0,240,255,0.6))",
                        boxShadow: "0 0 4px rgba(0,240,255,0.3)",
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Key players ticker */}
              <div className="border-t border-cyan-500/10 pt-1.5 overflow-hidden">
                <div className="flex items-center gap-2">
                  <span
                    className="text-[7px] text-cyan-500/30 flex-shrink-0"
                    style={{ fontFamily: "Share Tech Mono, monospace" }}
                  >
                    {">"} SYS:
                  </span>
                  {/*
                    Wraps rather than clipping. The row was a nowrap flex line
                    inside a narrower box: the items shrank below their content
                    but the text did not, so "Boston Dynamics" was drawn
                    underneath "Tesla" on a phone and the tail was cut off.
                    `flex-shrink-0` keeps each name intact, `flex-wrap` gives
                    the overflow somewhere to go — a nested scroll would be the
                    alternative, but the whole panel is a click target.
                  */}
                  <div className="flex-1 min-w-0">
                    <div
                      className="flex flex-wrap gap-x-3 gap-y-1 text-[7px] text-cyan-500/40"
                      style={{ fontFamily: "Share Tech Mono, monospace" }}
                    >
                      {SINGULARITY_DATA.robotics.keyPlayers.map((p, i) => (
                        <span
                          key={i}
                          className="flex items-center gap-1 flex-shrink-0 whitespace-nowrap"
                        >
                          <span className="w-1 h-1 rounded-full bg-cyan-500/30" />
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Fusion Panel — Tokamak + ITER Progress */}
          <div
            onClick={() => {
              setModalType("fusion");
              playModalOpenSound();
            }}
            onMouseEnter={playHoverSound}
            className="flex-1 min-h-[220px] sm:min-h-[240px] lg:min-h-0 hud-panel p-3 sm:p-4 flex flex-col hover:border-cyan-400/40 transition-all duration-500 lg:hover:scale-[1.01] group cursor-pointer relative overflow-hidden"
          >
            <div className="hud-panel-corners absolute inset-0 pointer-events-none" />
            {/* Radial energy glow background */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  "radial-gradient(ellipse at 50% 60%, rgba(0,240,255,0.04) 0%, transparent 70%)",
              }}
            />

            <div className="flex items-center gap-2 mb-2 text-cyan-400/70 border-b border-cyan-500/15 pb-2 relative z-10">
              <Atom size={13} className="sm:w-4 sm:h-4" />
              <span
                className="text-[9px] sm:text-[10px] tracking-[0.2em] font-bold"
                style={{ fontFamily: "Orbitron, sans-serif" }}
              >
                NUCLEAR FUSION
              </span>
              <div className="ml-auto flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-400/80 animate-pulse" />
                <span
                  className="text-[7px] text-amber-400/60"
                  style={{ fontFamily: "Share Tech Mono, monospace" }}
                  title="Experimental gain, WEST plasma duration, and ITER assembly are distinct metrics"
                >
                  MULTI-SOURCE
                </span>
              </div>
            </div>

            <div className="flex-1 flex flex-col justify-between relative z-10">
              {/* Top: Compact reactor + Q-factor */}
              <div className="flex items-start gap-3">
                {/* Mini Tokamak reactor */}
                <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0">
                  {/* Outer ring */}
                  <div className="absolute inset-0 rounded-full border border-cyan-500/25 animate-[spin_12s_linear_infinite]" />
                  {/* Inner ring */}
                  <div className="absolute inset-1.5 rounded-full border border-cyan-400/15 border-t-cyan-400/40 animate-[spin_7s_linear_infinite_reverse]" />
                  {/* Plasma core */}
                  <div
                    className="absolute inset-4 sm:inset-5 rounded-full flex items-center justify-center"
                    style={{
                      background:
                        "radial-gradient(circle, rgba(0,240,255,0.9) 0%, rgba(0,191,255,0.6) 50%, transparent 100%)",
                      boxShadow:
                        "0 0 20px rgba(0,240,255,0.4), 0 0 40px rgba(0,191,255,0.15)",
                      animation: "pulse-ring 3s ease-in-out infinite",
                    }}
                  >
                    <span
                      className="text-white font-bold text-[10px] sm:text-xs"
                      style={{
                        fontFamily: "Orbitron, sans-serif",
                        textShadow: "0 0 8px rgba(255,255,255,0.8)",
                      }}
                    >
                      Q
                    </span>
                  </div>
                </div>

                {/* Key metrics */}
                <div className="flex-1">
                  <div className="flex items-baseline gap-1">
                    <span
                      className="text-2xl sm:text-3xl font-bold text-white hud-text-glow-subtle"
                      style={{ fontFamily: "Orbitron, sans-serif" }}
                    >
                      {SINGULARITY_DATA.nuclear.fusionQ}
                    </span>
                    <span
                      className="text-[8px] text-cyan-500/40"
                      style={{ fontFamily: "Space Grotesk, sans-serif" }}
                    >
                      TARGET GAIN
                    </span>
                  </div>
                  {/* Experimental target-gain context; not a commercial power-plant threshold */}
                  <div className="mt-1.5 space-y-0.5">
                    <div
                      className="flex justify-between text-[6px] text-cyan-500/35"
                      style={{ fontFamily: "Share Tech Mono, monospace" }}
                    >
                      <span>Q=1 target ignition</span>
                      <span>Q=10 target gain</span>
                    </div>
                    <div
                      className="w-full h-1.5 rounded-full"
                      style={{ background: "rgba(0,240,255,0.08)" }}
                    >
                      <div
                        className="h-full rounded-full relative"
                        style={{
                          width: `${(SINGULARITY_DATA.nuclear.fusionQ / 10) * 100}%`,
                          background:
                            "linear-gradient(90deg, rgba(255,191,0,0.7), rgba(0,240,255,0.8))",
                          boxShadow: "0 0 8px rgba(0,240,255,0.4)",
                        }}
                      >
                        <div
                          className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-3 rounded-full bg-white/80"
                          style={{ boxShadow: "0 0 4px rgba(255,255,255,0.6)" }}
                        />
                      </div>
                    </div>
                  </div>
                  <div
                    className="text-[7px] text-cyan-500/30 mt-1"
                    style={{ fontFamily: "Share Tech Mono, monospace" }}
                  >
                    Plasma: {SINGULARITY_DATA.nuclear.plasmaTime}s record (WEST)
                  </div>
                </div>
              </div>

              {/* ITER Assembly Progress */}
              <div
                className="my-2 p-2 rounded"
                style={{
                  background: "rgba(0,240,255,0.02)",
                  border: "1px solid rgba(0,240,255,0.06)",
                }}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span
                    className="text-[7px] text-cyan-400/60 tracking-wider"
                    style={{ fontFamily: "Space Grotesk, sans-serif" }}
                  >
                    ITER ASSEMBLY PROGRESS
                  </span>
                  <span
                    className="text-[8px] text-white font-bold"
                    style={{ fontFamily: "Share Tech Mono, monospace" }}
                  >
                    78%
                  </span>
                </div>
                {/* ITER modules visualization */}
                <div className="flex gap-[2px]">
                  {Array.from({ length: 9 }, (_, i) => (
                    <div
                      key={i}
                      className="flex-1 h-2 rounded-sm"
                      style={{
                        background:
                          i < 5
                            ? "linear-gradient(90deg, rgba(0,255,136,0.5), rgba(0,240,255,0.6))"
                            : i < 7
                              ? "rgba(255,191,0,0.25)"
                              : "rgba(0,240,255,0.06)",
                        boxShadow:
                          i < 5 ? "0 0 4px rgba(0,240,255,0.3)" : "none",
                      }}
                    />
                  ))}
                </div>
                <div
                  className="flex justify-between text-[6px] text-cyan-500/25 mt-0.5"
                  style={{ fontFamily: "Share Tech Mono, monospace" }}
                >
                  <span>Module 1</span>
                  <span className="text-green-400/40">◆ 5 installed</span>
                  <span>Module 9</span>
                </div>
              </div>

              {/* Bottom metrics grid — 4 unique metrics */}
              <div className="grid grid-cols-4 gap-1 border-t border-cyan-500/10 pt-2">
                <div className="text-center">
                  <div
                    className="text-xs sm:text-sm font-bold text-white"
                    style={{ fontFamily: "Share Tech Mono, monospace" }}
                  >
                    {SINGULARITY_DATA.nuclear.smrProjects}
                  </div>
                  <div
                    className="text-[5px] sm:text-[6px] text-cyan-500/40 tracking-wider"
                    style={{ fontFamily: "Space Grotesk, sans-serif" }}
                  >
                    SMR PROJ
                  </div>
                </div>
                <div className="text-center">
                  <div
                    className="text-xs sm:text-sm font-bold text-white"
                    style={{ fontFamily: "Share Tech Mono, monospace" }}
                  >
                    {SINGULARITY_DATA.nuclear.reactorsOnline}
                  </div>
                  <div
                    className="text-[5px] sm:text-[6px] text-cyan-500/40 tracking-wider"
                    style={{ fontFamily: "Space Grotesk, sans-serif" }}
                  >
                    REACTORS
                  </div>
                </div>
                <div className="text-center">
                  <div
                    className="text-xs sm:text-sm font-bold text-white"
                    style={{ fontFamily: "Share Tech Mono, monospace" }}
                  >
                    ${SINGULARITY_DATA.nuclear.fusionInvestment}B
                  </div>
                  <div
                    className="text-[5px] sm:text-[6px] text-cyan-500/40 tracking-wider"
                    style={{ fontFamily: "Space Grotesk, sans-serif" }}
                  >
                    INVESTED
                  </div>
                </div>
                <div className="text-center">
                  <div
                    className="text-xs sm:text-sm font-bold text-amber-400/80"
                    style={{ fontFamily: "Share Tech Mono, monospace" }}
                  >
                    2035
                  </div>
                  <div
                    className="text-[5px] sm:text-[6px] text-cyan-500/40 tracking-wider"
                    style={{ fontFamily: "Space Grotesk, sans-serif" }}
                  >
                    ITER FPO
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Below `lg` the header has no room for this, and the page scrolls. */}
      <nav
        aria-label="Site"
        className="lg:hidden relative z-10 flex justify-center gap-6 px-4 pt-4 pb-10 text-sm text-cyan-300"
      >
        <Link href="/pricing" className="py-2 underline hover:text-white">
          Pricing
        </Link>
        <Link href="/terms" className="py-2 underline hover:text-white">
          Terms
        </Link>
        <Link href="/privacy" className="py-2 underline hover:text-white">
          Privacy
        </Link>
      </nav>

      {/* === FOOTER === */}
      <footer className="hidden sm:block fixed bottom-0 w-full p-2 text-center z-50 pointer-events-none">
        <div
          className="text-[9px] text-cyan-500/20 tracking-[0.25em]"
          style={{ fontFamily: "Share Tech Mono, monospace" }}
        >
          SYSTEM STATUS: NOMINAL • SECURITY LEVEL: ALPHA • CONNECTION: SECURE
        </div>
      </footer>

      {/* Breakthrough Toast Notifications */}
      <BreakthroughToast />

      {/*
        Both modals are code-split, but splitting only defers the download if
        the component is not rendered. They used to be mounted unconditionally
        with `open={false}`, so `React.lazy` fetched both chunks — chart.js
        included — on first paint, for dialogs nobody had opened.
      */}
      {showTrend && (
        <Suspense fallback={null}>
          <SRITrendModal
            open
            onClose={() => setShowTrend(false)}
            activeScenario={activeScenario}
            inputs={inputs}
          />
        </Suspense>
      )}

      {/* Detail Modal — lazy loaded (uses Chart.js) */}
      {detailMounted && (
        <Suspense fallback={null}>
          <DetailModal
            isOpen={!!modalType}
            onClose={() => {
              setModalType(null);
              playModalCloseSound();
            }}
            data={modalType ? SINGULARITY_DATA.details[modalType] : null}
            type={modalType || "ai"}
          />
        </Suspense>
      )}

      {/* Owner panel — only ever mounted for an admin who opens it, so the
          chunk never reaches a visitor. */}
      {ownerMounted && (
        <Suspense fallback={null}>
          <OwnerPanel
            open={showOwner}
            onClose={() => setShowOwner(false)}
            inputs={inputs}
          />
        </Suspense>
      )}
    </div>
  );
}
