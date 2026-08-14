import { AlertTriangle } from "lucide-react";
import { useLocation } from "wouter";

/**
 * 404, in the dashboard's own language.
 *
 * The previous version was a stock shadcn card on a light slate gradient —
 * white panel, blue button, rounded shadows — dropped into an app that is
 * cyan-on-near-black everywhere else. It was also the only consumer of
 * `ui/button` and `ui/card`, and through them of `@radix-ui/react-slot` and
 * `class-variance-authority`, which every visitor downloaded to render a page
 * almost nobody reaches. Plain markup here retires all four.
 */
export default function NotFound() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center bg-[#030810] text-cyan-500 px-4 relative overflow-hidden">
      <div className="fixed inset-0 hud-grid pointer-events-none" />
      <div className="fixed inset-0 hud-scanlines pointer-events-none" />

      <div className="hud-panel relative w-full max-w-md p-6 sm:p-8 text-center">
        <div className="hud-panel-corners absolute inset-0 pointer-events-none" />

        <div className="flex justify-center mb-5">
          <div className="relative w-14 h-14 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border border-amber-400/30 animate-[spin_8s_linear_infinite]" />
            <AlertTriangle size={26} className="text-amber-400/80" />
          </div>
        </div>

        <h1
          className="text-4xl font-bold text-white tracking-[0.2em] hud-text-glow"
          style={{ fontFamily: "Orbitron, sans-serif" }}
        >
          404
        </h1>

        <p
          className="mt-2 text-[9px] sm:text-[10px] text-cyan-500/50 tracking-[0.2em] uppercase"
          style={{ fontFamily: "Share Tech Mono, monospace" }}
        >
          Signal not found
        </p>

        <p
          className="mt-4 text-[10px] sm:text-[11px] leading-relaxed text-cyan-500/40"
          style={{ fontFamily: "Share Tech Mono, monospace" }}
        >
          This route is not part of the index. It may have been moved, or it may
          never have existed.
        </p>

        <button
          type="button"
          onClick={() => setLocation("/")}
          className="mt-6 px-5 py-2 text-[9px] tracking-[0.2em] uppercase border border-cyan-500/30 text-cyan-400/80 hover:border-cyan-400/60 hover:text-cyan-300 hover:bg-cyan-500/5 transition-colors"
          style={{ fontFamily: "Space Grotesk, sans-serif" }}
        >
          Return to command centre
        </button>
      </div>
    </div>
  );
}
