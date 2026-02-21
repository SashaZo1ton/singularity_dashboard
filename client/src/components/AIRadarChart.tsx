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
        {/* Radial glow background */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,240,255,0.08)_0%,transparent_70%)]" />
        
        {/* Grid overlay */}
        <div className="absolute inset-0 hud-grid-dense opacity-30" />
        
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="65%" data={SINGULARITY_DATA.ai.radarData}>
            <PolarGrid stroke="#00F0FF" strokeOpacity={0.15} />
            <PolarAngleAxis 
              dataKey="subject" 
              tick={{ fill: '#00E5FF', fontSize: 7, fontFamily: 'Space Grotesk' }} 
            />
            <PolarRadiusAxis angle={30} domain={[0, 150]} tick={false} axisLine={false} />
            <Radar
              name="Capabilities"
              dataKey="A"
              stroke="#00F0FF"
              strokeWidth={2}
              fill="#00F0FF"
              fillOpacity={0.2}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
      
      {/* Metrics grid with HUD styling */}
      <div className="grid grid-cols-2 gap-x-3 sm:gap-x-4 gap-y-1 sm:gap-y-1.5 mt-1 sm:mt-2">
        {[
          { label: 'MMLU', value: `${SINGULARITY_DATA.ai.mmlu}%`, color: 'text-cyan-300' },
          { label: 'Reasoning', value: `${SINGULARITY_DATA.ai.reasoning}%`, color: 'text-cyan-300' },
          { label: 'Multimodal', value: `${SINGULARITY_DATA.ai.multimodal}%`, color: 'text-cyan-300' },
          { label: 'Training', value: `${SINGULARITY_DATA.ai.trainingSpeed}d`, color: 'text-cyan-300' },
        ].map((item, idx) => (
          <div key={idx} className="flex justify-between items-center border-b border-cyan-500/10 pb-1">
            <span className="text-[8px] sm:text-[9px] text-cyan-500/60 tracking-wider" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>{item.label}</span>
            <span className={`text-[9px] sm:text-[10px] font-bold ${item.color}`} style={{ fontFamily: 'Share Tech Mono, monospace' }}>{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
