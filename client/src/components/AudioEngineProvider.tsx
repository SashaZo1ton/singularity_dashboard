import type { ReactNode } from "react";
import {
  AudioEngineContext,
  useCreateAudioEngine,
} from "@/hooks/useAudioEngine";

/** One audio engine for the page, so a single mute button governs all sound. */
export function AudioEngineProvider({ children }: { children: ReactNode }) {
  return (
    <AudioEngineContext.Provider value={useCreateAudioEngine()}>
      {children}
    </AudioEngineContext.Provider>
  );
}
