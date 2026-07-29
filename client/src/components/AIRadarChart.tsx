import { SINGULARITY_DATA } from "@/lib/data";
import { useAudioEngine } from "@/hooks/useAudioEngine";
import { useEffect, useRef, useState } from "react";

// Neural network node positions (relative 0-1)
const NODES = [
  // Input layer
  { x: 0.08, y: 0.2, layer: 0 },
  { x: 0.08, y: 0.4, layer: 0 },
  { x: 0.08, y: 0.6, layer: 0 },
  { x: 0.08, y: 0.8, layer: 0 },
  // Hidden layer 1
  { x: 0.3, y: 0.15, layer: 1 },
  { x: 0.3, y: 0.35, layer: 1 },
  { x: 0.3, y: 0.55, layer: 1 },
  { x: 0.3, y: 0.75, layer: 1 },
  { x: 0.3, y: 0.9, layer: 1 },
  // Hidden layer 2
  { x: 0.52, y: 0.2, layer: 2 },
  { x: 0.52, y: 0.4, layer: 2 },
  { x: 0.52, y: 0.6, layer: 2 },
  { x: 0.52, y: 0.8, layer: 2 },
  // Output layer
  { x: 0.74, y: 0.35, layer: 3 },
  { x: 0.74, y: 0.55, layer: 3 },
  { x: 0.74, y: 0.75, layer: 3 },
];

// Connections between layers
const CONNECTIONS: [number, number][] = [];
for (let i = 0; i < 4; i++)
  for (let j = 4; j < 9; j++) CONNECTIONS.push([i, j]);
for (let i = 4; i < 9; i++)
  for (let j = 9; j < 13; j++) CONNECTIONS.push([i, j]);
for (let i = 9; i < 13; i++)
  for (let j = 13; j < 16; j++) CONNECTIONS.push([i, j]);

// Model leaderboard data
const MODELS = [
  { name: "GPT-5.4", score: 85.2, bench: "SWE-bench", color: "#00F0FF" },
  { name: "Gemini 3.1", score: 77.1, bench: "ARC-AGI-2", color: "#4DFFDF" },
  { name: "Claude S5", score: 83.5, bench: "SWE-bench", color: "#7DF9FF" },
];

export function AIRadarChart() {
  const { playHoverSound } = useAudioEngine();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [pulsePhase, setPulsePhase] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let frame = 0;
    const animate = () => {
      frame++;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Draw connections with traveling pulses
      CONNECTIONS.forEach(([from, to], idx) => {
        const n1 = NODES[from];
        const n2 = NODES[to];
        const x1 = n1.x * w,
          y1 = n1.y * h;
        const x2 = n2.x * w,
          y2 = n2.y * h;

        // Base connection
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = "rgba(0, 240, 255, 0.06)";
        ctx.lineWidth = 0.5;
        ctx.stroke();

        // Traveling pulse
        const speed = 0.008 + (idx % 5) * 0.002;
        const t = (frame * speed + idx * 0.15) % 1;
        const px = x1 + (x2 - x1) * t;
        const py = y1 + (y2 - y1) * t;

        const pulseAlpha = Math.sin(t * Math.PI) * 0.7;
        ctx.beginPath();
        ctx.arc(px, py, 1.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0, 240, 255, ${pulseAlpha})`;
        ctx.fill();
      });

      // Draw nodes
      NODES.forEach((node, idx) => {
        const x = node.x * w;
        const y = node.y * h;
        const pulse = Math.sin(frame * 0.03 + idx * 0.5) * 0.3 + 0.7;
        const r = 2.5 + pulse * 1;

        // Glow
        const grd = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
        grd.addColorStop(0, `rgba(0, 240, 255, ${0.3 * pulse})`);
        grd.addColorStop(1, "rgba(0, 240, 255, 0)");
        ctx.beginPath();
        ctx.arc(x, y, r * 3, 0, Math.PI * 2);
        ctx.fillStyle = grd;
        ctx.fill();

        // Core
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0, 240, 255, ${0.6 + pulse * 0.4})`;
        ctx.fill();
      });

      animRef.current = requestAnimationFrame(animate);
    };

    const resizeCanvas = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (rect) {
        canvas.width = rect.width * 2;
        canvas.height = rect.height * 2;
        ctx.scale(2, 2);
        canvas.style.width = rect.width + "px";
        canvas.style.height = rect.height + "px";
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

  // Pulse animation for score
  useEffect(() => {
    const interval = setInterval(() => {
      setPulsePhase(p => (p + 1) % 100);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  const aiScore =
    Math.round(
      ((SINGULARITY_DATA.ai.mmlu +
        SINGULARITY_DATA.ai.reasoning +
        SINGULARITY_DATA.ai.coding +
        SINGULARITY_DATA.ai.multimodal) /
        4) *
        10
    ) / 10;

  return (
    <div
      className="h-full w-full flex flex-col gap-1.5"
      onMouseEnter={playHoverSound}
    >
      {/* Neural Network + Score */}
      <div className="flex-1 min-h-[80px] relative flex">
        {/* Neural network canvas — left side */}
        <div className="w-[55%] relative">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(0,240,255,0.04)_0%,transparent_70%)]" />
          <canvas ref={canvasRef} className="absolute inset-0" />
        </div>

        {/* AI Score — right side */}
        <div className="w-[45%] flex flex-col items-center justify-center relative">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,240,255,0.05)_0%,transparent_60%)]" />
          <div
            className="text-[7px] text-cyan-500/50 tracking-[0.25em] mb-0.5"
            style={{ fontFamily: "Space Grotesk, sans-serif" }}
          >
            AI CAPABILITY
          </div>
          <div
            className="text-xl sm:text-2xl font-bold text-white leading-none relative"
            style={{
              fontFamily: "Orbitron, sans-serif",
              textShadow: `0 0 ${8 + Math.sin(pulsePhase * 0.06) * 4}px rgba(0, 240, 255, ${0.4 + Math.sin(pulsePhase * 0.06) * 0.2})`,
            }}
          >
            {aiScore}%
          </div>
          <div
            className="text-[6px] text-cyan-500/40 tracking-[0.2em] mt-0.5"
            style={{ fontFamily: "Space Grotesk, sans-serif" }}
          >
            AVG BENCHMARK
          </div>
        </div>
      </div>

      {/* Model Leaderboard */}
      <div className="space-y-1">
        <div
          className="text-[6px] text-cyan-500/40 tracking-[0.25em] uppercase"
          style={{ fontFamily: "Space Grotesk, sans-serif" }}
        >
          FRONTIER MODELS
        </div>
        {MODELS.map((model, idx) => (
          <div key={idx} className="flex items-center gap-1.5">
            <span
              className="text-[7px] sm:text-[8px] text-cyan-300/80 w-[52px] truncate"
              style={{ fontFamily: "Space Grotesk, sans-serif" }}
            >
              {model.name}
            </span>
            <div className="flex-1 h-[6px] bg-cyan-950/40 rounded-full overflow-hidden relative">
              <div
                className="h-full rounded-full transition-all duration-1000 relative overflow-hidden"
                style={{
                  width: `${model.score}%`,
                  background: `linear-gradient(90deg, ${model.color}40, ${model.color}90)`,
                  boxShadow: `0 0 6px ${model.color}40`,
                }}
              >
                {/* Shimmer effect */}
                <div
                  className="absolute inset-0 opacity-30"
                  style={{
                    background: `linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.4) 50%, transparent 100%)`,
                    animation: "shimmer 2s infinite",
                    animationDelay: `${idx * 0.3}s`,
                  }}
                />
              </div>
            </div>
            <span
              className="text-[7px] sm:text-[8px] font-bold text-white w-[30px] text-right"
              style={{ fontFamily: "Share Tech Mono, monospace" }}
            >
              {model.score}%
            </span>
          </div>
        ))}
      </div>

      {/* Key Benchmarks Grid */}
      <div className="grid grid-cols-3 gap-1 mt-0.5">
        {[
          { label: "GPQA", value: `${SINGULARITY_DATA.ai.gpqa}%` },
          { label: "MMLU", value: `${SINGULARITY_DATA.ai.mmlu}%` },
          { label: "TRAIN", value: `${SINGULARITY_DATA.ai.trainingSpeed}d` },
        ].map((item, idx) => (
          <div
            key={idx}
            className="text-center py-0.5 border border-cyan-500/10 bg-cyan-950/10"
          >
            <div
              className="text-[9px] sm:text-[10px] font-bold text-cyan-300"
              style={{ fontFamily: "Share Tech Mono, monospace" }}
            >
              {item.value}
            </div>
            <div
              className="text-[5px] sm:text-[6px] text-cyan-500/40 tracking-[0.15em]"
              style={{ fontFamily: "Space Grotesk, sans-serif" }}
            >
              {item.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
