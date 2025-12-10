import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { SINGULARITY_DATA } from "@/lib/data";
import { useAudioEngine } from "@/hooks/useAudioEngine";

export function ComputeChart() {
  const { playHoverSound } = useAudioEngine();

  return (
    <div 
      className="h-full w-full flex flex-col"
      onMouseEnter={playHoverSound}
    >
      <div className="flex-1 min-h-[100px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={SINGULARITY_DATA.compute.growthCurve}
            margin={{ top: 5, right: 5, left: -20, bottom: 0 }}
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
              tick={{ fill: '#00BFFF', fontSize: 9 }} 
              axisLine={{ stroke: '#00BFFF', opacity: 0.3 }}
              tickLine={false}
            />
            <YAxis 
              tick={{ fill: '#00BFFF', fontSize: 9 }} 
              axisLine={false}
              tickLine={false}
            />
            <Tooltip 
              contentStyle={{ backgroundColor: '#050A14', borderColor: '#00F0FF', color: '#fff', fontSize: '12px' }}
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

      <div className="mt-2 grid grid-cols-2 gap-2">
        <div className="bg-cyan-900/20 p-1.5 border border-cyan-500/20">
          <div className="text-[9px] text-cyan-400 uppercase">FLOP Cost</div>
          <div className="text-sm font-bold text-white">${SINGULARITY_DATA.compute.flopCost}</div>
        </div>
        <div className="bg-cyan-900/20 p-1.5 border border-cyan-500/20">
          <div className="text-[9px] text-cyan-400 uppercase">NVIDIA Share</div>
          <div className="text-sm font-bold text-white">{SINGULARITY_DATA.compute.nvidiaShare}%</div>
        </div>
        <div className="bg-cyan-900/20 p-1.5 border border-cyan-500/20 col-span-2">
          <div className="text-[9px] text-cyan-400 uppercase mb-1">Top Clusters</div>
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {SINGULARITY_DATA.compute.topClusters.map((c, i) => (
              <div key={i} className="flex-shrink-0 bg-black/40 px-2 py-1 border border-cyan-500/30 rounded text-[9px] min-w-[80px]">
                <span className="text-white font-bold block truncate">{c.name}</span>
                <span className="block text-cyan-500/70 text-[8px]">{c.size.toLocaleString()} {c.type}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
