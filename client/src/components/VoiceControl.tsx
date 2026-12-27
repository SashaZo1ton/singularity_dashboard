import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from "react";
import { createPortal } from "react-dom";
import { Link } from "wouter";
import { CircleOff, Loader2, Mic, Radio, Send, X } from "lucide-react";
import { useAudioEngine } from "@/hooks/useAudioEngine";
import {
  isBusy,
  useVoiceAssistant,
  type AssistantModel,
} from "@/hooks/useVoiceAssistant";
import {
  oneOf,
  STORAGE_KEYS,
  usePersistentState,
} from "@/hooks/usePersistentState";
import { useSession } from "@/hooks/useSession";
import { useWakeWord } from "@/hooks/useWakeWord";
import { ASSISTANT_NAME } from "@shared/assistant";
import { JARVIS_LIMITS } from "@shared/plans";
import {
  DEFAULT_LIVE_VOICE,
  LIVE_VOICE_IDS,
  LIVE_VOICES,
  type LiveVoice,
} from "@shared/voices";

/**
 * Per-bar weights for the level meter. A fixed uneven profile scaled by the
 * live level reads as a spectrum: the loudness is real, only the shape is not.
 */
const LEVEL_BAR_PROFILE = [
  0.35, 0.55, 0.78, 0.94, 1.0, 0.88, 0.72, 0.9, 0.98, 0.7, 0.5, 0.32,
];

/** Holding Space longer than this makes releasing it send the question. */
const HOLD_MS = 500;

/** Where Space already means something else. */
const INTERACTIVE = "input, textarea, select, button, a, [contenteditable]";

const PANEL_BUTTON =
  "inline-flex items-center gap-2 border border-cyan-400/60 px-4 py-2 text-sm text-cyan-200 hover:bg-cyan-500/10 hover:text-white";

const freeVoice = JARVIS_LIMITS.free.voice;
const paidVoice = JARVIS_LIMITS.paid.voice;

export interface VoiceControlHandle {
  /** Starts a question, or sends the one being spoken. */
  toggle: () => void;
}

export function VoiceControl({ ref }: { ref?: Ref<VoiceControlHandle> }) {
  const [model, setModel] = useState<AssistantModel>("gemini");
  const { isOwner } = useSession();
  const [voice, setVoice] = usePersistentState<LiveVoice>(
    STORAGE_KEYS.liveVoice,
    DEFAULT_LIVE_VOICE,
    oneOf(LIVE_VOICE_IDS)
  );
  const [isWakeWordOn, setIsWakeWordOn] = useState(false);
  const [isWakeHintOpen, setIsWakeHintOpen] = useState(false);
  const { isSoundOff, stopSpeaking } = useAudioEngine();
  const {
    phase,
    question,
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
  } = useVoiceAssistant(model, isOwner ? voice : null);
  const busy = isBusy(phase);

  useImperativeHandle(ref, () => ({ toggle }), [toggle]);

  // Listeners registered once must still reach the current handlers.
  const latest = useRef({ toggle, finish });
  useEffect(() => {
    latest.current = { toggle, finish };
  }, [toggle, finish]);

  const {
    isListening: isWakeWordListening,
    startListening: startWakeWord,
    stopListening: stopWakeWord,
    error: wakeWordError,
  } = useWakeWord(useCallback(() => latest.current.toggle(), []));

  // Not while a question is under way or an answer is being read: the
  // assistant would wake itself by saying its own name.
  const shouldAwaitWakeWord = isWakeWordOn && !busy && !isSpeaking;
  useEffect(() => {
    if (!shouldAwaitWakeWord) return;
    startWakeWord();
    return stopWakeWord;
  }, [shouldAwaitWakeWord, startWakeWord, stopWakeWord]);

  // Space: tap to ask, or hold while speaking.
  useEffect(() => {
    let pressedAt: number | null = null;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space" || event.repeat) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if ((event.target as Element | null)?.closest?.(INTERACTIVE)) return;
      event.preventDefault();
      pressedAt = performance.now();
      latest.current.toggle();
    };
    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code !== "Space" || pressedAt === null) return;
      const isHold = performance.now() - pressedAt >= HOLD_MS;
      pressedAt = null;
      if (isHold) void latest.current.finish();
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  const isPanelOpen = phase !== "idle" || isWakeHintOpen;

  return (
    // The page starts its greeting and music on the first click anywhere.
    // Clicks here open the microphone, which needs quiet.
    <div
      className="relative flex items-center gap-1 sm:gap-2"
      onClick={event => event.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => {
          setIsWakeWordOn(!isWakeWordOn);
          setIsWakeHintOpen(!isWakeWordOn);
        }}
        aria-pressed={isWakeWordOn}
        className={`relative w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center border backdrop-blur-sm transition-colors ${
          isWakeWordOn
            ? "bg-green-500/30 border-green-500/50"
            : "bg-gray-500/20 border-gray-500/30 hover:bg-gray-500/30"
        }`}
        title={
          isWakeWordOn
            ? `Stop listening for "${ASSISTANT_NAME}"`
            : `Listen for "${ASSISTANT_NAME}"`
        }
      >
        {isWakeWordOn ? (
          <Radio className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-green-400" />
        ) : (
          <CircleOff className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400" />
        )}
      </button>

      <button
        type="button"
        onClick={toggle}
        disabled={busy && phase !== "listening"}
        className={`relative w-9 h-9 sm:w-12 sm:h-12 rounded-full flex items-center justify-center border border-cyan-500/50 backdrop-blur-sm transition-colors ${
          phase === "listening"
            ? "bg-red-500/80 text-white"
            : "bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/40 disabled:cursor-wait"
        }`}
        title={
          phase === "listening"
            ? "Send the question"
            : `Ask ${ASSISTANT_NAME} (or press Space)`
        }
      >
        {phase === "listening" ? (
          <Send className="w-4 h-4 sm:w-5 sm:h-5" />
        ) : busy ? (
          <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
        ) : (
          <Mic className="w-4 h-4 sm:w-5 sm:h-5" />
        )}
      </button>

      {/* A sheet on phones, a card under the header elsewhere. Rendered into the
          body because the header's backdrop filter would otherwise become its
          frame of reference and push it off the screen. */}
      {isPanelOpen &&
        createPortal(
          <section
            aria-label={ASSISTANT_NAME}
            className="fixed bottom-0 sm:bottom-auto sm:top-20 left-0 sm:left-auto right-0 sm:right-4 w-full sm:w-96 bg-[#050A14]/98 border-t sm:border border-cyan-500/30 shadow-xl z-50 pb-[env(safe-area-inset-bottom,0px)]"
            style={{ fontFamily: "Space Grotesk, sans-serif" }}
          >
            <div className="flex items-center gap-2 px-4 py-2 border-b border-cyan-500/20 bg-cyan-950/30">
              <h2 className="flex-1 text-xs font-bold text-cyan-300">
                {ASSISTANT_NAME}
              </h2>
              <select
                value={model}
                onChange={event =>
                  setModel(event.target.value as AssistantModel)
                }
                disabled={busy}
                className="w-32 text-xs px-2 py-1 bg-cyan-950/50 border border-cyan-500/30 text-cyan-300 disabled:opacity-50"
                aria-label="AI model"
              >
                <option value="gemini">Gemini 3 Flash</option>
                <option value="gpt">GPT-5.2 Instant</option>
                <option value="claude">Claude 3.5 Sonnet</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  dismiss();
                  setIsWakeHintOpen(false);
                }}
                className="p-1.5 text-cyan-400 hover:text-white"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-4 max-h-[50vh] overflow-y-auto overscroll-contain text-white/90">
              {/* The server reads answers in the live voice for the owner only. */}
              {isOwner && (
                <label className="flex items-center gap-2 text-xs text-cyan-400/80">
                  Voice (only you)
                  <select
                    value={voice}
                    onChange={event =>
                      setVoice(event.target.value as LiveVoice)
                    }
                    disabled={busy}
                    className="flex-1 px-2 py-1 bg-cyan-950/50 border border-cyan-500/30 text-cyan-300 disabled:opacity-50"
                  >
                    {LIVE_VOICES.map(({ id, label }) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {question && (
                <div>
                  <p className="text-xs text-cyan-400/80">You asked</p>
                  <p className="mt-1 text-sm">{question}</p>
                </div>
              )}

              <div role="status" className="space-y-3">
                {phase === "idle" && !wakeWordError && (
                  <p>
                    {isWakeWordListening
                      ? `Say “${ASSISTANT_NAME}”, then ask your question.`
                      : "Allow the microphone if your browser asks."}
                  </p>
                )}
                {phase === "starting" && (
                  <p>Allow the microphone if your browser asks.</p>
                )}
                {phase === "listening" && (
                  <>
                    <p className="text-base text-white">
                      Listening. Ask your question.
                    </p>
                    <p className="text-sm text-cyan-100/70">
                      It is sent when you pause.
                    </p>
                  </>
                )}
                {phase === "transcribing" && (
                  <Working>Turning your question into text…</Working>
                )}
                {phase === "thinking" && (
                  <Working>Thinking about the answer…</Working>
                )}
                {phase === "answered" && (
                  <p className="text-sm leading-relaxed text-cyan-100">
                    {answer}
                  </p>
                )}
                {phase === "limit" && (
                  <p>
                    You have used your free questions: {freeVoice.limit} per{" "}
                    {freeVoice.per}. Pro gives you up to {paidVoice.limit} every{" "}
                    {paidVoice.per}.
                  </p>
                )}
                {phase === "failed" && <p className="text-red-300">{error}</p>}
                {phase === "idle" && wakeWordError && (
                  <p className="text-red-300">{wakeWordError}</p>
                )}
              </div>

              {phase === "listening" && (
                <>
                  <div className="flex items-center gap-1 h-8" aria-hidden>
                    {LEVEL_BAR_PROFILE.map((weight, i) => (
                      <div
                        key={i}
                        className="w-1.5 bg-cyan-400 rounded-full transition-all duration-75"
                        style={{
                          height: `${Math.min(32, Math.max(4, level * weight))}px`,
                        }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={toggle}
                    className={PANEL_BUTTON}
                  >
                    <Send size={14} />
                    Send now
                  </button>
                </>
              )}

              {phase === "answered" && sources.length > 0 && (
                <div>
                  <p className="text-xs text-cyan-400/80">From the news</p>
                  <ul className="mt-1 space-y-1 text-sm">
                    {sources.map(({ title, url }) => (
                      <li key={url}>
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline hover:text-white"
                        >
                          {title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {phase === "answered" && didVoiceFail && (
                <p className="text-sm text-cyan-100/70">
                  The live voice did not answer, so your browser is reading.
                </p>
              )}

              {phase === "answered" && (
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={toggle}
                    className={PANEL_BUTTON}
                  >
                    <Mic size={14} />
                    Ask another
                  </button>
                  {isSpeaking && (
                    <button
                      type="button"
                      onClick={stopSpeaking}
                      className={PANEL_BUTTON}
                    >
                      Stop reading
                    </button>
                  )}
                  {isSoundOff && (
                    <p className="text-sm text-cyan-100/70">
                      Sound is off, so answers are not read aloud.
                    </p>
                  )}
                </div>
              )}

              {phase === "limit" && (
                <Link href="/pricing" className={PANEL_BUTTON}>
                  See Pro
                </Link>
              )}

              {phase === "failed" && (
                <button type="button" onClick={retry} className={PANEL_BUTTON}>
                  Try again
                </button>
              )}

              <p className="border-t border-cyan-500/15 pt-3 text-xs text-cyan-100/60">
                We turn your recording into text and do not keep it.{" "}
                <Link href="/privacy" className="underline hover:text-white">
                  Privacy
                </Link>
              </p>
            </div>
          </section>,
          document.body
        )}
    </div>
  );
}

function Working({ children }: { children: string }) {
  return (
    <p className="flex items-center gap-2">
      <Loader2 size={16} className="animate-spin text-cyan-400" />
      {children}
    </p>
  );
}
