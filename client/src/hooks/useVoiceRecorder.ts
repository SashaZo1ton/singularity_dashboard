import { useCallback, useEffect, useRef, useState } from "react";
import { createSilenceDetector, type AutoStop } from "@/lib/silenceDetector";

export interface Recording {
  audioBase64: string;
  mimeType: "audio/webm" | "audio/mp4";
}

interface Session {
  recorder: MediaRecorder;
  chunks: Blob[];
  mimeType: Recording["mimeType"];
  release: () => void;
}

const LEVEL_INTERVAL_MS = 100;

/**
 * Microphone recording for one question at a time.
 *
 * `onAutoStop` fires when the speaker has gone quiet; the caller then decides
 * between `stop` (keep the audio) and `cancel` (drop it).
 */
export function useVoiceRecorder(onAutoStop: (reason: AutoStop) => void) {
  const [level, setLevel] = useState(0);
  const sessionRef = useRef<Session | null>(null);
  const onAutoStopRef = useRef(onAutoStop);

  useEffect(() => {
    onAutoStopRef.current = onAutoStop;
  }, [onAutoStop]);

  /** Resolves once recording; rejects when the microphone is unavailable. */
  const start = useCallback(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
    });

    const context = new AudioContext();
    let timer: number | undefined;
    const release = () => {
      window.clearInterval(timer);
      stream.getTracks().forEach(track => track.stop());
      // Browsers allow only a handful of open contexts per page.
      void context.close();
      setLevel(0);
    };

    try {
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "audio/mp4";
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: Blob[] = [];
      recorder.ondataavailable = event => {
        if (event.data.size > 0) chunks.push(event.data);
      };

      const analyser = context.createAnalyser();
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      const detect = createSilenceDetector(performance.now());

      // An interval, not animation frames: those stop in a background tab.
      timer = window.setInterval(() => {
        analyser.getFloatTimeDomainData(samples);
        const loudness = Math.sqrt(
          samples.reduce((sum, s) => sum + s * s, 0) / samples.length
        );
        setLevel(Math.min(100, loudness * 250));

        const reason = detect(loudness, performance.now());
        if (reason) {
          window.clearInterval(timer);
          onAutoStopRef.current(reason);
        }
      }, LEVEL_INTERVAL_MS);

      recorder.start(LEVEL_INTERVAL_MS);
      sessionRef.current = { recorder, chunks, mimeType, release };
    } catch (error) {
      release();
      throw error;
    }
  }, []);

  /** Ends the recording and returns it, or null if there is none. */
  const stop = useCallback(async (): Promise<Recording | null> => {
    const session = sessionRef.current;
    if (!session) return null;
    sessionRef.current = null;

    const { recorder, chunks, mimeType, release } = session;
    await new Promise<void>(resolve => {
      if (recorder.state === "inactive") return resolve();
      recorder.onstop = () => resolve();
      recorder.stop();
    });
    release();

    const audioBase64 = await toBase64(new Blob(chunks, { type: mimeType }));
    return audioBase64 ? { audioBase64, mimeType } : null;
  }, []);

  const cancel = useCallback(() => {
    const session = sessionRef.current;
    sessionRef.current = null;
    if (session?.recorder.state === "recording") session.recorder.stop();
    session?.release();
  }, []);

  useEffect(() => cancel, [cancel]);

  return { level, start, stop, cancel };
}

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    // A data URL is "data:audio/webm;base64,<data>".
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
