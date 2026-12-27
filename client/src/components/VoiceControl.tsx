import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { Link } from "wouter";
import { Mic, Loader2, Volume2, X, Radio, CircleOff } from "lucide-react";
import { useVoiceRecorder } from "@/hooks/useVoiceRecorder";
import { useWakeWord } from "@/hooks/useWakeWord";
import { trpc } from "@/lib/trpc";
import { useAudioEngine } from "@/hooks/useAudioEngine";
import { useSession } from "@/hooks/useSession";
import { ASSISTANT_NAME } from "@shared/assistant";
import { JARVIS_LIMITS } from "@shared/plans";

/**
 * Bar heights for the idle "listening for wake word" indicator, in px.
 * Fixed rather than randomised so the bars stay put across re-renders — the
 * CSS `animate-pulse` supplies the motion.
 */
const IDLE_BAR_HEIGHTS = [10, 16, 12, 18, 9];

/**
 * Per-bar weights for the recording level meter. A static asymmetric profile
 * scaled by the live `audioLevel` reads as a spectrum without making render
 * impure — the amplitude is real, only the shape is fixed.
 */
const LEVEL_BAR_PROFILE = [
  0.35, 0.55, 0.78, 0.94, 1.0, 0.88, 0.72, 0.9, 0.98, 0.7, 0.5, 0.32,
];

const freeVoice = JARVIS_LIMITS.free.voice;
const paidVoice = JARVIS_LIMITS.paid.voice;

interface VoiceControlProps {
  onResponse?: (response: string) => void;
  className?: string;
}

export function VoiceControl({
  onResponse,
  className = "",
}: VoiceControlProps) {
  const {
    state,
    startRecording,
    stopRecording,
    cancelRecording,
    audioLevel,
    error,
  } = useVoiceRecorder();
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastTranscription, setLastTranscription] = useState<string | null>(
    null
  );
  const [lastResponse, setLastResponse] = useState<string | null>(null);
  const [isLimitReached, setIsLimitReached] = useState(false);
  const { user } = useSession();
  const [showPanel, setShowPanel] = useState(false);
  const [wakeWordEnabled, setWakeWordEnabled] = useState(false);
  const [selectedModel, setSelectedModel] = useState<
    "gpt" | "gemini" | "claude"
  >("gemini");
  const { speakText, isSpeaking, stopSpeaking } = useAudioEngine();

  // Wake word detection callback
  const handleWakeWordDetected = useCallback(async () => {
    setShowPanel(true);
    setLastTranscription(null);
    setLastResponse(null);

    setTimeout(async () => {
      await startRecording();
    }, 300);
  }, [startRecording]);

  const {
    isListening: isWakeWordListening,
    startListening: startWakeWord,
    stopListening: stopWakeWord,
    error: wakeWordError,
  } = useWakeWord(handleWakeWordDetected);

  const processVoiceMutation = trpc.jarvis.processVoice.useMutation({
    onMutate: () => setIsLimitReached(false),
    onSuccess: data => {
      setLastTranscription(data.transcription);
      setLastResponse(data.response);
      setIsProcessing(false);

      speakText(data.response);

      if (onResponse) {
        onResponse(data.response);
      }

      if (wakeWordEnabled) {
        setTimeout(() => {
          startWakeWord();
        }, 3000);
      }
    },
    onError: error => {
      console.error("Voice processing error:", error);
      setIsProcessing(false);
      // Subscribers get the server's message: there is no larger plan to offer.
      if (error.data?.code === "TOO_MANY_REQUESTS" && user?.plan !== "paid") {
        setIsLimitReached(true);
      } else {
        setLastResponse(`Error: ${error.message}`);
      }

      if (wakeWordEnabled) {
        setTimeout(() => {
          startWakeWord();
        }, 2000);
      }
    },
  });

  const handleMicClick = useCallback(async () => {
    if (state === "recording") {
      const audioBase64 = await stopRecording();
      if (audioBase64) {
        setIsProcessing(true);
        setShowPanel(true);

        if (wakeWordEnabled) {
          stopWakeWord();
        }
        processVoiceMutation.mutate({
          audioBase64,
          mimeType: "audio/webm",
          model: selectedModel,
        });
      }
    } else if (state === "idle" && !isProcessing) {
      setLastTranscription(null);
      setLastResponse(null);
      setIsLimitReached(false);
      setShowPanel(true);

      if (wakeWordEnabled) {
        stopWakeWord();
      }

      await startRecording();
    }
  }, [
    state,
    isProcessing,
    stopRecording,
    startRecording,
    processVoiceMutation,
    wakeWordEnabled,
    stopWakeWord,
    selectedModel,
  ]);

  const handleCancel = useCallback(() => {
    if (state === "recording") {
      cancelRecording();
    }
    if (isSpeaking) {
      stopSpeaking();
    }
    setShowPanel(false);
    setIsProcessing(false);

    if (wakeWordEnabled && !isWakeWordListening) {
      startWakeWord();
    }
  }, [
    state,
    cancelRecording,
    isSpeaking,
    stopSpeaking,
    wakeWordEnabled,
    isWakeWordListening,
    startWakeWord,
  ]);

  // Toggle wake word listening
  const toggleWakeWord = useCallback(() => {
    if (wakeWordEnabled) {
      stopWakeWord();
      setWakeWordEnabled(false);
    } else {
      startWakeWord();
      setWakeWordEnabled(true);
    }
  }, [wakeWordEnabled, startWakeWord, stopWakeWord]);

  // Keyboard shortcut: Hold Space to record (desktop only)
  useEffect(() => {
    let spacePressed = false;

    const handleKeyDown = async (e: KeyboardEvent) => {
      if (
        e.code === "Space" &&
        !spacePressed &&
        state === "idle" &&
        !isProcessing
      ) {
        if (e.target === document.body) {
          e.preventDefault();
        }
        spacePressed = true;
        setShowPanel(true);

        if (wakeWordEnabled) {
          stopWakeWord();
        }

        await startRecording();
      }
    };

    const handleKeyUp = async (e: KeyboardEvent) => {
      if (e.code === "Space" && spacePressed && state === "recording") {
        spacePressed = false;
        const audioBase64 = await stopRecording();
        if (audioBase64) {
          setIsProcessing(true);
          processVoiceMutation.mutate({
            audioBase64,
            mimeType: "audio/webm",
            model: selectedModel,
          });
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [
    state,
    isProcessing,
    startRecording,
    stopRecording,
    processVoiceMutation,
    wakeWordEnabled,
    stopWakeWord,
    selectedModel,
  ]);

  return (
    <div className={`relative flex items-center gap-1 sm:gap-2 ${className}`}>
      {/* Wake Word Toggle Button */}
      <button
        onClick={toggleWakeWord}
        className={`
          relative w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center
          transition-all duration-300 transform active:scale-95
          ${
            wakeWordEnabled
              ? isWakeWordListening
                ? "bg-green-500/30 border-green-500/50"
                : "bg-yellow-500/30 border-yellow-500/50"
              : "bg-gray-500/20 border-gray-500/30 hover:bg-gray-500/30"
          }
          border backdrop-blur-sm
        `}
        title={
          wakeWordEnabled
            ? `Stop listening for "${ASSISTANT_NAME}"`
            : `Listen for "${ASSISTANT_NAME}"`
        }
      >
        {wakeWordEnabled ? (
          <Radio
            className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isWakeWordListening ? "text-green-400 animate-pulse" : "text-yellow-400"}`}
          />
        ) : (
          <CircleOff className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400" />
        )}

        {/* Listening indicator pulse */}
        {isWakeWordListening && (
          <div className="absolute inset-0 rounded-full border border-green-400/50 animate-ping" />
        )}
      </button>

      {/* Main Mic Button */}
      <button
        onClick={handleMicClick}
        disabled={isProcessing}
        className={`
          relative w-9 h-9 sm:w-12 sm:h-12 rounded-full flex items-center justify-center
          transition-all duration-300 transform active:scale-95
          ${
            state === "recording"
              ? "bg-red-500/80 scale-110 animate-pulse"
              : isProcessing
                ? "bg-cyan-500/50 cursor-wait"
                : "bg-cyan-500/20 hover:bg-cyan-500/40 hover:scale-105"
          }
          border border-cyan-500/50 backdrop-blur-sm
        `}
        title={
          state === "recording"
            ? "Click to stop"
            : `Click or hold Space to ask ${ASSISTANT_NAME}`
        }
      >
        {isProcessing ? (
          <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-400 animate-spin" />
        ) : state === "recording" ? (
          <Mic className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
        ) : (
          <Mic className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-400" />
        )}

        {/* Audio Level Ring */}
        {state === "recording" && (
          <div
            className="absolute inset-0 rounded-full border-2 border-red-400 animate-ping"
            style={{
              opacity: audioLevel / 100,
              transform: `scale(${1 + audioLevel / 200})`,
            }}
          />
        )}

        {/* Speaking Indicator */}
        {isSpeaking && (
          <div className="absolute -top-1 -right-1 w-3.5 h-3.5 sm:w-4 sm:h-4 bg-green-500 rounded-full flex items-center justify-center animate-pulse">
            <Volume2 className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-white" />
          </div>
        )}
      </button>

      {/* A sheet on phones, a card under the header elsewhere. Rendered into the
          body because the header's backdrop filter would otherwise become its
          frame of reference and push it off the screen. */}
      {showPanel &&
        createPortal(
          <div className="fixed bottom-0 sm:bottom-auto sm:top-20 left-0 sm:left-auto right-0 sm:right-4 w-full sm:w-80 bg-[#050A14]/98 sm:bg-[#050A14]/95 border-t sm:border border-cyan-500/30 sm:rounded-lg backdrop-blur-md shadow-xl overflow-hidden z-50">
            {/* Header */}
            <div className="flex items-center justify-between px-3 sm:px-3 py-2.5 sm:py-2 border-b border-cyan-500/20 bg-cyan-950/30">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <div
                  className={`w-2 h-2 rounded-full flex-shrink-0 ${
                    state === "recording"
                      ? "bg-red-500 animate-pulse"
                      : isProcessing
                        ? "bg-yellow-500 animate-pulse"
                        : isSpeaking
                          ? "bg-green-500 animate-pulse"
                          : isWakeWordListening
                            ? "bg-green-500"
                            : "bg-cyan-500"
                  }`}
                />
                <span className="text-[10px] sm:text-[10px] text-cyan-400 tracking-widest font-bold truncate">
                  {state === "recording"
                    ? "LISTENING..."
                    : isProcessing
                      ? "PROCESSING..."
                      : isSpeaking
                        ? "SPEAKING"
                        : isWakeWordListening
                          ? "AWAITING WAKE WORD"
                          : ASSISTANT_NAME}
                </span>
                {/* Model Selector */}
                <select
                  value={selectedModel}
                  onChange={e =>
                    setSelectedModel(
                      e.target.value as "gpt" | "gemini" | "claude"
                    )
                  }
                  disabled={state === "recording" || isProcessing}
                  className="ml-auto text-[9px] px-2 py-0.5 rounded bg-cyan-950/50 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-950/70 disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
                  title="Select AI Model"
                >
                  <option value="gemini">Gemini 3 Flash</option>
                  <option value="gpt">GPT-5.2 Instant</option>
                  <option value="claude">Claude 3.5 Sonnet</option>
                </select>
              </div>
              <button
                onClick={handleCancel}
                className="p-1.5 sm:p-1 hover:bg-cyan-500/20 rounded transition-colors ml-2 active:scale-95"
              >
                <X className="w-5 h-5 sm:w-4 sm:h-4 text-cyan-500" />
              </button>
            </div>

            {/* Content */}
            <div className="p-3 sm:p-3 space-y-3 max-h-[50vh] sm:max-h-60 overflow-y-auto overscroll-contain">
              {/* Wake Word Status */}
              {wakeWordEnabled &&
                isWakeWordListening &&
                !state &&
                !isProcessing &&
                !isSpeaking && (
                  <div className="flex items-center justify-center gap-2 py-2">
                    <div className="flex gap-1">
                      {IDLE_BAR_HEIGHTS.map((height, i) => (
                        <div
                          key={i}
                          className="w-1 bg-green-400 rounded-full animate-pulse"
                          style={{
                            height: `${height}px`,
                            animationDelay: `${i * 0.1}s`,
                          }}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-green-400">
                      Say "{ASSISTANT_NAME}"
                    </span>
                  </div>
                )}

              {/* Recording Visualization */}
              {state === "recording" && (
                <div className="flex items-center justify-center gap-1 h-10 sm:h-8">
                  {LEVEL_BAR_PROFILE.map((weight, i) => (
                    <div
                      key={i}
                      className="w-1.5 sm:w-1 bg-cyan-400 rounded-full transition-all duration-75"
                      style={{
                        height: `${Math.max(4, audioLevel * 0.8 * weight)}px`,
                        opacity: 0.5 + audioLevel / 200,
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Transcription */}
              {lastTranscription && (
                <div className="space-y-1">
                  <div className="text-[9px] text-cyan-500/70 tracking-widest">
                    YOUR QUESTION
                  </div>
                  <p className="text-sm text-white/90 font-mono">
                    {lastTranscription}
                  </p>
                </div>
              )}

              {/* Response */}
              {lastResponse && (
                <div className="space-y-1">
                  <div className="text-[9px] text-cyan-500/70 tracking-widest">
                    RESPONSE
                  </div>
                  <p className="text-sm text-cyan-300 leading-relaxed">
                    {lastResponse}
                  </p>
                </div>
              )}

              {isLimitReached && (
                <div className="space-y-3 border border-cyan-500/30 p-3 text-sm text-white/90">
                  <p>
                    You have used your free questions: {freeVoice.limit} per{" "}
                    {freeVoice.per}. Pro gives you up to {paidVoice.limit} every{" "}
                    {paidVoice.per}.
                  </p>
                  <Link
                    href="/pricing"
                    className="inline-block border border-cyan-400/60 px-4 py-2 text-cyan-200 hover:bg-cyan-500/10 hover:text-white"
                  >
                    See Pro
                  </Link>
                </div>
              )}

              {/* Error */}
              {(error || wakeWordError) && (
                <div className="text-sm text-red-400 bg-red-500/10 p-2 rounded border border-red-500/30">
                  {error || wakeWordError}
                </div>
              )}

              {/* Hint */}
              {state === "idle" &&
                !lastResponse &&
                !isLimitReached &&
                !isProcessing &&
                !isWakeWordListening && (
                  <div className="text-center text-[10px] text-cyan-500/50 space-y-1">
                    <div className="hidden sm:block">
                      Hold{" "}
                      <kbd className="px-1.5 py-0.5 bg-cyan-500/20 rounded text-cyan-400">
                        SPACE
                      </kbd>{" "}
                      or click mic
                    </div>
                    <div className="sm:hidden">
                      Tap mic to ask {ASSISTANT_NAME}
                    </div>
                    <div>
                      Enable <Radio className="w-3 h-3 inline" /> to wake it by
                      saying "{ASSISTANT_NAME}"
                    </div>
                  </div>
                )}
            </div>

            {/* Mobile safe area padding */}
            <div className="sm:hidden h-[env(safe-area-inset-bottom,0px)]"></div>
          </div>,
          document.body
        )}
    </div>
  );
}
