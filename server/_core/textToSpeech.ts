/**
 * Text to speech through Google Cloud's Chirp 3 HD voices.
 *
 * Only the answer's text is sent. Billed per character to the key's owner
 * after Google's monthly free allowance.
 */
import type { LiveVoice } from "@shared/voices";
import { ENV } from "./env";

const ENDPOINT = "https://texttospeech.googleapis.com/v1/text:synthesize";
const TIMEOUT_MS = 15_000;

/** Google names Mandarin differently from browsers. */
const GOOGLE_LOCALES: Record<string, string> = { "zh-CN": "cmn-CN" };

/** Reads text aloud and returns the MP3 as base64. */
export async function synthesizeSpeech(options: {
  text: string;
  /** Speech code, e.g. "ru-RU". */
  language: string;
  voice: LiveVoice;
}): Promise<string> {
  if (!ENV.googleTtsApiKey) throw new Error("GOOGLE_TTS_API_KEY is not set");

  const locale = GOOGLE_LOCALES[options.language] ?? options.language;
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-goog-api-key": ENV.googleTtsApiKey,
    },
    body: JSON.stringify({
      input: { text: options.text },
      voice: {
        languageCode: locale,
        name: `${locale}-Chirp3-HD-${options.voice}`,
      },
      audioConfig: { audioEncoding: "MP3" },
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(
      `Speech synthesis failed: ${response.status} ${await response.text()}`
    );
  }

  const { audioContent } = (await response.json()) as { audioContent?: string };
  if (!audioContent) throw new Error("Speech synthesis returned no audio");
  return audioContent;
}
