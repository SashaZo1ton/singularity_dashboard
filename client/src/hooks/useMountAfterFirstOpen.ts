import { useState } from "react";

/**
 * True once `isOpen` has first become true, and true from then on.
 *
 * `React.lazy` starts its import the moment the component is *rendered*, not
 * when it becomes visible. Both modals here were mounted unconditionally with
 * an `isOpen={false}` prop, so their chunks — chart.js among them, 57 kB
 * gzipped — downloaded on every page load for a dialog nobody had opened. The
 * code was already split; only the gate was missing.
 *
 * Latching rather than tracking `isOpen` directly is deliberate: unmounting on
 * close would throw away the exit animation and re-fetch nothing (the chunk is
 * cached) while causing a visible pop. So: not mounted until first opened,
 * mounted forever after.
 */
export function useMountAfterFirstOpen(isOpen: boolean): boolean {
  const [mounted, setMounted] = useState(isOpen);

  // Setting state during render of the same component is React's supported way
  // to derive state from props; it re-renders before committing, so the modal
  // appears in the same frame rather than one frame late.
  if (isOpen && !mounted) setMounted(true);

  return mounted;
}
