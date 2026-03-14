import { SINGULARITY_DATA } from "@/lib/data";
import { useAudioEngine } from "@/hooks/useAudioEngine";
import { useEffect, useRef } from "react";

// Top clusters for heatmap visualization
const CLUSTERS = SINGULARITY_DATA.compute.topClusters.slice(0, 5);
const maxSize = Math.max(...CLUSTERS.map(c => c.size));

export function ComputeChart() {
  const { playHoverSound } = useAudioEngine();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frame = 0;
    const data = SINGULARITY_DATA.compute.growthCurve;
    const maxPower = Math.max(...data.map(d => d.power));

    const animate = () => {
      frame++;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const padding = { top: 8, right: 8, bottom: 18, left: 32 };
      const chartW = w - padding.left - padding.right;
      const chartH = h - padding.top - padding.bottom;

      // Grid lines
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.04)';
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= 4; i++) {
        const y = padding.top + (chartH / 4) * i;
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(w - padding.right, y);
        ctx.stroke();
      }

      // Data points
      const points = data.map((d, i) => ({
        x: padding.left + (i / (data.length - 1)) * chartW,
        y: padding.top + chartH - (Math.log10(d.power + 1) / Math.log10(maxPower + 1)) * chartH,
        year: d.year,
        power: d.power,
      }));

      // Area fill with gradient
      const gradient = ctx.createLinearGradient(0, padding.top, 0, h - padding.bottom);
      gradient.addColorStop(0, 'rgba(0, 240, 255, 0.25)');
      gradient.addColorStop(0.5, 'rgba(0, 191, 255, 0.08)');
      gradient.addColorStop(1, 'rgba(0, 51, 102, 0)');

      ctx.beginPath();
      ctx.moveTo(points[0].x, h - padding.bottom);
      points.forEach(p => ctx.lineTo(p.x, p.y));
      ctx.lineTo(points[points.length - 1].x, h - padding.bottom);
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();

      // Line with glow
      ctx.shadowColor = 'rgba(0, 240, 255, 0.5)';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      points.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
      ctx.strokeStyle = '#00F0FF';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Data points with pulse
      points.forEach((p, i) => {
        const pulse = Math.sin(frame * 0.04 + i * 0.8) * 0.3 + 0.7;
        
        // Glow
        const grd = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 6);
        grd.addColorStop(0, `rgba(0, 240, 255, ${0.3 * pulse})`);
        grd.addColorStop(1, 'rgba(0, 240, 255, 0)');
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
        ctx.fillStyle = grd;
        ctx.fill();

        // Core dot
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0, 240, 255, ${0.7 + pulse * 0.3})`;
        ctx.fill();

        // Year labels
        ctx.fillStyle = 'rgba(0, 191, 255, 0.5)';
        ctx.font = '6px "Space Grotesk"';
        ctx.textAlign = 'center';
        ctx.fillText(p.year, p.x, h - 4);
      });

      // Y-axis labels (log scale)
      ctx.fillStyle = 'rgba(0, 191, 255, 0.4)';
      ctx.font = '5px "Space Grotesk"';
      ctx.textAlign = 'right';
      const yLabels = ['155K', '18K', '1.2K', '100'];
      yLabels.forEach((label, i) => {
        const y = padding.top + (chartH / (yLabels.length - 1)) * i;
        ctx.fillText(label, padding.left - 3, y + 2);
      });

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

  return (
    <div 
      className="w-full flex flex-col relative"
      onMouseEnter={playHoverSound}
    >
      {/* Header metrics */}
      <div className="flex justify-between items-start mb-1">
        <div className="flex items-baseline gap-1.5">
          <span className="text-lg sm:text-xl font-bold text-white hud-text-glow-subtle" style={{ fontFamily: 'Orbitron, sans-serif' }}>
            120+
          </span>
          <span className="text-[6px] text-cyan-500/50 tracking-[0.15em]" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            ZETTAFLOPS
          </span>
        </div>
        <div className="flex gap-2">
          <div className="text-right">
            <div className="text-[9px] sm:text-[10px] font-bold text-cyan-300" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
              ${SINGULARITY_DATA.compute.flopCost}
            </div>
            <div className="text-[5px] text-cyan-500/40 tracking-[0.15em]" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              $/PFLOP
            </div>
          </div>
          <div className="text-right">
            <div className="text-[9px] sm:text-[10px] font-bold text-cyan-300" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
              {SINGULARITY_DATA.compute.nvidiaShare}%
            </div>
            <div className="text-[5px] text-cyan-500/40 tracking-[0.15em]" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              NVIDIA
            </div>
          </div>
        </div>
      </div>

      {/* Canvas chart */}
      <div className="relative" style={{ height: '75px' }}>
        <canvas ref={canvasRef} className="absolute inset-0" />
      </div>

      {/* Cluster Heatmap */}
      <div className="mt-1.5 pt-1.5 border-t border-cyan-500/10">
        <div className="text-[5px] text-cyan-500/35 tracking-[0.25em] mb-1" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
          TOP AI CLUSTERS
        </div>
        <div className="flex gap-0.5 h-[14px]">
          {CLUSTERS.map((cluster, idx) => {
            const widthPct = (cluster.size / maxSize) * 100;
            const heatColor = cluster.heat > 95 
              ? 'rgba(0, 240, 255, 0.6)' 
              : cluster.heat > 90 
                ? 'rgba(0, 240, 255, 0.4)' 
                : 'rgba(0, 240, 255, 0.25)';
            return (
              <div
                key={idx}
                className="relative group/cluster rounded-sm overflow-hidden"
                style={{ 
                  flex: `${widthPct} 0 0`,
                  background: `linear-gradient(180deg, ${heatColor}, rgba(0, 51, 102, 0.1))`,
                  border: '0.5px solid rgba(0, 240, 255, 0.15)',
                }}
                title={`${cluster.name}: ${(cluster.size / 1000).toFixed(0)}K ${cluster.type}`}
              >
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-[4px] sm:text-[5px] text-white/70 font-bold truncate px-0.5" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                    {cluster.name.split(' ')[0]}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex justify-between mt-0.5">
          <span className="text-[4px] text-cyan-500/30" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>200K GPUs</span>
          <span className="text-[4px] text-cyan-500/30" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>90K GPUs</span>
        </div>
      </div>
    </div>
  );
}
