import { useCallback, useEffect, useRef, useState } from "react";
import { useAudioEngine } from "@/hooks/useAudioEngine";
import { useSession } from "@/hooks/useSession";
import { useVoiceRecorder } from "@/hooks/useVoiceRecorder";
import type { AutoStop } from "@/lib/silenceDetector";
import { speechCode } from "@/lib/speech";
import { trpc } from "@/lib/trpc";
import type { LiveVoice } from "@shared/voices";

export type AssistantModel = "gemini" | "gpt" | "claude";

/** Where the current question is. */
export type AssistantPhase =
  | "idle"
  | "starting"
  | "listening"
  | "transcribing"
  | "thinking"
  | "answered"
  | "limit"
  | "failed";

/** The longest question the server accepts. */
const MAX_QUESTION_CHARS = 1000;

interface Question {
  text: string;
  /** As Whisper names it, e.g. "russian". */
  language: string;
}

/** A news story an answer drew on. */
interface Source {
  title: string;
  url: string;
}

/**
 * One spoken question from microphone to answer. Without a live voice the
 * browser reads the answer.
 */
export function useVoiceAssistant(
  model: AssistantModel,
  liveVoice: LiveVoice | null
) {
  const [phase, setPhaseState] = useState<AssistantPhase>("idle");
  const [question, setQuestion] = useState<Question | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);
  const [sources, setSources] = useState<Source[]>([]);
  const [didVoiceFail, setDidVoiceFail] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Event handlers fire between renders, so they read the phase from here.
  const phaseRef = useRef<AssistantPhase>("idle");
  const setPhase = useCallback((next: AssistantPhase) => {
    phaseRef.current = next;
    setPhaseState(next);
  }, []);

  // Bumped by every start and dismissal; replies to an older run are dropped.
  const runRef = useRef(0);

  const { speakText, speakLive, stopSpeaking, holdMusic, isSpeaking } =
    useAudioEngine();
  const { user } = useSession();
  const { mutateAsync: transcribe } = trpc.jarvis.transcribeVoice.useMutation();
  const { mutateAsync: askText } = trpc.jarvis.askText.useMutation();
  const { mutateAsync: synthesize } = trpc.jarvis.speak.useMutation();

  const read = useCallback(
    (text: string, language: string | undefined) => {
      if (!liveVoice || !language) return speakText(text, language);
      void speakLive(
        text,
        language,
        async part => {
          const { mp3Base64 } = await synthesize({
            text: part,
            language,
            voice: liveVoice,
          });
          const bytes = Uint8Array.from(atob(mp3Base64), c => c.charCodeAt(0));
          return new Blob([bytes], { type: "audio/mpeg" });
        },
        () => setDidVoiceFail(true)
      );
    },
    [liveVoice, speakLive, speakText, synthesize]
  );

  const fail = useCallback(
    (message: string) => {
      holdMusic(false);
      setError(message);
      setPhase("failed");
    },
    [holdMusic, setPhase]
  );

  const failRequest = useCallback(
    (cause: unknown, message: string) => {
      console.error("[Assistant]", cause);
      const code = (cause as { data?: { code?: string } | null }).data?.code;
      if (code !== "TOO_MANY_REQUESTS") return fail(message);
      // Subscribers are already on the largest plan: nothing to offer them.
      if (user?.plan === "paid")
        return fail("You have reached the limit for now. Try again later.");
      holdMusic(false);
      setPhase("limit");
    },
    [fail, holdMusic, setPhase, user?.plan]
  );

  const ask = useCallback(
    async ({ text, language }: Question) => {
      const run = runRef.current;
      setPhase("thinking");
      try {
        const { response, sources } = await askText({ question: text, model });
        if (run !== runRef.current) return;
        setAnswer(response);
        setSources(sources);
        setDidVoiceFail(false);
        setPhase("answered");
        holdMusic(false);
        read(response, speechCode(language));
      } catch (cause) {
        if (run === runRef.current)
          failRequest(cause, "The answer did not come through.");
      }
    },
    [askText, failRequest, holdMusic, model, read, setPhase]
  );

  // The recorder needs this callback before `finish` and `cancel` exist.
  const finishRef = useRef<() => Promise<void>>(async () => undefined);
  const dropRecordingRef = useRef<() => void>(() => undefined);
  const handleAutoStop = useCallback(
    (reason: AutoStop) => {
      if (reason === "nothing-heard") {
        dropRecordingRef.current();
        fail("I could not hear anything. Check your microphone and try again.");
      } else {
        void finishRef.current();
      }
    },
    [fail]
  );
  const {
    level,
    start: startRecorder,
    stop: stopRecorder,
    cancel: cancelRecorder,
  } = useVoiceRecorder(handleAutoStop);

  /** Stops listening and sends what was said. */
  const finish = useCallback(async () => {
    if (phaseRef.current !== "listening") return;
    const run = runRef.current;
    setPhase("transcribing");
    try {
      const recording = await stopRecorder();
      if (run !== runRef.current) return;
      if (!recording) return fail("Nothing was recorded. Try again.");

      const { text, language } = await transcribe(recording);
      if (run !== runRef.current) return;
      if (!text) return fail("I could not make out any words. Try again.");

      const heard = { text: text.slice(0, MAX_QUESTION_CHARS), language };
      setQuestion(heard);
      await ask(heard);
    } catch (cause) {
      if (run === runRef.current)
        failRequest(cause, "Your question could not be turned into text.");
    }
  }, [ask, fail, failRequest, setPhase, stopRecorder, transcribe]);

  useEffect(() => {
    finishRef.current = finish;
    dropRecordingRef.current = cancelRecorder;
  }, [finish, cancelRecorder]);

  const start = useCallback(async () => {
    const run = ++runRef.current;
    setQuestion(null);
    setAnswer(null);
    setError(null);
    setPhase("starting");
    stopSpeaking();
    // Music and the greeting would otherwise end up in the recording.
    holdMusic(true);
    try {
      await startRecorder();
      if (run !== runRef.current) return cancelRecorder();
      setPhase("listening");
    } catch (cause) {
      if (run === runRef.current) fail(microphoneError(cause));
    }
  }, [cancelRecorder, fail, holdMusic, setPhase, startRecorder, stopSpeaking]);

  /** The one button: ask, or send the question being spoken. */
  const toggle = useCallback(() => {
    if (phaseRef.current === "listening") void finish();
    else if (!isBusy(phaseRef.current)) void start();
  }, [finish, start]);

  /** Drops whatever is going on. */
  const dismiss = useCallback(() => {
    runRef.current++;
    cancelRecorder();
    stopSpeaking();
    holdMusic(false);
    setPhase("idle");
  }, [cancelRecorder, holdMusic, setPhase, stopSpeaking]);

  /** Asks again without speaking again, if the words were understood. */
  const retry = useCallback(() => {
    if (question) void ask(question);
    else void start();
  }, [ask, question, start]);

  return {
    phase,
    question: question?.text ?? null,
    answer,
    sources,
    didVoiceFail,
    error,
    level,
    isSpeaking,
    toggle,
    finish,
    dismiss,
    retry,
  };
}

/** Between pressing the button and the answer. */
export function isBusy(phase: AssistantPhase): boolean {
  return (
    phase === "starting" ||
    phase === "listening" ||
    phase === "transcribing" ||
    phase === "thinking"
  );
}

function microphoneError(cause: unknown): string {
  console.error("[Assistant] Microphone:", cause);
  switch ((cause as { name?: string } | null)?.name) {
    case "NotAllowedError":
      return "The microphone is blocked. Allow it for this site in your browser settings, then try again.";
    case "NotFoundError":
      return "No microphone was found. Connect one and try again.";
    default:
      return "The microphone could not be started. Close other apps that use it and try again.";
  }
}
