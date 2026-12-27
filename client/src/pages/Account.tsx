import type { ReactNode } from "react";
import { ArrowLeft, LogIn, LogOut } from "lucide-react";
import { Link } from "wouter";
import { JARVIS_LIMITS } from "@shared/plans";
import { getLoginUrl } from "@/const";
import { useSession } from "@/hooks/useSession";

const ACTION_CLASS =
  "w-full flex items-center justify-center gap-2 px-5 py-2.5 text-[11px] tracking-[0.15em] uppercase border border-cyan-500/30 text-cyan-300 hover:border-cyan-400/60 hover:bg-cyan-500/5 transition-colors disabled:opacity-50";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5 border-b border-cyan-500/10">
      <dt className="text-xs text-cyan-500/70 flex-shrink-0">{label}</dt>
      <dd className="text-sm text-white/90 text-right break-all">{children}</dd>
    </div>
  );
}

/** The signed-in visitor's account: who they are, their plan, sign out. */
export default function Account() {
  const { user, isLoading, signOut, isSigningOut, signOutFailed } =
    useSession();

  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center bg-[#030810] text-cyan-500 px-4 relative overflow-hidden">
      <div className="fixed inset-0 hud-grid pointer-events-none" />

      <main className="hud-panel relative w-full max-w-md p-6 sm:p-8">
        <div className="hud-panel-corners absolute inset-0 pointer-events-none" />

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-cyan-500/70 hover:text-cyan-300 transition-colors"
        >
          <ArrowLeft size={14} />
          Back to dashboard
        </Link>

        <h1
          className="mt-4 mb-5 text-xl font-bold text-white tracking-[0.15em]"
          style={{ fontFamily: "Orbitron, sans-serif" }}
        >
          ACCOUNT
        </h1>

        {isLoading ? (
          <p className="text-sm text-cyan-500/70">Loading…</p>
        ) : user ? (
          <>
            <dl className="mb-6">
              <Row label="Name">{user.name || "Not provided"}</Row>
              <Row label="Email">{user.email || "Not provided"}</Row>
              <Row label="Plan">{user.plan === "paid" ? "Pro" : "Free"}</Row>
              <Row label="JARVIS voice questions">
                {JARVIS_LIMITS[user.plan].voice.limit} per{" "}
                {JARVIS_LIMITS[user.plan].voice.per}
              </Row>
            </dl>

            <Link href="/pricing" className={`${ACTION_CLASS} mb-3`}>
              {user.plan === "paid" ? "Manage subscription" : "See Pro"}
            </Link>

            <button
              type="button"
              onClick={signOut}
              disabled={isSigningOut}
              className={ACTION_CLASS}
            >
              <LogOut size={14} />
              Sign out
            </button>

            {signOutFailed && (
              <p role="alert" className="mt-3 text-xs text-red-400">
                Could not sign out. Check your connection and try again.
              </p>
            )}
          </>
        ) : (
          <>
            <p className="mb-6 text-sm text-cyan-400/80">
              You are not signed in.
            </p>
            <button
              type="button"
              onClick={() => {
                window.location.href = getLoginUrl();
              }}
              className={ACTION_CLASS}
            >
              <LogIn size={14} />
              Sign in
            </button>
          </>
        )}
      </main>
    </div>
  );
}
