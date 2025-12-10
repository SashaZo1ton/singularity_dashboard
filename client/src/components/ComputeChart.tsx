import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { SINGULARITY_DATA } from "@/lib/data";

const data = SINGULARITY_DATA.countdown.acceleration.map((val, i) => ({
  name: `M${i + 1}`,
  value: val
}));

export function ComputeChart() {
  return (
    <div className="h-full w-full flex flex-col">
      <h3 className="text-cyan-400 text-xs tracking-widest uppercase mb-4 border-b border-cyan-500/30 pb-2">
        Compute Acceleration Curve
      </h3>
      
      <div className="flex-1 min-h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00F0FF" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#00F0FF" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#00BFFF" strokeOpacity={0.1} vertical={false} />
            <XAxis 
              dataKey="name" 
              tick={{ fill: '#00BFFF', fontSize: 10 }} 
              axisLine={{ stroke: '#00BFFF', opacity: 0.3 }}
              tickLine={false}
            />
            <YAxis 
              tick={{ fill: '#00BFFF', fontSize: 10 }} 
              axisLine={false}
              tickLine={false}
            />
            <Tooltip 
              contentStyle={{ backgroundColor: '#050A14', borderColor: '#00F0FF', color: '#fff' }}
              itemStyle={{ color: '#00F0FF' }}
            />
            <Area 
              type="monotone" 
              dataKey="value" 
              stroke="#00F0FF" 
              fillOpacity={1} 
              fill="url(#colorValue)" 
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <div className="bg-cyan-900/20 p-2 border border-cyan-500/20">
          <div className="text-[10px] text-cyan-400 uppercase">FLOP Cost</div>
          <div className="text-lg font-bold text-white">${SINGULARITY_DATA.compute.flopCost}</div>
        </div>
        <div className="bg-cyan-900/20 p-2 border border-cyan-500/20">
          <div className="text-[10px] text-cyan-400 uppercase">NVIDIA Share</div>
          <div className="text-lg font-bold text-white">{SINGULARITY_DATA.compute.globalGpu.nvidia}%</div>
        </div>
        <div className="bg-cyan-900/20 p-2 border border-cyan-500/20 col-span-3">
          <div className="text-[10px] text-cyan-400 uppercase mb-1">Top Clusters</div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {SINGULARITY_DATA.compute.clusters.map(c => (
              <div key={c.id} className="flex-shrink-0 bg-black/40 px-2 py-1 border border-cyan-500/30 rounded text-[10px]">
                <span className="text-white font-bold">{c.name}</span>
                <span className="block text-cyan-500/70 text-[8px]">{c.desc}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
