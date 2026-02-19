import { useEffect, useRef, useState } from 'react';

export function useAudioEngine() {
  const audioContextRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const musicAudioRef = useRef<HTMLAudioElement | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);

  const [isMuted, setIsMuted] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const initAudio = () => {
    if (audioContextRef.current) return;

    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioContextClass();
    audioContextRef.current = ctx;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.3; // Master volume
    masterGain.connect(ctx.destination);
    masterGainRef.current = masterGain;

    // Create Analyser
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.connect(masterGain);
    analyserRef.current = analyser;

    setIsInitialized(true);
    setIsMuted(false);
  };

  const getAudioData = () => {
    if (!analyserRef.current) return new Uint8Array(0);
    const bufferLength = analyserRef.current.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    analyserRef.current.getByteFrequencyData(dataArray);
    return dataArray;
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

    // Connect to analyser for visualization
    if (analyserRef.current) {
      osc.connect(gain);
      gain.connect(analyserRef.current);
    } else {
      osc.connect(gain);
      gain.connect(masterGainRef.current);
    }

    osc.start();
    osc.stop(ctx.currentTime + 0.05);
  };

  const speakTime = (years: number, days: number, hours: number, minutes: number) => {
    if (isMuted) return;

    // Duck music volume
    if (musicAudioRef.current && !musicAudioRef.current.paused) {
      const fadeOut = setInterval(() => {
        if (musicAudioRef.current && musicAudioRef.current.volume > 0.1) {
          musicAudioRef.current.volume = Math.max(0.1, musicAudioRef.current.volume - 0.05);
        } else {
          clearInterval(fadeOut);
        }
      }, 50);
    }

    const text = `Time remaining to Singularity: ${years} years, ${days} days, ${hours} hours, and ${minutes} minutes.`;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 0.8;
    utterance.volume = 1.0;
    
    // Try to select a robotic/male voice
    const voices = window.speechSynthesis.getVoices();
    const roboticVoice = voices.find(v => v.name.includes('Google US English') || v.name.includes('Samantha') || v.name.includes('Daniel'));
    if (roboticVoice) utterance.voice = roboticVoice;

    utterance.onend = () => {
      // Restore music volume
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

    window.speechSynthesis.speak(utterance);
  };

  const speakMetrics = (title: string, metrics: { label: string; value: string }[]) => {
    if (isMuted) return;

    // Duck music volume
    if (musicAudioRef.current && !musicAudioRef.current.paused) {
      const fadeOut = setInterval(() => {
        if (musicAudioRef.current && musicAudioRef.current.volume > 0.1) {
          musicAudioRef.current.volume = Math.max(0.1, musicAudioRef.current.volume - 0.05);
        } else {
          clearInterval(fadeOut);
        }
      }, 50);
    }

    const metricsText = metrics.map(m => `${m.label} is ${m.value}`).join('. ');
    const text = `Analyzing ${title}. ${metricsText}`;
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    utterance.pitch = 0.9;
    utterance.volume = 1.0;
    
    // Try to select a robotic/male voice
    const voices = window.speechSynthesis.getVoices();
    const roboticVoice = voices.find(v => v.name.includes('Google US English') || v.name.includes('Samantha') || v.name.includes('Daniel'));
    if (roboticVoice) utterance.voice = roboticVoice;

    utterance.onend = () => {
      // Restore music volume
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

    window.speechSynthesis.speak(utterance);
  };

  const playTickSound = () => {
    if (!audioContextRef.current || !masterGainRef.current || isMuted) return;
    const ctx = audioContextRef.current;

    // Mechanical tick sound
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1200, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.02);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.02, ctx.currentTime); // Very quiet
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.02);

    // Connect to analyser for visualization
    if (analyserRef.current) {
      osc.connect(gain);
      gain.connect(analyserRef.current);
    } else {
      osc.connect(gain);
      gain.connect(masterGainRef.current);
    }

    osc.start();
    osc.stop(ctx.currentTime + 0.02);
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

    // Connect to analyser for visualization
    if (analyserRef.current) {
      osc.connect(gain);
      gain.connect(analyserRef.current);
    } else {
      osc.connect(gain);
      gain.connect(masterGainRef.current);
    }

    osc.start();
    osc.stop(ctx.currentTime + 0.1);
  };

  const playModalOpenSound = () => {
    if (!audioContextRef.current || !masterGainRef.current || isMuted) return;
    const ctx = audioContextRef.current;

    // "Data Expand" sound - low frequency sweep up + high frequency sparkle
    
    // Low sweep
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(100, ctx.currentTime);
    osc1.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.3);
    
    const gain1 = ctx.createGain();
    gain1.gain.setValueAtTime(0.2, ctx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);

    // High sparkle
    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(2000, ctx.currentTime);
    osc2.frequency.linearRampToValueAtTime(4000, ctx.currentTime + 0.2);
    
    const gain2 = ctx.createGain();
    gain2.gain.setValueAtTime(0.05, ctx.currentTime);
    gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);

    // Connect
    if (analyserRef.current) {
      osc1.connect(gain1);
      gain1.connect(analyserRef.current);
      osc2.connect(gain2);
      gain2.connect(analyserRef.current);
    } else {
      osc1.connect(gain1);
      gain1.connect(masterGainRef.current);
      osc2.connect(gain2);
      gain2.connect(masterGainRef.current);
    }

    osc1.start();
    osc1.stop(ctx.currentTime + 0.3);
    osc2.start();
    osc2.stop(ctx.currentTime + 0.2);
  };

  const playModalCloseSound = () => {
    if (!audioContextRef.current || !masterGainRef.current || isMuted) return;
    const ctx = audioContextRef.current;

    // "Data Collapse" sound - reverse of open
    
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.2);
    
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);

    if (analyserRef.current) {
      osc.connect(gain);
      gain.connect(analyserRef.current);
    } else {
      osc.connect(gain);
      gain.connect(masterGainRef.current);
    }

    osc.start();
    osc.stop(ctx.currentTime + 0.2);
  };

  const playSystemVoice = () => {
    if (isMuted) return;
    
    // Start background music immediately if not already playing
    if (!musicAudioRef.current) {
      const music = new Audio('https://files.manuscdn.com/user_upload_by_module/session_file/310419663030501968/RuUdXOvWwggXGNUY.mp3');
      music.volume = 0.3; // Moderate volume
      music.loop = true;
      music.crossOrigin = "anonymous"; // Enable CORS for audio analysis
      musicAudioRef.current = music;
      
      // Connect music to analyser if context is ready
      if (audioContextRef.current && analyserRef.current && !sourceNodeRef.current) {
        try {
          const source = audioContextRef.current.createMediaElementSource(music);
          source.connect(analyserRef.current);
          sourceNodeRef.current = source;
        } catch (e) {
          console.warn("Could not connect media element source:", e);
        }
      }
      
      // Start playing immediately if not muted
      if (!isMuted) {
        music.play().catch(e => console.log("Music play failed", e));
      }
    } else if (musicAudioRef.current.paused && !isMuted) {
      musicAudioRef.current.play().catch(e => console.log("Music play failed", e));
    }

    // Duck music volume if playing
    if (musicAudioRef.current && !musicAudioRef.current.paused) {
      // Smoothly lower volume to 10% for better voice clarity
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
    audio.crossOrigin = "anonymous";
    
    // Connect voice to analyser
    if (audioContextRef.current && analyserRef.current) {
      try {
        const source = audioContextRef.current.createMediaElementSource(audio);
        source.connect(analyserRef.current);
        // Note: we don't store this source as it's temporary
      } catch (e) {
        console.warn("Could not connect voice source:", e);
      }
    }
    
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
  };

  // Speak arbitrary text using Web Speech API
  const speakText = (text: string) => {
    if (isMuted) return;

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    // Duck music volume
    if (musicAudioRef.current && !musicAudioRef.current.paused) {
      const fadeOut = setInterval(() => {
        if (musicAudioRef.current && musicAudioRef.current.volume > 0.1) {
          musicAudioRef.current.volume = Math.max(0.1, musicAudioRef.current.volume - 0.05);
        } else {
          clearInterval(fadeOut);
        }
      }, 50);
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    utterance.pitch = 0.85;
    utterance.volume = 1.0;
    
    // Try to select a robotic/male voice
    const voices = window.speechSynthesis.getVoices();
    const roboticVoice = voices.find(v => 
      v.name.includes('Google US English') || 
      v.name.includes('Samantha') || 
      v.name.includes('Daniel') ||
      v.name.includes('Alex')
    );
    if (roboticVoice) utterance.voice = roboticVoice;

    utterance.onstart = () => setIsSpeaking(true);
    
    utterance.onend = () => {
      setIsSpeaking(false);
      // Restore music volume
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

    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    
    // Restore music volume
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
      if (musicAudioRef.current) {
        musicAudioRef.current.pause();
        musicAudioRef.current = null;
      }
      if (sourceNodeRef.current) {
        sourceNodeRef.current.disconnect();
        sourceNodeRef.current = null;
      }
    };
  }, []);

  return {
    initAudio,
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
    isInitialized
  };
}
