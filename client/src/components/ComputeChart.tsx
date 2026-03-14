import { SINGULARITY_DATA } from "@/lib/data";
import { useAudioEngine } from "@/hooks/useAudioEngine";
import { useEffect, useState } from "react";

const compute = SINGULARITY_DATA.compute;
const CLUSTERS = compute.topClusters.slice(0, 6);
const maxClusterSize = Math.max(...CLUSTERS.map(c => c.size));

export function ComputeChart() {
  const { playHoverSound } = useAudioEngine();
  const [animPhase, setAnimPhase] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setAnimPhase(p => (p + 1) % 200);
    }, 60);
    return () => clearInterval(interval);
  }, []);

  // Compute growth data for the mini timeline
  const growthData = compute.growthCurve;
  const latestPower = growthData[growthData.length - 1].power;
  const prevPower = growthData[growthData.length - 2].power;
  const growthPct = Math.round(((latestPower - prevPower) / prevPower) * 100);

  return (
    <div className="w-full flex flex-col" onMouseEnter={playHoverSound}>
      {/* Header: Main metric */}
      <div className="flex items-start justify-between mb-2">
        <div>
          <div className="flex items-baseline gap-1.5">
            <span
              className="text-xl sm:text-2xl font-bold text-white hud-text-glow-subtle"
              style={{ fontFamily: 'Orbitron, sans-serif' }}
            >
              155K
            </span>
            <span className="text-[7px] text-cyan-500/50 tracking-[0.15em]" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              ExaFLOPs
            </span>
          </div>
          <div className="text-[6px] text-cyan-500/30 tracking-wider mt-0.5" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
            GLOBAL AI COMPUTE · 2026
          </div>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-1 justify-end">
            <svg width="8" height="8" viewBox="0 0 8 8" className="text-green-400/80">
              <path d="M4 1 L7 5 L1 5 Z" fill="currentColor" />
            </svg>
            <span className="text-[10px] font-bold text-green-400/80" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
              +{growthPct}%
            </span>
          </div>
          <div className="text-[5px] text-cyan-500/30 tracking-wider" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            YoY GROWTH
          </div>
        </div>
      </div>

      {/* Cluster Rack Visualization — horizontal bars like server rack utilization */}
      <div className="space-y-[3px]">
        <div className="text-[6px] text-cyan-500/35 tracking-[0.25em] mb-1" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
          TOP AI SUPERCOMPUTERS
        </div>
        {CLUSTERS.map((cluster, idx) => {
          const widthPct = (cluster.size / maxClusterSize) * 100;
          const pulse = Math.sin(animPhase * 0.03 + idx * 0.8) * 0.15 + 0.85;
          const isTop = idx === 0;
          
          return (
            <div key={idx} className="flex items-center gap-1.5 group/bar">
              {/* Cluster name */}
              <span 
                className="text-[7px] sm:text-[8px] w-[52px] truncate flex-shrink-0"
                style={{ 
                  fontFamily: 'Space Grotesk, sans-serif',
                  color: isTop ? 'rgba(0, 240, 255, 0.9)' : 'rgba(0, 191, 255, 0.55)',
                }}
              >
                {cluster.name}
              </span>
              
              {/* Bar */}
              <div className="flex-1 h-[8px] rounded-sm overflow-hidden" style={{ background: 'rgba(0, 51, 102, 0.2)', border: '0.5px solid rgba(0, 240, 255, 0.06)' }}>
                <div 
                  className="h-full rounded-sm relative overflow-hidden"
                  style={{ 
                    width: `${widthPct}%`,
                    opacity: pulse,
                    background: isTop
                      ? 'linear-gradient(90deg, rgba(0, 240, 255, 0.5), rgba(0, 240, 255, 0.8))'
                      : `linear-gradient(90deg, rgba(0, 240, 255, ${0.15 + (1 - idx/6) * 0.25}), rgba(0, 240, 255, ${0.25 + (1 - idx/6) * 0.35}))`,
                    boxShadow: isTop ? '0 0 8px rgba(0, 240, 255, 0.3)' : 'none',
                  }}
                >
                  {/* Scan line effect on top bar */}
                  {isTop && (
                    <div 
                      className="absolute inset-0"
                      style={{
                        background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.15) 50%, transparent 100%)',
                        transform: `translateX(${(animPhase % 100) * 2 - 100}%)`,
                      }}
                    />
                  )}
                </div>
              </div>
              
              {/* GPU count */}
              <span 
                className="text-[7px] sm:text-[8px] w-[32px] text-right flex-shrink-0 font-bold"
                style={{ 
                  fontFamily: 'Share Tech Mono, monospace',
                  color: isTop ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 191, 255, 0.6)',
                }}
              >
                {(cluster.size / 1000).toFixed(0)}K
              </span>
            </div>
          );
        })}
      </div>

      {/* Bottom metrics row */}
      <div className="grid grid-cols-3 gap-1.5 mt-2 pt-1.5 border-t border-cyan-500/10">
        <div className="text-center">
          <div className="text-[10px] sm:text-xs font-bold text-white" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
            ${compute.flopCost}
          </div>
          <div className="text-[5px] text-cyan-500/35 tracking-wider" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            $/PFLOP
          </div>
        </div>
        <div className="text-center">
          <div className="text-[10px] sm:text-xs font-bold text-white" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
            {compute.nvidiaShare}%
          </div>
          <div className="text-[5px] text-cyan-500/35 tracking-wider" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            NVIDIA MKT
          </div>
        </div>
        <div className="text-center">
          <div className="text-[10px] sm:text-xs font-bold text-amber-400/80" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
            $68.1B
          </div>
          <div className="text-[5px] text-cyan-500/35 tracking-wider" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            NVDA Q4 REV
          </div>
        </div>
      </div>
    </div>
  );
}
