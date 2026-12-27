import { useEffect, useRef, useState, useCallback } from "react";

export function useAudioEngine() {
  const audioContextRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const musicAudioRef = useRef<HTMLAudioElement | null>(null);

  const MUSIC_URL =
    "https://files.manuscdn.com/user_upload_by_module/session_file/310419663030501968/zMWjGfQbtRpkNWut.mp3";
  const MUSIC_VOLUME = 0.3;
  const DUCK_VOLUME = 0.08;

  const [isMuted, setIsMuted] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [musicVolume, setMusicVolumeState] = useState(MUSIC_VOLUME);
  const musicVolumeRef = useRef(MUSIC_VOLUME);

  // Initialize Web Audio API context for synth sounds only
  const initAudio = useCallback(() => {
    if (audioContextRef.current) return;

    const AudioContextClass =
      window.AudioContext ||
      // Safari before 14.1 only has the prefixed constructor.
      (window as Window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioContextClass();
    audioContextRef.current = ctx;

    if (ctx.state === "suspended") {
      ctx.resume();
    }

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.3;
    masterGain.connect(ctx.destination);
    masterGainRef.current = masterGain;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.connect(masterGain);
    analyserRef.current = analyser;

    setIsInitialized(true);
    setIsMuted(false);
  }, []);

  const getAudioData = useCallback(() => {
    if (!analyserRef.current) return new Uint8Array(0);
    const bufferLength = analyserRef.current.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    analyserRef.current.getByteFrequencyData(dataArray);
    return dataArray;
  }, []);

  const playHoverSound = useCallback(() => {
    if (!audioContextRef.current || !analyserRef.current || isMuted) return;
    const ctx = audioContextRef.current;

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.05);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

    osc.connect(gain);
    gain.connect(analyserRef.current);

    osc.start();
    osc.stop(ctx.currentTime + 0.05);
  }, [isMuted]);

  // Duck music volume — uses plain HTML5 Audio volume (no Web Audio API needed)
  const duckMusic = useCallback(() => {
    if (!musicAudioRef.current) return;
    // Smooth volume transition
    const audio = musicAudioRef.current;
    const startVol = audio.volume;
    const targetVol = DUCK_VOLUME;
    const steps = 10;
    const stepTime = 100 / steps;
    let step = 0;
    const interval = setInterval(() => {
      step++;
      audio.volume = startVol + (targetVol - startVol) * (step / steps);
      if (step >= steps) clearInterval(interval);
    }, stepTime);
  }, []);

  // Set music volume from slider
  const setMusicVolume = useCallback(
    (vol: number) => {
      const clamped = Math.max(0, Math.min(1, vol));
      musicVolumeRef.current = clamped;
      setMusicVolumeState(clamped);
      if (musicAudioRef.current && !isMuted) {
        musicAudioRef.current.volume = clamped;
      }
    },
    [isMuted]
  );

  // Restore music volume
  const restoreMusic = useCallback(() => {
    if (!musicAudioRef.current) return;
    const audio = musicAudioRef.current;
    const startVol = audio.volume;
    const targetVol = musicVolumeRef.current;
    const steps = 15;
    const stepTime = 300 / steps;
    let step = 0;
    const interval = setInterval(() => {
      step++;
      audio.volume = startVol + (targetVol - startVol) * (step / steps);
      if (step >= steps) clearInterval(interval);
    }, stepTime);
  }, []);

  const speakTime = useCallback(
    (years: number, days: number, hours: number, minutes: number) => {
      if (isMuted) return;

      duckMusic();

      const text = `Time remaining to Singularity: ${years} years, ${days} days, ${hours} hours, and ${minutes} minutes.`;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 0.8;
      utterance.volume = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const roboticVoice = voices.find(
        v =>
          v.name.includes("Google US English") ||
          v.name.includes("Samantha") ||
          v.name.includes("Daniel")
      );
      if (roboticVoice) utterance.voice = roboticVoice;

      utterance.onend = () => restoreMusic();
      utterance.onerror = () => restoreMusic();

      window.speechSynthesis.speak(utterance);
    },
    [isMuted, duckMusic, restoreMusic]
  );

  const speakMetrics = useCallback(
    (title: string, metrics: { label: string; value: string }[]) => {
      if (isMuted) return;

      duckMusic();

      const metricsText = metrics
        .map(m => `${m.label} is ${m.value}`)
        .join(". ");
      const text = `Analyzing ${title}. ${metricsText}`;

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      utterance.pitch = 0.9;
      utterance.volume = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const roboticVoice = voices.find(
        v =>
          v.name.includes("Google US English") ||
          v.name.includes("Samantha") ||
          v.name.includes("Daniel")
      );
      if (roboticVoice) utterance.voice = roboticVoice;

      utterance.onend = () => restoreMusic();
      utterance.onerror = () => restoreMusic();

      window.speechSynthesis.speak(utterance);
    },
    [isMuted, duckMusic, restoreMusic]
  );

  const playTickSound = useCallback(() => {
    if (!audioContextRef.current || !analyserRef.current || isMuted) return;
    const ctx = audioContextRef.current;

    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1200, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.02);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.02, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.02);

    osc.connect(gain);
    gain.connect(analyserRef.current);

    osc.start();
    osc.stop(ctx.currentTime + 0.02);
  }, [isMuted]);

  const playClickSound = useCallback(() => {
    if (!audioContextRef.current || !analyserRef.current || isMuted) return;
    const ctx = audioContextRef.current;

    const osc = ctx.createOscillator();
    osc.type = "square";
    osc.frequency.setValueAtTime(2000, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(500, ctx.currentTime + 0.1);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);

    osc.connect(gain);
    gain.connect(analyserRef.current);

    osc.start();
    osc.stop(ctx.currentTime + 0.1);
  }, [isMuted]);

  const playModalOpenSound = useCallback(() => {
    if (!audioContextRef.current || !analyserRef.current || isMuted) return;
    const ctx = audioContextRef.current;

    const osc1 = ctx.createOscillator();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(100, ctx.currentTime);
    osc1.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.3);

    const gain1 = ctx.createGain();
    gain1.gain.setValueAtTime(0.2, ctx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);

    const osc2 = ctx.createOscillator();
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(2000, ctx.currentTime);
    osc2.frequency.linearRampToValueAtTime(4000, ctx.currentTime + 0.2);

    const gain2 = ctx.createGain();
    gain2.gain.setValueAtTime(0.05, ctx.currentTime);
    gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);

    osc1.connect(gain1);
    gain1.connect(analyserRef.current);
    osc2.connect(gain2);
    gain2.connect(analyserRef.current);

    osc1.start();
    osc1.stop(ctx.currentTime + 0.3);
    osc2.start();
    osc2.stop(ctx.currentTime + 0.2);
  }, [isMuted]);

  const playModalCloseSound = useCallback(() => {
    if (!audioContextRef.current || !analyserRef.current || isMuted) return;
    const ctx = audioContextRef.current;

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(400, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.2);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);

    osc.connect(gain);
    gain.connect(analyserRef.current);

    osc.start();
    osc.stop(ctx.currentTime + 0.2);
  }, [isMuted]);

  // Start background music using plain HTML5 Audio — NO crossOrigin, NO Web Audio API connection
  // This avoids CORS issues completely since the CDN doesn't return CORS headers
  const startMusic = useCallback(() => {
    if (!musicAudioRef.current) {
      const music = new Audio();
      // DO NOT set crossOrigin — the CDN doesn't support CORS headers
      // Without crossOrigin, browser loads audio normally without CORS preflight
      music.loop = true;
      music.volume = musicVolumeRef.current;
      music.preload = "auto";
      musicAudioRef.current = music;

      // Set src after configuring — triggers load
      music.src = MUSIC_URL;

      music.addEventListener(
        "canplaythrough",
        () => {
          console.info("[Audio] Music ready to play");
        },
        { once: true }
      );

      music.addEventListener("error", () => {
        console.warn(
          "[Audio] Music load error:",
          music.error?.message || "unknown"
        );
        musicAudioRef.current = null;
      });

      const playPromise = music.play();
      if (playPromise) {
        playPromise
          .then(() => {
            console.info("[Audio] Music playing successfully");
          })
          .catch(e => {
            console.warn(
              "[Audio] Music autoplay blocked, will retry on interaction:",
              e.message
            );
            // Don't null out the ref — we'll retry on next interaction
          });
      }
    } else if (musicAudioRef.current.paused) {
      musicAudioRef.current.play().catch(e => {
        console.warn("[Audio] Music resume failed:", e.message);
      });
    }
  }, []);

  const playSystemVoice = useCallback(() => {
    if (isMuted) return;

    // Start background music
    startMusic();

    // Duck music for voice
    duckMusic();

    // Play JARVIS system init voice
    const audio = new Audio("/audio/system_init.wav");
    audio.volume = 0.8;

    audio.onended = () => restoreMusic();
    audio.onerror = () => {
      console.warn("[Audio] system_init.wav not found, restoring music");
      restoreMusic();
    };

    audio.play().catch(e => {
      console.warn("[Audio] Voice play failed:", e.message);
      restoreMusic();
    });
  }, [isMuted, startMusic, duckMusic, restoreMusic]);

  const speakText = useCallback(
    (text: string) => {
      if (isMuted) return;

      window.speechSynthesis.cancel();
      duckMusic();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      utterance.pitch = 0.85;
      utterance.volume = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const roboticVoice = voices.find(
        v =>
          v.name.includes("Google US English") ||
          v.name.includes("Samantha") ||
          v.name.includes("Daniel") ||
          v.name.includes("Alex")
      );
      if (roboticVoice) utterance.voice = roboticVoice;

      utterance.onstart = () => setIsSpeaking(true);

      utterance.onend = () => {
        setIsSpeaking(false);
        restoreMusic();
      };

      utterance.onerror = () => {
        setIsSpeaking(false);
        restoreMusic();
      };

      window.speechSynthesis.speak(utterance);
    },
    [isMuted, duckMusic, restoreMusic]
  );

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    restoreMusic();
  }, [restoreMusic]);

  const toggleMute = useCallback(() => {
    if (!audioContextRef.current) {
      // First click — initialize everything
      initAudio();
      // Start music after init
      setTimeout(() => startMusic(), 100);
      return;
    }

    if (audioContextRef.current.state === "suspended") {
      audioContextRef.current.resume();
    }

    const newMutedState = !isMuted;
    setIsMuted(newMutedState);

    // Mute/unmute synth sounds via Web Audio API
    if (masterGainRef.current) {
      masterGainRef.current.gain.setTargetAtTime(
        newMutedState ? 0 : 0.3,
        audioContextRef.current.currentTime,
        0.1
      );
    }

    // Mute/unmute music via HTML5 Audio volume
    if (newMutedState) {
      if (musicAudioRef.current && !musicAudioRef.current.paused) {
        musicAudioRef.current.pause();
      }
    } else {
      if (musicAudioRef.current && musicAudioRef.current.paused) {
        musicAudioRef.current
          .play()
          .catch(e => console.warn("[Audio] Resume failed:", e.message));
      } else if (!musicAudioRef.current) {
        startMusic();
      }
    }
  }, [isMuted, initAudio, startMusic]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (musicAudioRef.current) {
        musicAudioRef.current.pause();
        musicAudioRef.current.src = "";
        musicAudioRef.current = null;
      }
      if (
        audioContextRef.current &&
        audioContextRef.current.state !== "closed"
      ) {
        audioContextRef.current.close();
      }
    };
  }, []);

  return {
    initAudio,
    musicVolume,
    setMusicVolume,
    playHoverSound,
    playClickSound,
    playTickSound,
    playSystemVoice,
    playModalOpenSound,
    playModalCloseSound,
    speakTime,
    speakMetrics,
    speakText,
    stopSpeaking,
    isSpeaking,
    toggleMute,
    getAudioData,
    isMuted,
    isInitialized,
  };
}
