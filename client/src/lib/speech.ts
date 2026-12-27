/** Whisper names languages in words; speech synthesis needs codes. */
const CODES: Record<string, string> = {
  english: "en-US",
  russian: "ru-RU",
  indonesian: "id-ID",
  spanish: "es-ES",
  french: "fr-FR",
  german: "de-DE",
  portuguese: "pt-BR",
  chinese: "zh-CN",
  japanese: "ja-JP",
  korean: "ko-KR",
};

/** Speech code for a language Whisper reported, or undefined if unknown. */
export function speechCode(language: string | undefined): string | undefined {
  return CODES[language?.toLowerCase() ?? ""];
}

/**
 * Splits text into sentences. Chrome's network voices stop without an error
 * after about 15 seconds, so an answer is spoken one sentence at a time.
 */
export function splitSentences(text: string): string[] {
  return (text.match(/.+?(?:[.!?。！？…]+(?=\s|$)|$)/gsu) ?? [])
    .map(sentence => sentence.trim())
    .filter(Boolean);
}
