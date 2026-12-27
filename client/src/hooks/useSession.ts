import { trpc } from "@/lib/trpc";

/**
 * Current viewer's session.
 *
 * `isOwner` gates owner-only affordances in the UI (the data-pipeline controls,
 * server-side alert acknowledgement). This is presentation only — the server
 * enforces the same rule on every mutation via `adminProcedure`, so hiding a
 * button is never the security boundary.
 */
export function useSession() {
  const { data, isLoading } = trpc.auth.me.useQuery(undefined, {
    // The session does not change while the tab is open; avoid refetch churn.
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const logout = trpc.auth.logout.useMutation({
    // A full page load drops everything fetched with the old session, private
    // bookmarks included, without refetching any of it as a signed-out visitor.
    onSuccess: () => window.location.assign("/"),
  });

  return {
    signOut: () => logout.mutate(),
    isSigningOut: logout.isPending,
    signOutFailed: logout.isError,
    user: data ?? null,
    isAuthenticated: Boolean(data),
    isOwner: data?.role === "admin",
    isLoading,
  };
}
