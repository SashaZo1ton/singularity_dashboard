import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { SINGULARITY_DATA } from "@/lib/data";
import { useAudioEngine } from "@/hooks/useAudioEngine";

export function ComputeChart() {
  const { playHoverSound } = useAudioEngine();

  return (
    <div 
      className="w-full flex flex-col relative"
      onMouseEnter={playHoverSound}
      style={{ height: '120px' }}
    >
      {/* Overlay Metrics with enhanced styling */}
      <div className="absolute top-0 right-0 z-10 flex gap-2 sm:gap-3">
        <div className="text-right hud-metric px-2 py-1">
          <div className="text-[6px] sm:text-[7px] text-cyan-500/60 uppercase tracking-widest" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>FLOP Cost</div>
          <div className="text-[10px] sm:text-xs font-bold text-white hud-text-glow-subtle" style={{ fontFamily: 'Share Tech Mono, monospace' }}>${SINGULARITY_DATA.compute.flopCost}</div>
        </div>
        <div className="text-right hud-metric px-2 py-1">
          <div className="text-[6px] sm:text-[7px] text-cyan-500/60 uppercase tracking-widest" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>NVIDIA</div>
          <div className="text-[10px] sm:text-xs font-bold text-white hud-text-glow-subtle" style={{ fontFamily: 'Share Tech Mono, monospace' }}>{SINGULARITY_DATA.compute.nvidiaShare}%</div>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <ResponsiveContainer width="100%" height={100}>
          <AreaChart
            data={SINGULARITY_DATA.compute.growthCurve}
            margin={{ top: 10, right: 5, left: -20, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorPower" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00F0FF" stopOpacity={0.6}/>
                <stop offset="50%" stopColor="#00BFFF" stopOpacity={0.3}/>
                <stop offset="100%" stopColor="#003366" stopOpacity={0}/>
              </linearGradient>
              <filter id="glow">
                <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
                <feMerge>
                  <feMergeNode in="coloredBlur"/>
                  <feMergeNode in="SourceGraphic"/>
                </feMerge>
              </filter>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#00BFFF" strokeOpacity={0.06} vertical={false} />
            <XAxis 
              dataKey="year" 
              tick={{ fill: '#00BFFF', fontSize: 7, fontFamily: 'Space Grotesk' }} 
              axisLine={{ stroke: '#00BFFF', opacity: 0.15 }}
              tickLine={false}
            />
            <YAxis 
              tick={{ fill: '#00BFFF', fontSize: 7, fontFamily: 'Space Grotesk' }} 
              axisLine={false}
              tickLine={false}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'rgba(3, 8, 16, 0.95)', 
                borderColor: 'rgba(0, 240, 255, 0.3)', 
                color: '#fff', 
                fontSize: '10px',
                fontFamily: 'Share Tech Mono, monospace',
                boxShadow: '0 0 20px rgba(0, 240, 255, 0.1)',
                backdropFilter: 'blur(8px)',
              }}
              itemStyle={{ color: '#00F0FF' }}
            />
            <Area 
              type="monotone" 
              dataKey="power" 
              stroke="#00F0FF" 
              strokeWidth={2}
              fillOpacity={1} 
              fill="url(#colorPower)"
              filter="url(#glow)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
