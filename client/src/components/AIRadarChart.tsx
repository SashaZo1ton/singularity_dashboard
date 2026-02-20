import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import { SINGULARITY_DATA } from "@/lib/data";
import { useAudioEngine } from "@/hooks/useAudioEngine";

export function AIRadarChart() {
  const { playHoverSound } = useAudioEngine();

  return (
    <div 
      className="h-full w-full flex flex-col"
      onMouseEnter={playHoverSound}
    >
      <div className="flex-1 min-h-[120px] sm:min-h-[150px] relative">
        {/* Background Grid Effect */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-cyan-500/10 via-transparent to-transparent opacity-50"></div>
        
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="65%" data={SINGULARITY_DATA.ai.radarData}>
            <PolarGrid stroke="#00BFFF" strokeOpacity={0.2} />
            <PolarAngleAxis 
              dataKey="subject" 
              tick={{ fill: '#00F0FF', fontSize: 8, fontFamily: 'Orbitron' }} 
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
      
      <div className="grid grid-cols-2 gap-x-3 sm:gap-x-4 gap-y-0.5 sm:gap-y-1 mt-1 sm:mt-2 text-[9px] sm:text-[10px] text-cyan-300/80 font-mono">
        <div className="flex justify-between border-b border-cyan-500/20 pb-0.5 sm:pb-1">
          <span>MMLU</span>
          <span className="text-white">{SINGULARITY_DATA.ai.mmlu}%</span>
        </div>
        <div className="flex justify-between border-b border-cyan-500/20 pb-0.5 sm:pb-1">
          <span>Reasoning</span>
          <span className="text-white">{SINGULARITY_DATA.ai.reasoning}%</span>
        </div>
        <div className="flex justify-between border-b border-cyan-500/20 pb-0.5 sm:pb-1">
          <span>Multimodal</span>
          <span className="text-white">{SINGULARITY_DATA.ai.multimodal}%</span>
        </div>
        <div className="flex justify-between border-b border-cyan-500/20 pb-0.5 sm:pb-1">
          <span>Training</span>
          <span className="text-white">{SINGULARITY_DATA.ai.trainingSpeed}d</span>
        </div>
      </div>
    </div>
  );
}
