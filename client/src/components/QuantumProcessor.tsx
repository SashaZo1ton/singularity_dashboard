import { SINGULARITY_DATA } from "@/lib/data";
import { useAudioEngine } from "@/hooks/useAudioEngine";
import { useEffect, useRef } from "react";

// Qubit lattice layout — 6x6 grid representing logical qubits
const LATTICE_SIZE = 6;
const TOTAL_QUBITS = LATTICE_SIZE * LATTICE_SIZE;
const ACTIVE_QUBITS = Math.min(TOTAL_QUBITS, Math.round(SINGULARITY_DATA.quantum.qubits / (SINGULARITY_DATA.quantum.qubits / TOTAL_QUBITS)));

export function QuantumProcessor() {
  const { playHoverSound } = useAudioEngine();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frame = 0;

    const animate = () => {
      frame++;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const cellSize = Math.min(w, h) / (LATTICE_SIZE + 1.5);
      const offsetX = (w - cellSize * LATTICE_SIZE) / 2;
      const offsetY = (h - cellSize * LATTICE_SIZE) / 2;

      // Draw connections between adjacent qubits
      for (let row = 0; row < LATTICE_SIZE; row++) {
        for (let col = 0; col < LATTICE_SIZE; col++) {
          const x = offsetX + col * cellSize + cellSize / 2;
          const y = offsetY + row * cellSize + cellSize / 2;

          // Horizontal connection
          if (col < LATTICE_SIZE - 1) {
            const nx = offsetX + (col + 1) * cellSize + cellSize / 2;
            const entangle = Math.sin(frame * 0.02 + row * 0.5 + col * 0.3) * 0.3 + 0.3;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(nx, y);
            ctx.strokeStyle = `rgba(0, 240, 255, ${entangle * 0.4})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }

          // Vertical connection
          if (row < LATTICE_SIZE - 1) {
            const ny = offsetY + (row + 1) * cellSize + cellSize / 2;
            const entangle = Math.sin(frame * 0.02 + row * 0.3 + col * 0.5) * 0.3 + 0.3;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x, ny);
            ctx.strokeStyle = `rgba(0, 240, 255, ${entangle * 0.4})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }

      // Draw qubits
      for (let row = 0; row < LATTICE_SIZE; row++) {
        for (let col = 0; col < LATTICE_SIZE; col++) {
          const idx = row * LATTICE_SIZE + col;
          const x = offsetX + col * cellSize + cellSize / 2;
          const y = offsetY + row * cellSize + cellSize / 2;

          const isLogical = idx < 20; // ~20 logical qubits highlighted
          const phase = Math.sin(frame * 0.03 + idx * 0.4);
          const pulse = phase * 0.3 + 0.7;
          const r = cellSize * 0.22;

          // Outer glow for logical qubits
          if (isLogical) {
            const grd = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
            grd.addColorStop(0, `rgba(0, 240, 255, ${0.15 * pulse})`);
            grd.addColorStop(1, 'rgba(0, 240, 255, 0)');
            ctx.beginPath();
            ctx.arc(x, y, r * 4, 0, Math.PI * 2);
            ctx.fillStyle = grd;
            ctx.fill();
          }

          // Qubit body
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          if (isLogical) {
            ctx.fillStyle = `rgba(0, 240, 255, ${0.5 + pulse * 0.5})`;
            ctx.shadowColor = 'rgba(0, 240, 255, 0.6)';
            ctx.shadowBlur = 4;
          } else {
            ctx.fillStyle = `rgba(0, 191, 255, ${0.15 + pulse * 0.1})`;
            ctx.shadowBlur = 0;
          }
          ctx.fill();
          ctx.shadowBlur = 0;

          // Inner ring for logical qubits — superposition indicator
          if (isLogical) {
            const angle = frame * 0.05 + idx;
            ctx.beginPath();
            ctx.arc(x, y, r * 0.5, angle, angle + Math.PI * 1.2);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
        }
      }

      animRef.current = requestAnimationFrame(animate);
    };

    const resizeCanvas = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (rect) {
        canvas.width = rect.width * 2;
        canvas.height = rect.height * 2;
        ctx.scale(2, 2);
        canvas.style.width = rect.width + 'px';
        canvas.style.height = rect.height + 'px';
      }
    };

    resizeCanvas();
    animate();

    const observer = new ResizeObserver(resizeCanvas);
    if (canvas.parentElement) observer.observe(canvas.parentElement);

    return () => {
      cancelAnimationFrame(animRef.current);
      observer.disconnect();
    };
  }, []);

  // Error rate progress toward fault-tolerance threshold (0.0001% = 10^-6)
  const errorRateLog = -Math.log10(SINGULARITY_DATA.quantum.errorRate / 100);
  const targetLog = 6; // 10^-6 threshold
  const errorProgress = Math.min((errorRateLog / targetLog) * 100, 100);

  return (
    <div 
      className="flex flex-col relative overflow-hidden"
      onMouseEnter={playHoverSound}
      style={{ height: '130px' }}
    >
      {/* Header */}
      <div className="flex justify-between items-center mb-1 border-b border-cyan-500/15 pb-1">
        <h3 className="text-cyan-400/80 text-[9px] sm:text-[10px] tracking-[0.15em] uppercase" style={{ fontFamily: 'Orbitron, sans-serif' }}>
          Quantum Computing
        </h3>
        <div className="flex items-center gap-1">
          <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" style={{ boxShadow: '0 0 4px rgba(0, 240, 255, 0.6)' }} />
          <span className="text-[6px] text-cyan-500/50 tracking-[0.15em]" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            ENTANGLED
          </span>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-2 gap-2">
        {/* Qubit Lattice Canvas */}
        <div className="relative border border-cyan-500/10 bg-gradient-to-br from-cyan-950/15 to-transparent rounded-sm overflow-hidden">
          <canvas ref={canvasRef} className="absolute inset-0" />
          {/* Legend overlay */}
          <div className="absolute bottom-0.5 left-0.5 right-0.5 flex justify-between">
            <div className="flex items-center gap-0.5">
              <div className="w-1 h-1 rounded-full bg-cyan-400" />
              <span className="text-[4px] text-cyan-500/40" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>LOGICAL</span>
            </div>
            <div className="flex items-center gap-0.5">
              <div className="w-1 h-1 rounded-full bg-cyan-700/40" />
              <span className="text-[4px] text-cyan-500/40" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>PHYSICAL</span>
            </div>
          </div>
        </div>

        {/* Metrics */}
        <div className="flex flex-col justify-between">
          {/* Logical Qubits */}
          <div>
            <div className="text-[5px] text-cyan-500/40 tracking-[0.2em]" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>LOGICAL QUBITS</div>
            <div className="text-lg sm:text-xl font-bold text-white leading-none hud-text-glow-subtle" style={{ fontFamily: 'Orbitron, sans-serif' }}>
              {SINGULARITY_DATA.quantum.qubits}
            </div>
          </div>

          {/* Quantum Volume */}
          <div>
            <div className="text-[5px] text-cyan-500/40 tracking-[0.2em]" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>QV</div>
            <div className="text-[10px] sm:text-xs font-bold text-cyan-300" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
              {SINGULARITY_DATA.quantum.volume.toLocaleString()}
            </div>
          </div>

          {/* Error Rate with progress to fault-tolerance */}
          <div>
            <div className="flex justify-between items-center">
              <span className="text-[5px] text-cyan-500/40 tracking-[0.2em]" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>ERR RATE</span>
              <span className="text-[7px] font-bold text-cyan-300" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
                {SINGULARITY_DATA.quantum.errorRate}%
              </span>
            </div>
            <div className="w-full h-[4px] bg-cyan-950/40 rounded-full overflow-hidden mt-0.5">
              <div 
                className="h-full rounded-full"
                style={{ 
                  width: `${errorProgress}%`,
                  background: 'linear-gradient(90deg, rgba(0, 240, 255, 0.3), rgba(0, 240, 255, 0.7))',
                  boxShadow: '0 0 4px rgba(0, 240, 255, 0.3)',
                }}
              />
            </div>
            <div className="text-[4px] text-cyan-500/25 text-right mt-0.5" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              → FAULT TOLERANT
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
