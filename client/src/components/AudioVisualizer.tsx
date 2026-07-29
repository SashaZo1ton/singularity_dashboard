import { useEffect, useRef } from "react";
import { useAudioEngine } from "@/hooks/useAudioEngine";

export function AudioVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { getAudioData, isInitialized, isMuted } = useAudioEngine();
  const animationRef = useRef<number>(0);

  useEffect(() => {
    if (!isInitialized || isMuted) {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const render = () => {
      const dataArray = getAudioData();
      const width = canvas.width;
      const height = canvas.height;

      ctx.clearRect(0, 0, width, height);

      // Draw frequency bars with glow effect
      const barWidth = (width / dataArray.length) * 2.5;
      let x = 0;

      for (let i = 0; i < dataArray.length; i++) {
        const barHeight = (dataArray[i] / 255) * height;

        // Glow layer
        ctx.shadowBlur = 6;
        ctx.shadowColor = "rgba(0, 240, 255, 0.5)";

        const gradient = ctx.createLinearGradient(
          0,
          height,
          0,
          height - barHeight
        );
        gradient.addColorStop(0, "rgba(0, 240, 255, 0.1)");
        gradient.addColorStop(0.5, "rgba(0, 240, 255, 0.4)");
        gradient.addColorStop(1, "rgba(0, 240, 255, 0.9)");

        ctx.fillStyle = gradient;
        ctx.fillRect(x, height - barHeight, barWidth, barHeight);

        // Reset shadow
        ctx.shadowBlur = 0;

        x += barWidth + 1;
      }

      // Draw center line
      ctx.strokeStyle = "rgba(0, 240, 255, 0.15)";
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      ctx.stroke();

      animationRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isInitialized, isMuted, getAudioData]);

  return (
    <div className="w-full h-full flex items-center justify-center">
      <canvas
        ref={canvasRef}
        width={200}
        height={40}
        className="w-full h-full opacity-90"
      />
    </div>
  );
}
