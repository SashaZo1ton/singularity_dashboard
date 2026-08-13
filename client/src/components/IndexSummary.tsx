import { SCENARIOS, type ScenarioType } from "@shared/sri";
import { DataFreshness } from "./DataFreshness";

/**
 * The headline index figure, its band, and how old the inputs are.
 *
 * Extracted from the header because it needs two shapes. On a wide screen it is
 * the centre column of a three-column bar and stacks vertically. Below `lg` the
 * header has no room for three columns — at 320px the wordmark wrapped into the
 * figure and the band wrapped onto three lines — so it moves to its own row and
 * lays out horizontally instead.
 *
 * Rendered once in each place rather than duplicated: the two call sites differ
 * only by `layout`, and a copy would be a drift bug waiting to happen.
 */
export function IndexSummary({
  scenario,
  sri,
  uncertainty,
  dataQuality,
  layout,
  onOpen,
  onHover,
  className = "",
}: {
  scenario: ScenarioType;
  /** The index itself, 0-100. */
  sri: number;
  /** ± percentage points on `sri`. */
  uncertainty: number;
  /** Share of index weight carried by measured inputs, 0-1. */
  dataQuality: number;
  layout: "stacked" | "inline";
  onOpen: () => void;
  onHover?: () => void;
  className?: string;
}) {
  const config = SCENARIOS[scenario];
  const progress = Math.round((sri / config.targetSRI) * 1000) / 10;
  const inline = layout === "inline";

  const detailTitle =
    `SRI ${sri} ± ${uncertainty} points · ` +
    `${Math.round(dataQuality * 100)}% of index weight is measured data`;

  return (
    <button
      type="button"
      onClick={onOpen}
      onMouseEnter={onHover}
      title="How this index is calculated"
      className={`flex rounded transition-colors hover:bg-cyan-500/5 cursor-pointer ${
        inline
          ? "w-full items-center justify-center gap-3 px-3 py-1"
          : "flex-col items-center justify-center gap-0.5 px-2 py-0.5"
      } ${className}`}
    >
      <div className="flex items-center gap-2 flex-shrink-0">
        {/* Scenario colour dot */}
        <div
          className="w-2 h-2 rounded-full animate-pulse flex-shrink-0"
          style={{
            backgroundColor: config.color,
            boxShadow: `0 0 6px ${config.color}80, 0 0 12px ${config.color}40`,
          }}
        />
        <div
          className={`font-bold text-white leading-none hud-text-glow ${
            inline ? "text-2xl" : "text-2xl sm:text-3xl lg:text-4xl"
          }`}
          style={{ fontFamily: "Orbitron, sans-serif" }}
        >
          {progress}%
        </div>
      </div>

      <div
        className={`flex ${
          inline
            ? "flex-col items-start gap-0.5 min-w-0"
            : "flex-col items-center gap-0.5"
        }`}
      >
        <div className="flex items-center gap-1.5">
          <span
            className="text-[7px] font-bold tracking-[0.15em]"
            style={{
              color: config.color,
              fontFamily: "Space Grotesk, sans-serif",
            }}
          >
            {config.label.toUpperCase()}
          </span>
          <span className="text-[7px] text-cyan-500/30">│</span>
          {/* The band, not just the figure: a third of the index rests on this
              project's own estimates, and a bare number would claim a precision
              the inputs cannot support. */}
          <span
            className="text-[7px] text-cyan-500/50 tracking-[0.12em] whitespace-nowrap"
            style={{ fontFamily: "Space Grotesk, sans-serif" }}
            title={detailTitle}
          >
            SRI {sri} ± {uncertainty}% / {config.targetSRI}%
          </span>
        </div>

        {/* Index inputs are hand-maintained — say so, and how old they are. */}
        <DataFreshness />
      </div>
    </button>
  );
}
