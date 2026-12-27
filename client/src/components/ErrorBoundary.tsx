import { AlertTriangle, RotateCcw } from "lucide-react";
import { Component, ReactNode } from "react";

/**
 * Last line of defence: a render error anywhere below this shows a readable
 * screen instead of a blank page.
 *
 * Two things were wrong with the previous version. It was styled from the
 * shadcn token palette — a neutral grey card in an app that is cyan-on-near-
 * black everywhere else, and the last consumer of a design-token layer whose
 * components have all been deleted. And it printed `error.stack` to whoever
 * hit it. The server redacts internal errors in production (see the tRPC
 * `errorFormatter`); this did the opposite on the client, handing a public
 * visitor a stack trace. The trace is now shown only in development, where it
 * is the whole point, and the production screen offers a reload instead.
 */

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  override componentDidCatch(error: Error) {
    // Still recorded where an operator can see it, in both environments.
    console.error("[ErrorBoundary]", error);
  }

  override render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-[100dvh] w-full flex items-center justify-center bg-[#030810] text-cyan-500 p-4 sm:p-8 relative overflow-hidden">
        <div className="fixed inset-0 hud-grid pointer-events-none" />
        <div className="fixed inset-0 hud-scanlines pointer-events-none" />

        <div className="hud-panel relative w-full max-w-xl p-6 sm:p-8 flex flex-col items-center text-center">
          <div className="hud-panel-corners absolute inset-0 pointer-events-none" />

          <AlertTriangle
            size={32}
            className="text-amber-400/80 mb-4 flex-shrink-0"
          />

          <h2
            className="text-lg sm:text-xl font-bold text-white tracking-[0.15em]"
            style={{ fontFamily: "Orbitron, sans-serif" }}
          >
            SYSTEM FAULT
          </h2>

          <p
            className="mt-3 max-w-sm text-[10px] sm:text-[11px] leading-relaxed text-cyan-500/55"
            style={{ fontFamily: "Share Tech Mono, monospace" }}
          >
            The interface hit an unexpected error and stopped rendering.
            Reloading usually clears it.
          </p>

          {import.meta.env.DEV && this.state.error?.stack && (
            <pre
              className="mt-5 w-full max-h-64 overflow-auto p-3 text-left text-[10px] leading-relaxed text-cyan-500/50 border border-cyan-500/15 bg-cyan-500/[0.03] whitespace-break-spaces"
              style={{ fontFamily: "Share Tech Mono, monospace" }}
            >
              {this.state.error.stack}
            </pre>
          )}

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 flex items-center gap-2 px-5 py-2 text-[9px] tracking-[0.2em] uppercase border border-cyan-500/30 text-cyan-400/80 hover:border-cyan-400/60 hover:text-cyan-300 hover:bg-cyan-500/5 transition-colors"
            style={{ fontFamily: "Space Grotesk, sans-serif" }}
          >
            <RotateCcw size={13} />
            Reload
          </button>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
