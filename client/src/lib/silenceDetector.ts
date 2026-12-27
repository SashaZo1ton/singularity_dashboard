/** Why a recording should end without the speaker pressing anything. */
export type AutoStop = "finished" | "nothing-heard" | "too-long";

/** A pause this long after speech means the question is over. */
const PAUSE_MS = 1800;
/** Give up when nobody has spoken by now. */
const NO_SPEECH_MS = 8000;
/** Keeps a noisy room from recording for ever. */
const MAX_MS = 30_000;

/** Loudness (RMS, 0–1) that counts as speech in a quiet and in a loud room. */
const MIN_THRESHOLD = 0.012;
const MAX_THRESHOLD = 0.05;

/**
 * Decides when a spoken question has ended. Feed it the loudness regularly.
 *
 * The threshold follows the quietest level heard so far, so a fan or a cheap
 * microphone does not read as speech.
 */
export function createSilenceDetector(startedAt: number) {
  let floor = Infinity;
  let lastSpeechAt: number | null = null;

  return (loudness: number, now: number): AutoStop | null => {
    floor = Math.min(floor, loudness);
    const threshold = Math.min(
      MAX_THRESHOLD,
      Math.max(MIN_THRESHOLD, floor * 3)
    );
    if (loudness > threshold) lastSpeechAt = now;

    if (now - startedAt >= MAX_MS) return "too-long";
    if (lastSpeechAt === null)
      return now - startedAt >= NO_SPEECH_MS ? "nothing-heard" : null;
    return now - lastSpeechAt >= PAUSE_MS ? "finished" : null;
  };
}
