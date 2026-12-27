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

  const utils = trpc.useUtils();
  const logout = trpc.auth.logout.useMutation({
    onSuccess: async () => {
      utils.auth.me.setData(undefined, null);
      // Drop anything else that was fetched with the old session.
      await utils.invalidate();
    },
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
