export type FeedConnectionState = "loading" | "live" | "offline";

/** Keeps query hydration separate from a genuine feed/API failure. */
export function getFeedConnectionState({
  isLoading,
  hasData,
  hasError,
}: {
  isLoading: boolean;
  hasData: boolean;
  hasError: boolean;
}): FeedConnectionState {
  if (hasError) return "offline";
  if (isLoading || !hasData) return "loading";
  return "live";
}
