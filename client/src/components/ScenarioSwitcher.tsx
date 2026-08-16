import { useState, useCallback } from "react";
import {
  ScenarioType,
  SCENARIOS,
  SCENARIO_LIST,
  type ScenarioEstimate,
} from "@/lib/sriCalculator";
import { useAudioEngine } from "@/hooks/useAudioEngine";

interface ScenarioSwitcherProps {
  activeScenario: ScenarioType;
  onScenarioChange: (scenario: ScenarioType) => void;
  allScenarios: ScenarioEstimate[];
}

export function ScenarioSwitcher({
  activeScenario,
  onScenarioChange,
  allScenarios,
}: ScenarioSwitcherProps) {
  const { playClickSound, playHoverSound } = useAudioEngine();
  const [hoveredScenario, setHoveredScenario] = useState<ScenarioType | null>(
    null
  );

  const handleSelect = useCallback(
    (type: ScenarioType) => {
      playClickSound();
      onScenarioChange(type);
    },
    [onScenarioChange, playClickSound]
  );

  const displayScenario = hoveredScenario ?? activeScenario;
  const displayEstimate = allScenarios.find(
    s => s.scenario.type === displayScenario
  );

  return (
    <div className="flex flex-col items-center gap-1.5 sm:gap-2 w-full">
      {/* Scenario selector buttons */}
      <div
        className="flex items-center gap-0 rounded-full border border-cyan-500/20 bg-[#050A14]/80 backdrop-blur-sm overflow-hidden"
        style={{
          boxShadow:
            "0 0 15px rgba(0, 240, 255, 0.05), inset 0 0 10px rgba(0, 240, 255, 0.02)",
        }}
      >
        {SCENARIO_LIST.map(type => {
          const config = SCENARIOS[type];
          const isActive = activeScenario === type;
          const estimate = allScenarios.find(s => s.scenario.type === type);

          return (
            <button
              key={type}
              onClick={() => handleSelect(type)}
              onMouseEnter={() => {
                setHoveredScenario(type);
                playHoverSound();
              }}
              onMouseLeave={() => setHoveredScenario(null)}
              className={`
                relative px-2.5 sm:px-4 py-1 sm:py-1.5 text-[7px] sm:text-[9px] uppercase tracking-[0.15em] font-bold
                transition-all duration-300 cursor-pointer
                ${
                  isActive
                    ? "text-white z-10"
                    : "text-cyan-500/50 hover:text-cyan-300/80"
                }
              `}
              style={{ fontFamily: "Space Grotesk, sans-serif" }}
            >
              {/* Active indicator background */}
              {isActive && (
                <div
                  className="absolute inset-0 rounded-full transition-all duration-500"
                  style={{
                    background: `linear-gradient(135deg, ${config.color}20, ${config.color}10)`,
                    boxShadow: `0 0 12px ${config.color}30, inset 0 0 8px ${config.color}15`,
                    border: `1px solid ${config.color}50`,
                  }}
                />
              )}

              {/* Label */}
              <span className="relative z-10 flex items-center gap-1">
                <span className="hidden sm:inline">{config.icon}</span>
                <span>{config.label}</span>
              </span>

              {/* Year badge */}
              {estimate && (
                <span
                  className="relative z-10 block text-[6px] sm:text-[7px] mt-0.5 font-normal tracking-normal"
                  style={{
                    color: isActive ? config.color : "rgba(0, 240, 255, 0.3)",
                  }}
                >
                  ~{estimate.date.getFullYear()}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Scenario details tooltip */}
      {displayEstimate && (
        <div className="flex items-center gap-2 sm:gap-3 text-[6px] sm:text-[7px] tracking-wider transition-all duration-300">
          <span
            className="uppercase font-bold"
            style={{
              color: SCENARIOS[displayScenario].color,
              fontFamily: "Space Grotesk, sans-serif",
              textShadow: `0 0 8px ${SCENARIOS[displayScenario].color}40`,
            }}
          >
            SRI ≥ {SCENARIOS[displayScenario].targetSRI}%
          </span>
          <span className="text-cyan-500/25">|</span>
          <span
            className="text-cyan-400/40"
            style={{ fontFamily: "Space Grotesk, sans-serif" }}
          >
            {displayEstimate.yearsRemaining}y {displayEstimate.daysRemaining}d
          </span>
          <span className="text-cyan-500/25">|</span>
          <span
            className="text-cyan-400/30"
            style={{ fontFamily: "Space Grotesk, sans-serif" }}
          >
            {SCENARIOS[displayScenario].growthMultiplier === 1
              ? "base rate"
              : `${SCENARIOS[displayScenario].growthMultiplier}x rate`}
          </span>
        </div>
      )}
    </div>
  );
}
