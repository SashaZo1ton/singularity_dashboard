import type { ReactNode } from "react";
import { Link } from "wouter";

/** Frame for the text pages (pricing, terms) in the dashboard's own style. */
export function PageShell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-[100dvh] w-full bg-[#030810] text-cyan-100/80 relative">
      <div className="fixed inset-0 hud-grid pointer-events-none" />

      <div
        className="relative mx-auto w-full max-w-3xl px-4 py-8 sm:py-14"
        style={{ fontFamily: "Space Grotesk, sans-serif" }}
      >
        <Link
          href="/"
          className="text-sm text-cyan-400 hover:text-cyan-200 underline underline-offset-4"
        >
          Back to the index
        </Link>
        <h1
          className="mt-6 text-2xl sm:text-3xl font-bold text-white"
          style={{ fontFamily: "Orbitron, sans-serif" }}
        >
          {title}
        </h1>
        {children}
      </div>
    </div>
  );
}
