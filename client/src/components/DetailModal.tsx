import { X, TrendingUp, Calendar, Activity, Mic } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import { useAudioEngine } from "@/hooks/useAudioEngine";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface HistoryItem {
  year: string;
  event: string;
  metric: string;
}

interface MetricItem {
  label: string;
  value: string;
}

interface ChartDataPoint {
  label: string;
  value: number;
}

interface DetailData {
  title: string;
  description: string;
  history: HistoryItem[];
  metrics: MetricItem[];
  chartData?: {
    labels: string[];
    datasets: {
      label: string;
      data: number[];
      borderColor?: string;
      backgroundColor?: string;
    }[];
  };
}

interface DetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: DetailData | null;
  type: 'ai' | 'compute' | 'robotics' | 'fusion';
}

export function DetailModal({ isOpen, onClose, data, type }: DetailModalProps) {
  const { speakMetrics } = useAudioEngine();
  
  if (!data) return null;

  const getIcon = () => {
    switch (type) {
      case 'ai': return <Activity className="text-cyan-400" size={18} />;
      case 'compute': return <TrendingUp className="text-cyan-400" size={18} />;
      case 'robotics': return <Calendar className="text-cyan-400" size={18} />;
      case 'fusion': return <Activity className="text-cyan-400" size={18} />;
      default: return <Activity className="text-cyan-400" size={18} />;
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50"
          />

          {/* Modal - Full screen on mobile */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed inset-0 flex items-end sm:items-center justify-center z-50 pointer-events-none sm:p-4"
          >
            <div className="w-full sm:max-w-2xl bg-[#050A14] border border-cyan-500/30 sm:rounded-lg shadow-[0_0_50px_rgba(0,240,255,0.1)] pointer-events-auto overflow-hidden flex flex-col max-h-[95dvh] sm:max-h-[85vh] rounded-t-xl sm:rounded-lg">
              
              {/* Mobile drag handle */}
              <div className="sm:hidden flex justify-center pt-2 pb-1">
                <div className="w-10 h-1 bg-cyan-500/30 rounded-full"></div>
              </div>

              {/* Header */}
              <div className="flex items-center justify-between p-3 sm:p-4 lg:p-6 border-b border-cyan-500/20 bg-cyan-950/20">
                <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                  <div className="p-1.5 sm:p-2 rounded-full bg-cyan-500/10 border border-cyan-500/20 flex-shrink-0">
                    {getIcon()}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg lg:text-xl font-bold text-white tracking-wider font-display truncate">{data.title}</h2>
                    <p className="text-[10px] sm:text-xs text-cyan-400/70 uppercase tracking-widest truncate">{data.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0 ml-2">
                  <button 
                    onClick={() => speakMetrics(data.title, data.metrics)}
                    className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-1 sm:py-1.5 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 rounded-full transition-all text-cyan-400 hover:text-cyan-200 text-[10px] sm:text-xs font-mono uppercase tracking-wider group"
                  >
                    <Mic size={12} className="sm:w-3.5 sm:h-3.5 group-hover:animate-pulse" />
                    <span className="hidden sm:inline">Ask JARVIS</span>
                  </button>
                  <button 
                    onClick={onClose}
                    className="p-1.5 sm:p-2 hover:bg-cyan-500/10 rounded-full transition-colors text-cyan-500 hover:text-cyan-300"
                  >
                    <X size={18} className="sm:w-5 sm:h-5" />
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="p-3 sm:p-4 lg:p-6 overflow-y-auto custom-scrollbar space-y-4 sm:space-y-6 lg:space-y-8 overscroll-contain">
                
                {/* Key Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-4">
                  {data.metrics.map((metric, idx) => (
                    <div key={idx} className="bg-cyan-900/10 border border-cyan-500/10 p-2.5 sm:p-4 rounded-lg relative overflow-hidden group hover:border-cyan-500/30 transition-colors">
                      <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                      <div className="text-[9px] sm:text-[10px] text-cyan-500/60 uppercase tracking-widest mb-0.5 sm:mb-1">{metric.label}</div>
                      <div className="text-base sm:text-xl font-bold text-white font-mono">{metric.value}</div>
                    </div>
                  ))}
                </div>

                {/* Chart Section */}
                {data.chartData && (
                  <div className="bg-cyan-900/5 border border-cyan-500/10 p-3 sm:p-4 rounded-lg">
                    <h3 className="text-[10px] sm:text-xs font-bold text-cyan-400 uppercase tracking-widest mb-3 sm:mb-4">Performance Trend</h3>
                    <div className="h-[160px] sm:h-[200px] w-full">
                      {type === 'robotics' || type === 'compute' ? (
                        <Bar 
                          data={data.chartData} 
                          options={{
                            responsive: true,
                            maintainAspectRatio: false,
                            plugins: {
                              legend: { display: false },
                              tooltip: {
                                backgroundColor: 'rgba(5, 10, 20, 0.9)',
                                titleColor: '#22d3ee',
                                bodyColor: '#fff',
                                borderColor: 'rgba(34, 211, 238, 0.3)',
                                borderWidth: 1,
                                padding: 8,
                                displayColors: false,
                              }
                            },
                            scales: {
                              x: {
                                grid: { color: 'rgba(34, 211, 238, 0.1)' },
                                ticks: { color: 'rgba(34, 211, 238, 0.5)', font: { size: 9 } }
                              },
                              y: {
                                grid: { color: 'rgba(34, 211, 238, 0.1)' },
                                ticks: { color: 'rgba(34, 211, 238, 0.5)', font: { size: 9 } }
                              }
                            }
                          }} 
                        />
                      ) : (
                        <Line 
                          data={data.chartData} 
                          options={{
                            responsive: true,
                            maintainAspectRatio: false,
                            plugins: {
                              legend: { display: false },
                              tooltip: {
                                backgroundColor: 'rgba(5, 10, 20, 0.9)',
                                titleColor: '#22d3ee',
                                bodyColor: '#fff',
                                borderColor: 'rgba(34, 211, 238, 0.3)',
                                borderWidth: 1,
                                padding: 8,
                                displayColors: false,
                              }
                            },
                            scales: {
                              x: {
                                grid: { color: 'rgba(34, 211, 238, 0.1)' },
                                ticks: { color: 'rgba(34, 211, 238, 0.5)', font: { size: 9 } }
                              },
                              y: {
                                grid: { color: 'rgba(34, 211, 238, 0.1)' },
                                ticks: { color: 'rgba(34, 211, 238, 0.5)', font: { size: 9 } }
                              }
                            },
                            elements: {
                              line: { tension: 0.4 },
                              point: { radius: 3, hoverRadius: 5, backgroundColor: '#000', borderWidth: 2 }
                            }
                          }} 
                        />
                      )}
                    </div>
                  </div>
                )}

                {/* Timeline */}
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-cyan-400 uppercase tracking-widest mb-3 sm:mb-4 flex items-center gap-2">
                    <span className="w-1 h-3 sm:h-4 bg-cyan-500 rounded-full" />
                    Historical Progression
                  </h3>
                  <div className="space-y-3 sm:space-y-4 relative pl-3 sm:pl-4 border-l border-cyan-500/10">
                    {data.history.map((item, idx) => (
                      <div key={idx} className="relative pl-4 sm:pl-6 group">
                        {/* Timeline Dot */}
                        <div className="absolute left-[-17px] sm:left-[-21px] top-1.5 w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#050A14] border border-cyan-500/30 group-hover:border-cyan-400 group-hover:bg-cyan-500/20 transition-colors">
                          <div className="absolute inset-0.5 rounded-full bg-cyan-500/50 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                        
                        <div className="flex flex-col gap-1 p-2 sm:p-3 rounded hover:bg-cyan-500/5 transition-colors border border-transparent hover:border-cyan-500/10">
                          <div className="flex items-center gap-2 sm:gap-3">
                            <span className="text-xs sm:text-sm font-mono text-cyan-300 font-bold flex-shrink-0">{item.year}</span>
                            <span className="text-xs sm:text-sm text-white/90">{item.event}</span>
                          </div>
                          <div className="text-[10px] sm:text-xs font-mono text-cyan-500/70 bg-cyan-950/30 px-2 py-0.5 sm:py-1 rounded border border-cyan-500/10 w-fit">
                            {item.metric}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* Footer */}
              <div className="p-3 sm:p-4 border-t border-cyan-500/20 bg-cyan-950/10 flex justify-between items-center text-[9px] sm:text-[10px] text-cyan-500/40 font-mono">
                <div>DATA SOURCE: SINGULARITY NET / METACULUS</div>
                <div>SYNCED: {new Date().toLocaleDateString()}</div>
              </div>

            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
