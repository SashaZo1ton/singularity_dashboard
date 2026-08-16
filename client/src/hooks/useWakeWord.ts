import { useState, useRef, useCallback, useEffect } from "react";

export type WakeWordState =
  | "inactive"
  | "listening"
  | "detected"
  | "error"
  | "reconnecting";

// Supported wake words (case-insensitive matching)
const WAKE_WORDS = [
  "hey jarvis",
  "хей джарвис",
  "эй джарвис",
  "jarvis",
  "джарвис",
  "ok jarvis",
  "окей джарвис",
];

// Error types that should trigger auto-retry
const RETRIABLE_ERRORS = ["network", "audio-capture", "not-allowed"];

// Max retry attempts before giving up
const MAX_RETRY_ATTEMPTS = 3;
interface SpeechRecognitionAlternative {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternative;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: { length: number; [index: number]: SpeechRecognitionResultLike };
}
interface SpeechRecognitionErrorEventLike {
  error: string;
}
interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionInstance;
}
type SpeechRecognitionWindow = Window &
  typeof globalThis & {
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
    SpeechRecognition?: SpeechRecognitionConstructor;
  };

const RETRY_DELAY_MS = 2000;

export interface UseWakeWordReturn {
  state: WakeWordState;
  isListening: boolean;
  startListening: () => void;
  stopListening: () => void;
  error: string | null;
  lastTranscript: string;
}

// Check if Web Speech API is supported
const isSpeechRecognitionSupported = () => {
  return "webkitSpeechRecognition" in window || "SpeechRecognition" in window;
};

export function useWakeWord(onWakeWordDetected: () => void): UseWakeWordReturn {
  const [state, setState] = useState<WakeWordState>("inactive");
  const [error, setError] = useState<string | null>(null);
  const [lastTranscript, setLastTranscript] = useState("");

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const initRecognitionRef = useRef<() => SpeechRecognitionInstance | null>(
    () => null
  );
  const isListeningRef = useRef(false);
  const restartTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryCountRef = useRef(0);
  const shouldBeListeningRef = useRef(false);

  // Check if transcript contains wake word
  const containsWakeWord = useCallback((transcript: string): boolean => {
    const normalizedTranscript = transcript.toLowerCase().trim();
    return WAKE_WORDS.some(wakeWord =>
      normalizedTranscript.includes(wakeWord.toLowerCase())
    );
  }, []);

  // Get user-friendly error message
  const getErrorMessage = useCallback((errorCode: string): string | null => {
    switch (errorCode) {
      case "network":
        return "Ошибка сети. Проверьте подключение к интернету.";
      case "not-allowed":
        return "Доступ к микрофону запрещён. Разрешите доступ в настройках браузера.";
      case "audio-capture":
        return "Не удалось получить доступ к микрофону.";
      case "no-speech":
        return null; // Not an error, just silence
      case "aborted":
        return null; // Normal when stopping
      case "service-not-allowed":
        return "Сервис распознавания речи недоступен.";
      default:
        return `Ошибка распознавания: ${errorCode}`;
    }
  }, []);

  // Initialize speech recognition
  const initRecognition = useCallback(() => {
    if (!isSpeechRecognitionSupported()) {
      setError("Web Speech API не поддерживается в этом браузере");
      setState("error");
      return null;
    }

    const SpeechRecognition =
      (window as SpeechRecognitionWindow).webkitSpeechRecognition ||
      (window as SpeechRecognitionWindow).SpeechRecognition;
    if (!SpeechRecognition) return null;
    const recognition = new SpeechRecognition();

    // Configure for continuous listening
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US"; // Primary language
    recognition.maxAlternatives = 3;

    recognition.onstart = () => {
      isListeningRef.current = true;
      retryCountRef.current = 0; // Reset retry count on successful start
      setState("listening");
      setError(null);
    };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      // Safety check for event and results
      if (!event || !event.results) {
        return;
      }

      let finalTranscript = "";
      let interimTranscript = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        // Safety check for result and alternatives
        if (!result || !result[0]) {
          continue;
        }
        const transcript = result[0].transcript || "";
        if (result.isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      const fullTranscript = finalTranscript || interimTranscript;
      setLastTranscript(fullTranscript);

      // Check for wake word in both final and interim results
      if (containsWakeWord(fullTranscript)) {
        setState("detected");

        // Stop listening temporarily
        recognition.stop();
        isListeningRef.current = false;

        // Trigger callback
        onWakeWordDetected();

        // Clear transcript after detection
        setLastTranscript("");
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      const errorCode = event.error;

      // Ignore "no-speech" and "aborted" errors - they're normal
      if (errorCode === "no-speech" || errorCode === "aborted") {
        // Auto-restart if still supposed to be listening
        if (shouldBeListeningRef.current) {
          restartTimeoutRef.current = setTimeout(() => {
            if (shouldBeListeningRef.current && recognitionRef.current) {
              try {
                recognitionRef.current.start();
              } catch (_e) {
                // Ignore if already started
              }
            }
          }, 100);
        }
        return;
      }

      // Handle retriable errors with exponential backoff
      if (
        RETRIABLE_ERRORS.includes(errorCode) &&
        retryCountRef.current < MAX_RETRY_ATTEMPTS
      ) {
        retryCountRef.current++;
        const delay = RETRY_DELAY_MS * retryCountRef.current;

        console.warn(
          `Speech recognition ${errorCode} error, retrying in ${delay}ms (attempt ${retryCountRef.current}/${MAX_RETRY_ATTEMPTS})`
        );
        setState("reconnecting");
        setError(
          `Переподключение... (попытка ${retryCountRef.current}/${MAX_RETRY_ATTEMPTS})`
        );

        restartTimeoutRef.current = setTimeout(() => {
          if (shouldBeListeningRef.current && recognitionRef.current) {
            try {
              recognitionRef.current.start();
            } catch (_e) {
              // If start fails, try reinitializing
              recognitionRef.current = null;
              if (shouldBeListeningRef.current) {
                recognitionRef.current = initRecognitionRef.current();
                if (recognitionRef.current) {
                  try {
                    recognitionRef.current.start();
                  } catch (_e2) {
                    // Give up
                    const msg = getErrorMessage(errorCode);
                    if (msg) setError(msg);
                    setState("error");
                  }
                }
              }
            }
          }
        }, delay);
        return;
      }

      // Non-retriable error or max retries exceeded
      const errorMessage = getErrorMessage(errorCode);
      if (errorMessage) {
        console.error("Speech recognition error:", errorCode);
        setError(errorMessage);
        setState("error");
        isListeningRef.current = false;
      }
    };

    recognition.onend = () => {
      isListeningRef.current = false;

      // Auto-restart if we should still be listening and not in error/detected state
      if (
        shouldBeListeningRef.current &&
        state !== "detected" &&
        state !== "error"
      ) {
        restartTimeoutRef.current = setTimeout(() => {
          if (shouldBeListeningRef.current && recognitionRef.current) {
            try {
              recognitionRef.current.start();
            } catch (_e) {
              // Ignore if already started
            }
          }
        }, 100);
      }
    };

    return recognition;
  }, [containsWakeWord, onWakeWordDetected, state, getErrorMessage]);

  useEffect(() => {
    initRecognitionRef.current = initRecognition;
  }, [initRecognition]);

  const startListening = useCallback(() => {
    if (!isSpeechRecognitionSupported()) {
      setError(
        "Web Speech API не поддерживается в этом браузере. Используйте Chrome или Edge."
      );
      setState("error");
      return;
    }

    shouldBeListeningRef.current = true;
    retryCountRef.current = 0;

    // Initialize if needed
    if (!recognitionRef.current) {
      recognitionRef.current = initRecognitionRef.current();
    }

    if (recognitionRef.current && !isListeningRef.current) {
      try {
        recognitionRef.current.start();
        setState("listening");
        setError(null);
      } catch (e) {
        // Already started
        if ((e as Error).message?.includes("already started")) {
          setState("listening");
        } else {
          // Try reinitializing
          recognitionRef.current = initRecognitionRef.current();
          if (recognitionRef.current) {
            try {
              recognitionRef.current.start();
              setState("listening");
              setError(null);
            } catch (_e2) {
              setError("Не удалось запустить распознавание речи");
              setState("error");
            }
          }
        }
      }
    }
  }, []);

  const stopListening = useCallback(() => {
    shouldBeListeningRef.current = false;
    isListeningRef.current = false;
    retryCountRef.current = 0;

    if (restartTimeoutRef.current) {
      clearTimeout(restartTimeoutRef.current);
      restartTimeoutRef.current = null;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (_e) {
        // Ignore errors when stopping
      }
    }

    setState("inactive");
    setLastTranscript("");
    setError(null);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      shouldBeListeningRef.current = false;
      if (restartTimeoutRef.current) {
        clearTimeout(restartTimeoutRef.current);
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (_e) {
          // Ignore
        }
      }
    };
  }, []);

  return {
    state,
    isListening: state === "listening" || state === "reconnecting",
    startListening,
    stopListening,
    error,
    lastTranscript,
  };
}
