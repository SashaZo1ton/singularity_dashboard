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
      {/* Overlay Metrics */}
      <div className="absolute top-0 right-0 z-10 flex gap-2 sm:gap-3">
        <div className="text-right">
          <div className="text-[7px] sm:text-[8px] text-cyan-500/70 uppercase">FLOP Cost</div>
          <div className="text-[10px] sm:text-xs font-bold text-white">${SINGULARITY_DATA.compute.flopCost}</div>
        </div>
        <div className="text-right">
          <div className="text-[7px] sm:text-[8px] text-cyan-500/70 uppercase">NVIDIA</div>
          <div className="text-[10px] sm:text-xs font-bold text-white">{SINGULARITY_DATA.compute.nvidiaShare}%</div>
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
                <stop offset="5%" stopColor="#00F0FF" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#00F0FF" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#00BFFF" strokeOpacity={0.1} vertical={false} />
            <XAxis 
              dataKey="year" 
              tick={{ fill: '#00BFFF', fontSize: 8 }} 
              axisLine={{ stroke: '#00BFFF', opacity: 0.3 }}
              tickLine={false}
            />
            <YAxis 
              tick={{ fill: '#00BFFF', fontSize: 8 }} 
              axisLine={false}
              tickLine={false}
            />
            <Tooltip 
              contentStyle={{ backgroundColor: '#050A14', borderColor: '#00F0FF', color: '#fff', fontSize: '11px' }}
              itemStyle={{ color: '#00F0FF' }}
            />
            <Area 
              type="monotone" 
              dataKey="power" 
              stroke="#00F0FF" 
              fillOpacity={1} 
              fill="url(#colorPower)" 
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
