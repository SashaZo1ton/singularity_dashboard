import { useState, useEffect, useCallback } from 'react';
import { Mic, MicOff, Loader2, Volume2, X } from 'lucide-react';
import { useVoiceRecorder } from '@/hooks/useVoiceRecorder';
import { trpc } from '@/lib/trpc';
import { useAudioEngine } from '@/hooks/useAudioEngine';

interface VoiceControlProps {
  onResponse?: (response: string) => void;
  className?: string;
}

export function VoiceControl({ onResponse, className = '' }: VoiceControlProps) {
  const { state, startRecording, stopRecording, cancelRecording, audioLevel, error } = useVoiceRecorder();
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastTranscription, setLastTranscription] = useState<string | null>(null);
  const [lastResponse, setLastResponse] = useState<string | null>(null);
  const [showPanel, setShowPanel] = useState(false);
  const { speakText, isSpeaking, stopSpeaking } = useAudioEngine();

  const processVoiceMutation = trpc.jarvis.processVoice.useMutation({
    onSuccess: (data) => {
      setLastTranscription(data.transcription);
      setLastResponse(data.response);
      setIsProcessing(false);
      
      // Speak the response
      speakText(data.response);
      
      if (onResponse) {
        onResponse(data.response);
      }
    },
    onError: (error) => {
      console.error('Voice processing error:', error);
      setIsProcessing(false);
      setLastResponse(`Error: ${error.message}`);
    },
  });

  const handleMicClick = useCallback(async () => {
    if (state === 'recording') {
      // Stop recording and process
      const audioBase64 = await stopRecording();
      if (audioBase64) {
        setIsProcessing(true);
        setShowPanel(true);
        processVoiceMutation.mutate({
          audioBase64,
          mimeType: 'audio/webm',
        });
      }
    } else if (state === 'idle' && !isProcessing) {
      // Start recording
      setLastTranscription(null);
      setLastResponse(null);
      setShowPanel(true);
      await startRecording();
    }
  }, [state, isProcessing, stopRecording, startRecording, processVoiceMutation]);

  const handleCancel = useCallback(() => {
    if (state === 'recording') {
      cancelRecording();
    }
    if (isSpeaking) {
      stopSpeaking();
    }
    setShowPanel(false);
    setIsProcessing(false);
  }, [state, cancelRecording, isSpeaking, stopSpeaking]);

  // Keyboard shortcut: Hold Space to record
  useEffect(() => {
    let spacePressed = false;

    const handleKeyDown = async (e: KeyboardEvent) => {
      if (e.code === 'Space' && !spacePressed && state === 'idle' && !isProcessing) {
        // Prevent space from scrolling
        if (e.target === document.body) {
          e.preventDefault();
        }
        spacePressed = true;
        setShowPanel(true);
        await startRecording();
      }
    };

    const handleKeyUp = async (e: KeyboardEvent) => {
      if (e.code === 'Space' && spacePressed && state === 'recording') {
        spacePressed = false;
        const audioBase64 = await stopRecording();
        if (audioBase64) {
          setIsProcessing(true);
          processVoiceMutation.mutate({
            audioBase64,
            mimeType: 'audio/webm',
          });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [state, isProcessing, startRecording, stopRecording, processVoiceMutation]);

  const isActive = state === 'recording' || isProcessing || isSpeaking;

  return (
    <div className={`relative ${className}`}>
      {/* Main Mic Button */}
      <button
        onClick={handleMicClick}
        disabled={isProcessing}
        className={`
          relative w-12 h-12 rounded-full flex items-center justify-center
          transition-all duration-300 transform
          ${state === 'recording' 
            ? 'bg-red-500/80 scale-110 animate-pulse' 
            : isProcessing 
              ? 'bg-cyan-500/50 cursor-wait'
              : 'bg-cyan-500/20 hover:bg-cyan-500/40 hover:scale-105'
          }
          border border-cyan-500/50 backdrop-blur-sm
        `}
        title={state === 'recording' ? 'Click to stop' : 'Click or hold Space to ask JARVIS'}
      >
        {isProcessing ? (
          <Loader2 className="w-5 h-5 text-cyan-400 animate-spin" />
        ) : state === 'recording' ? (
          <Mic className="w-5 h-5 text-white" />
        ) : (
          <Mic className="w-5 h-5 text-cyan-400" />
        )}

        {/* Audio Level Ring */}
        {state === 'recording' && (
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
          <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center animate-pulse">
            <Volume2 className="w-2.5 h-2.5 text-white" />
          </div>
        )}
      </button>

      {/* Expanded Panel */}
      {showPanel && (
        <div className="absolute bottom-full right-0 mb-2 w-80 max-w-[90vw] bg-[#050A14]/95 border border-cyan-500/30 rounded-lg backdrop-blur-md shadow-xl overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-3 py-2 border-b border-cyan-500/20 bg-cyan-950/30">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                state === 'recording' ? 'bg-red-500 animate-pulse' :
                isProcessing ? 'bg-yellow-500 animate-pulse' :
                isSpeaking ? 'bg-green-500 animate-pulse' :
                'bg-cyan-500'
              }`} />
              <span className="text-[10px] text-cyan-400 tracking-widest font-bold">
                {state === 'recording' ? 'LISTENING...' :
                 isProcessing ? 'PROCESSING...' :
                 isSpeaking ? 'JARVIS SPEAKING' :
                 'JARVIS READY'}
              </span>
            </div>
            <button 
              onClick={handleCancel}
              className="p-1 hover:bg-cyan-500/20 rounded transition-colors"
            >
              <X className="w-4 h-4 text-cyan-500" />
            </button>
          </div>

          {/* Content */}
          <div className="p-3 space-y-3 max-h-60 overflow-y-auto">
            {/* Recording Visualization */}
            {state === 'recording' && (
              <div className="flex items-center justify-center gap-1 h-8">
                {[...Array(12)].map((_, i) => (
                  <div
                    key={i}
                    className="w-1 bg-cyan-400 rounded-full transition-all duration-75"
                    style={{
                      height: `${Math.max(4, Math.random() * audioLevel * 0.8)}px`,
                      opacity: 0.5 + (audioLevel / 200),
                    }}
                  />
                ))}
              </div>
            )}

            {/* Transcription */}
            {lastTranscription && (
              <div className="space-y-1">
                <div className="text-[9px] text-cyan-500/70 tracking-widest">YOUR QUESTION</div>
                <p className="text-sm text-white/90 font-mono">{lastTranscription}</p>
              </div>
            )}

            {/* Response */}
            {lastResponse && (
              <div className="space-y-1">
                <div className="text-[9px] text-cyan-500/70 tracking-widest">JARVIS RESPONSE</div>
                <p className="text-sm text-cyan-300 leading-relaxed">{lastResponse}</p>
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="text-sm text-red-400 bg-red-500/10 p-2 rounded border border-red-500/30">
                {error}
              </div>
            )}

            {/* Hint */}
            {state === 'idle' && !lastResponse && !isProcessing && (
              <div className="text-center text-[10px] text-cyan-500/50">
                Hold <kbd className="px-1.5 py-0.5 bg-cyan-500/20 rounded text-cyan-400">SPACE</kbd> or click mic to ask JARVIS
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
