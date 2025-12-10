import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import { SINGULARITY_DATA } from "@/lib/data";

export function AIRadarChart() {
  return (
    <div className="h-full w-full flex flex-col">
      <h3 className="text-cyan-400 text-xs tracking-widest uppercase mb-4 border-b border-cyan-500/30 pb-2">
        AGI Capabilities Matrix
      </h3>
      <div className="flex-1 min-h-[250px] relative">
        {/* Background Grid Effect */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-cyan-500/10 via-transparent to-transparent opacity-50"></div>
        
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="80%" data={SINGULARITY_DATA.aiProgress.radarData}>
            <PolarGrid stroke="#00BFFF" strokeOpacity={0.2} />
            <PolarAngleAxis 
              dataKey="subject" 
              tick={{ fill: '#00F0FF', fontSize: 10, fontFamily: 'Orbitron' }} 
            />
            <PolarRadiusAxis angle={30} domain={[0, 150]} tick={false} axisLine={false} />
            <Radar
              name="Capabilities"
              dataKey="A"
              stroke="#00F0FF"
              strokeWidth={2}
              fill="#00F0FF"
              fillOpacity={0.3}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
      
      <div className="grid grid-cols-2 gap-2 mt-4 text-[10px] text-cyan-300/80 font-mono">
        <div className="flex justify-between border-b border-cyan-500/20 pb-1">
          <span>MMLU Score</span>
          <span className="text-white">{SINGULARITY_DATA.aiProgress.mmlu}%</span>
        </div>
        <div className="flex justify-between border-b border-cyan-500/20 pb-1">
          <span>Reasoning</span>
          <span className="text-white">{SINGULARITY_DATA.aiProgress.reasoning}%</span>
        </div>
        <div className="flex justify-between border-b border-cyan-500/20 pb-1">
          <span>Multimodal</span>
          <span className="text-white">{SINGULARITY_DATA.aiProgress.multimodal}%</span>
        </div>
        <div className="flex justify-between border-b border-cyan-500/20 pb-1">
          <span>SOTA Speed</span>
          <span className="text-white">{SINGULARITY_DATA.aiProgress.sotaSpeed}</span>
        </div>
      </div>
    </div>
  );
}
