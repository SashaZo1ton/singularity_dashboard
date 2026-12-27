import { LogIn, User } from "lucide-react";
import { Link } from "wouter";
import { getLoginUrl } from "@/const";
import { useSession } from "@/hooks/useSession";

const BUTTON_CLASS =
  "h-8 sm:h-9 min-w-8 sm:min-w-9 xl:px-3 flex items-center justify-center gap-1.5 rounded-full border border-cyan-500/20 hover:border-cyan-400/40 hover:bg-cyan-500/10 text-cyan-400/80 text-[10px] tracking-wider transition-colors";

/** Header entry point to the session: sign in, or open the account page. */
export function AccountButton() {
  const { isAuthenticated, isLoading } = useSession();

  // Hold the space so the header does not jump once the session is known.
  if (isLoading) return <div className="w-8 h-8 sm:w-9 sm:h-9" aria-hidden />;

  if (isAuthenticated) {
    return (
      <Link
        href="/account"
        className={BUTTON_CLASS}
        title="Account"
        aria-label="Account"
      >
        <User size={14} />
        <span className="hidden xl:inline">ACCOUNT</span>
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        window.location.href = getLoginUrl();
      }}
      className={BUTTON_CLASS}
      title="Sign in"
      aria-label="Sign in"
    >
      <LogIn size={14} />
      <span className="hidden xl:inline">SIGN IN</span>
    </button>
  );
}
