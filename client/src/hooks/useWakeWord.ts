import { useState, useRef, useCallback, useEffect } from 'react';

export type WakeWordState = 'inactive' | 'listening' | 'detected' | 'error';

// Supported wake words (case-insensitive matching)
const WAKE_WORDS = [
  'hey jarvis',
  'hey jarvis',
  'хей джарвис',
  'эй джарвис',
  'jarvis',
  'джарвис',
  'ok jarvis',
  'окей джарвис',
];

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
  return 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
};

export function useWakeWord(onWakeWordDetected: () => void): UseWakeWordReturn {
  const [state, setState] = useState<WakeWordState>('inactive');
  const [error, setError] = useState<string | null>(null);
  const [lastTranscript, setLastTranscript] = useState('');
  
  const recognitionRef = useRef<any>(null);
  const isListeningRef = useRef(false);
  const restartTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Check if transcript contains wake word
  const containsWakeWord = useCallback((transcript: string): boolean => {
    const normalizedTranscript = transcript.toLowerCase().trim();
    return WAKE_WORDS.some(wakeWord => 
      normalizedTranscript.includes(wakeWord.toLowerCase())
    );
  }, []);

  // Initialize speech recognition
  const initRecognition = useCallback(() => {
    if (!isSpeechRecognitionSupported()) {
      setError('Web Speech API не поддерживается в этом браузере');
      setState('error');
      return null;
    }

    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    const recognition = new SpeechRecognition();

    // Configure for continuous listening
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US'; // Primary language
    recognition.maxAlternatives = 3;

    recognition.onstart = () => {
      isListeningRef.current = true;
      setState('listening');
      setError(null);
    };

    recognition.onresult = (event: any) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      const fullTranscript = finalTranscript || interimTranscript;
      setLastTranscript(fullTranscript);

      // Check for wake word in both final and interim results
      if (containsWakeWord(fullTranscript)) {
        setState('detected');
        
        // Stop listening temporarily
        recognition.stop();
        isListeningRef.current = false;
        
        // Trigger callback
        onWakeWordDetected();
        
        // Clear transcript after detection
        setLastTranscript('');
      }
    };

    recognition.onerror = (event: any) => {
      // Ignore "no-speech" and "aborted" errors - they're normal
      if (event.error === 'no-speech' || event.error === 'aborted') {
        // Auto-restart if still supposed to be listening
        if (isListeningRef.current) {
          restartTimeoutRef.current = setTimeout(() => {
            if (isListeningRef.current && recognitionRef.current) {
              try {
                recognitionRef.current.start();
              } catch (e) {
                // Ignore if already started
              }
            }
          }, 100);
        }
        return;
      }

      console.error('Speech recognition error:', event.error);
      setError(`Ошибка распознавания: ${event.error}`);
      setState('error');
    };

    recognition.onend = () => {
      // Auto-restart if we should still be listening
      if (isListeningRef.current && state !== 'detected') {
        restartTimeoutRef.current = setTimeout(() => {
          if (isListeningRef.current && recognitionRef.current) {
            try {
              recognitionRef.current.start();
            } catch (e) {
              // Ignore if already started
            }
          }
        }, 100);
      }
    };

    return recognition;
  }, [containsWakeWord, onWakeWordDetected, state]);

  const startListening = useCallback(() => {
    if (!isSpeechRecognitionSupported()) {
      setError('Web Speech API не поддерживается в этом браузере. Используйте Chrome или Edge.');
      setState('error');
      return;
    }

    // Initialize if needed
    if (!recognitionRef.current) {
      recognitionRef.current = initRecognition();
    }

    if (recognitionRef.current && !isListeningRef.current) {
      try {
        isListeningRef.current = true;
        recognitionRef.current.start();
        setState('listening');
        setError(null);
      } catch (e) {
        // Already started
        if ((e as Error).message?.includes('already started')) {
          setState('listening');
        }
      }
    }
  }, [initRecognition]);

  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    
    if (restartTimeoutRef.current) {
      clearTimeout(restartTimeoutRef.current);
      restartTimeoutRef.current = null;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // Ignore errors when stopping
      }
    }

    setState('inactive');
    setLastTranscript('');
  }, []);

  // Resume listening after wake word was detected and processed
  const resumeListening = useCallback(() => {
    if (state === 'detected') {
      // Small delay before resuming
      setTimeout(() => {
        startListening();
      }, 2000);
    }
  }, [state, startListening]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (restartTimeoutRef.current) {
        clearTimeout(restartTimeoutRef.current);
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          // Ignore
        }
      }
    };
  }, []);

  return {
    state,
    isListening: state === 'listening',
    startListening,
    stopListening,
    error,
    lastTranscript,
  };
}
