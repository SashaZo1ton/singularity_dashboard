import { useEffect, useRef, useState } from 'react';

export function useAudioEngine() {
  const audioContextRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const ambientOscillatorsRef = useRef<OscillatorNode[]>([]);
  const musicAudioRef = useRef<HTMLAudioElement | null>(null);
  const musicTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [isMuted, setIsMuted] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);

  const initAudio = () => {
    if (audioContextRef.current) return;

    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioContextClass();
    audioContextRef.current = ctx;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.3; // Master volume
    masterGain.connect(ctx.destination);
    masterGainRef.current = masterGain;

    setIsInitialized(true);
    setIsMuted(false);
    startAmbient();
  };

  const startAmbient = () => {
    if (!audioContextRef.current || !masterGainRef.current) return;
    const ctx = audioContextRef.current;

    // Low frequency drone (Sub-bass)
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = 50;
    const gain1 = ctx.createGain();
    gain1.gain.value = 0.15;
    osc1.connect(gain1);
    gain1.connect(masterGainRef.current);
    osc1.start();

    // Mid frequency texture (Sawtooth with filter)
    const osc2 = ctx.createOscillator();
    osc2.type = 'sawtooth';
    osc2.frequency.value = 120;
    const filter2 = ctx.createBiquadFilter();
    filter2.type = 'lowpass';
    filter2.frequency.value = 200;
    const gain2 = ctx.createGain();
    gain2.gain.value = 0.05;
    
    // LFO for filter modulation
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.1; // Slow pulse
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 50;
    lfo.connect(lfoGain);
    lfoGain.connect(filter2.frequency);
    lfo.start();

    osc2.connect(filter2);
    filter2.connect(gain2);
    gain2.connect(masterGainRef.current);
    osc2.start();

    ambientOscillatorsRef.current = [osc1, osc2, lfo];
  };

  const playHoverSound = () => {
    if (!audioContextRef.current || !masterGainRef.current || isMuted) return;
    const ctx = audioContextRef.current;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.05);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

    osc.connect(gain);
    gain.connect(masterGainRef.current);

    osc.start();
    osc.stop(ctx.currentTime + 0.05);
  };

  const playClickSound = () => {
    if (!audioContextRef.current || !masterGainRef.current || isMuted) return;
    const ctx = audioContextRef.current;

    // High tech chirp
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(2000, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(500, ctx.currentTime + 0.1);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);

    osc.connect(gain);
    gain.connect(masterGainRef.current);

    osc.start();
    osc.stop(ctx.currentTime + 0.1);
  };

  const playSystemVoice = () => {
    if (isMuted) return;
    
    // Duck music volume if playing
    if (musicAudioRef.current && !musicAudioRef.current.paused) {
      // Smoothly lower volume to 20%
      const fadeOut = setInterval(() => {
        if (musicAudioRef.current && musicAudioRef.current.volume > 0.1) {
          musicAudioRef.current.volume = Math.max(0.1, musicAudioRef.current.volume - 0.05);
        } else {
          clearInterval(fadeOut);
        }
      }, 50);
    }

    // Play JARVIS voice
    const audio = new Audio('/audio/system_init.wav');
    audio.volume = 0.8;
    
    audio.onended = () => {
      // Restore music volume after voice ends
      if (musicAudioRef.current && !musicAudioRef.current.paused) {
        const fadeIn = setInterval(() => {
          if (musicAudioRef.current && musicAudioRef.current.volume < 0.3) {
            musicAudioRef.current.volume = Math.min(0.3, musicAudioRef.current.volume + 0.05);
          } else {
            clearInterval(fadeIn);
          }
        }, 100);
      }
    };

    audio.play().catch(e => console.log("Audio play failed", e));

    // Schedule background music to start immediately (or keep playing if already started)
    // User requested "moderately playing music"
    if (!musicAudioRef.current) {
      const music = new Audio('/sounds/Schuro-FeelMe.mp3');
      music.volume = 0.3; // Moderate volume
      music.loop = true;
      musicAudioRef.current = music;
      
      // Start playing immediately if not muted
      if (!isMuted) {
        music.play().catch(e => console.log("Music play failed", e));
      }
    }
  };

  const toggleMute = () => {
    if (!audioContextRef.current) {
      initAudio();
      return;
    }
    
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }

    const newMutedState = !isMuted;
    setIsMuted(newMutedState);
    
    if (masterGainRef.current) {
      masterGainRef.current.gain.setTargetAtTime(newMutedState ? 0 : 0.3, audioContextRef.current.currentTime, 0.1);
    }

    // Handle music mute state
    if (musicAudioRef.current) {
      musicAudioRef.current.muted = newMutedState;
      if (!newMutedState && musicAudioRef.current.paused) {
        musicAudioRef.current.play().catch(e => console.log("Resume music failed", e));
      }
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (musicTimeoutRef.current) clearTimeout(musicTimeoutRef.current);
      if (musicAudioRef.current) {
        musicAudioRef.current.pause();
        musicAudioRef.current = null;
      }
    };
  }, []);

  return {
    initAudio,
    playHoverSound,
    playClickSound,
    playSystemVoice,
    toggleMute,
    isMuted,
    isInitialized
  };
}
