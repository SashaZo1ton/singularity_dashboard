/**
 * Types and lookup for the Web Speech API's recognition half.
 *
 * TypeScript's DOM library ships the result types (`SpeechRecognitionResultList`
 * and friends) but not the recogniser itself or its events, because no engine
 * exposes it unprefixed everywhere. Only the members this app uses are declared.
 */

export interface SpeechRecognitionResultEvent extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultList;
}

export interface SpeechRecognitionFailureEvent extends Event {
  /** e.g. "no-speech", "aborted", "network", "not-allowed". */
  readonly error: string;
}

export interface SpeechRecognizer extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: SpeechRecognitionFailureEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

type SpeechRecognizerConstructor = new () => SpeechRecognizer;

/** The browser's recogniser, or undefined where there is none (Firefox). */
export function getSpeechRecognizer(): SpeechRecognizerConstructor | undefined {
  const w = window as Window & {
    webkitSpeechRecognition?: SpeechRecognizerConstructor;
    SpeechRecognition?: SpeechRecognizerConstructor;
  };
  return w.webkitSpeechRecognition ?? w.SpeechRecognition;
}
