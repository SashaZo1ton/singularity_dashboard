import { splitSentences } from "./speech";

/** Turns a piece of text into playable sound. */
export type Synthesize = (text: string) => Promise<Blob>;

/** Plays one sound to its end, or until the signal aborts. */
export type PlaySound = (sound: Blob, signal: AbortSignal) => Promise<void>;

const CHUNK_CHARS = 350;

/**
 * Pieces to synthesize one by one. The first is a single sentence, so speech
 * starts sooner; later ones are longer, which sounds more natural.
 */
export function speechChunks(text: string): string[] {
  const chunks: string[] = [];
  for (const sentence of splitSentences(text).flatMap(splitLong)) {
    const last = chunks.length - 1;
    if (last > 0 && chunks[last].length + sentence.length < CHUNK_CHARS)
      chunks[last] += ` ${sentence}`;
    else chunks.push(sentence);
  }
  return chunks;
}

/** Breaks a sentence that is too long for one request between words. */
function splitLong(sentence: string): string[] {
  if (sentence.length <= CHUNK_CHARS) return [sentence];
  const cut = sentence.lastIndexOf(" ", CHUNK_CHARS);
  const end = cut > 0 ? cut : CHUNK_CHARS;
  return [sentence.slice(0, end), ...splitLong(sentence.slice(end).trim())];
}

/**
 * Reads text aloud, fetching each piece while the one before it plays. Returns
 * what was left unread because a piece failed; empty if all was read or the
 * signal aborted.
 */
export async function readAloud(
  text: string,
  synthesize: Synthesize,
  play: PlaySound,
  signal: AbortSignal
): Promise<string> {
  const chunks = speechChunks(text);
  const load = (index: number) => {
    const sound = synthesize(chunks[index]);
    // Awaited later; until then a failure must not count as unhandled.
    sound.catch(() => undefined);
    return sound;
  };

  let next = chunks.length > 0 ? load(0) : null;
  for (let i = 0; next; i++) {
    try {
      const sound: Blob = await next;
      if (signal.aborted) return "";
      next = i + 1 < chunks.length ? load(i + 1) : null;
      await play(sound, signal);
    } catch (error) {
      if (signal.aborted) return "";
      console.warn("[Audio] Live voice failed:", error);
      return chunks.slice(i).join(" ");
    }
    if (signal.aborted) return "";
  }
  return "";
}

/** Plays through an audio element. */
export const playSound: PlaySound = (sound, signal) => {
  const url = URL.createObjectURL(sound);
  const audio = new Audio(url);
  return new Promise<void>((resolve, reject) => {
    const stop = () => {
      audio.pause();
      resolve();
    };
    signal.addEventListener("abort", stop, { once: true });
    audio.onended = () => resolve();
    audio.onerror = () => reject(new Error("The sound could not be played"));
    audio.play().catch(reject);
  }).finally(() => URL.revokeObjectURL(url));
};
