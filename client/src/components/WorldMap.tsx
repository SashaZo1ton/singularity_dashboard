import { SINGULARITY_DATA } from "@/lib/data";

export function WorldMap() {
  return (
    <div className="h-full w-full flex flex-col relative overflow-hidden">
      <h3 className="text-cyan-400 text-xs tracking-widest uppercase mb-4 border-b border-cyan-500/30 pb-2 z-10">
        Global Risk & Governance
      </h3>
      
      <div className="flex-1 relative flex items-center justify-center">
        <img 
          src="/images/world-map-hologram.png" 
          alt="World Map" 
          className="w-full h-full object-contain opacity-80"
        />
        
        {/* Animated Hotspots */}
        <div className="absolute top-[30%] left-[25%] w-2 h-2 bg-red-500 rounded-full animate-ping"></div>
        <div className="absolute top-[35%] left-[75%] w-2 h-2 bg-cyan-500 rounded-full animate-ping delay-700"></div>
        <div className="absolute top-[25%] left-[50%] w-2 h-2 bg-amber-500 rounded-full animate-ping delay-300"></div>
        
        {/* Overlay Grid */}
        <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(0,240,255,0.05)_50%)] bg-[length:100%_4px] pointer-events-none"></div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 bg-black/60 backdrop-blur-sm p-4 border-t border-cyan-500/30">
        <div className="flex justify-between items-end">
          <div className="space-y-1">
            <div className="text-[10px] text-red-400 uppercase tracking-wider">Cyber Risk</div>
            <div className="w-32 h-1 bg-gray-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-red-500 animate-pulse" 
                style={{ width: `${SINGULARITY_DATA.governance.riskIndex.cyber}%` }}
              ></div>
            </div>
          </div>
          
          <div className="space-y-1">
            <div className="text-[10px] text-amber-400 uppercase tracking-wider">Bio Risk</div>
            <div className="w-32 h-1 bg-gray-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-amber-500 animate-pulse" 
                style={{ width: `${SINGULARITY_DATA.governance.riskIndex.bio}%` }}
              ></div>
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-[10px] text-cyan-400 uppercase tracking-wider">AI Safety</div>
            <div className="w-32 h-1 bg-gray-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-cyan-500 animate-pulse" 
                style={{ width: `${SINGULARITY_DATA.governance.riskIndex.safety}%` }}
              ></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
