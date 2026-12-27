/**
 * Voices for reading answers aloud, from Google's Chirp 3 HD set. The first is
 * the default; reorder the list to change it. Names are Google's.
 */
export const LIVE_VOICES = [
  { id: "Sulafat", label: "Sulafat, warm" },
  { id: "Laomedeia", label: "Laomedeia, upbeat" },
  { id: "Achird", label: "Achird, friendly" },
  { id: "Sadachbia", label: "Sadachbia, lively" },
] as const;

export type LiveVoice = (typeof LIVE_VOICES)[number]["id"];

export const LIVE_VOICE_IDS = LIVE_VOICES.map(voice => voice.id);

export const DEFAULT_LIVE_VOICE: LiveVoice = LIVE_VOICES[0].id;

/** Longest piece of an answer the server reads in one request. */
export const MAX_SPEECH_CHARS = 1000;
