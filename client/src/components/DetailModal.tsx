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
  Filler,
} from "chart.js";
import { Line, Bar } from "react-chartjs-2";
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
  type: "ai" | "compute" | "robotics" | "fusion";
}

export function DetailModal({ isOpen, onClose, data, type }: DetailModalProps) {
  const { speakMetrics } = useAudioEngine();

  if (!data) return null;

  const getIcon = () => {
    switch (type) {
      case "ai":
        return <Activity className="text-cyan-400" size={18} />;
      case "compute":
        return <TrendingUp className="text-cyan-400" size={18} />;
      case "robotics":
        return <Calendar className="text-cyan-400" size={18} />;
      case "fusion":
        return <Activity className="text-cyan-400" size={18} />;
      default:
        return <Activity className="text-cyan-400" size={18} />;
    }
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "rgba(3, 8, 16, 0.95)",
        titleColor: "#00F0FF",
        bodyColor: "#fff",
        borderColor: "rgba(0, 240, 255, 0.2)",
        borderWidth: 1,
        padding: 10,
        displayColors: false,
        titleFont: { family: "Space Grotesk", size: 11 },
        bodyFont: { family: "Share Tech Mono", size: 11 },
      },
    },
    scales: {
      x: {
        grid: { color: "rgba(0, 240, 255, 0.06)" },
        ticks: {
          color: "rgba(0, 240, 255, 0.4)",
          font: { size: 9, family: "Space Grotesk" },
        },
      },
      y: {
        grid: { color: "rgba(0, 240, 255, 0.06)" },
        ticks: {
          color: "rgba(0, 240, 255, 0.4)",
          font: { size: 9, family: "Space Grotesk" },
        },
      },
    },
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
            className="fixed inset-0 bg-black/85 backdrop-blur-md z-50"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="fixed inset-0 flex items-end sm:items-center justify-center z-50 pointer-events-none sm:p-4"
          >
            <div
              className="w-full sm:max-w-2xl pointer-events-auto overflow-hidden flex flex-col max-h-[95dvh] sm:max-h-[85vh] rounded-t-xl sm:rounded-lg relative"
              style={{
                background:
                  "linear-gradient(135deg, rgba(0, 240, 255, 0.03) 0%, rgba(3, 8, 16, 0.97) 20%, rgba(6, 13, 26, 0.98) 100%)",
                border: "1px solid rgba(0, 240, 255, 0.15)",
                boxShadow:
                  "0 0 60px rgba(0, 240, 255, 0.08), 0 0 120px rgba(0, 240, 255, 0.03), inset 0 1px 0 rgba(0, 240, 255, 0.1)",
              }}
            >
              {/* Corner brackets */}
              <div
                className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-cyan-500/60 z-20"
                style={{ filter: "drop-shadow(0 0 3px rgba(0,240,255,0.4))" }}
              />
              <div className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-cyan-500/40 z-20" />
              <div className="absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-cyan-500/40 z-20" />
              <div
                className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-cyan-500/60 z-20"
                style={{ filter: "drop-shadow(0 0 3px rgba(0,240,255,0.4))" }}
              />

              {/* Mobile drag handle */}
              <div className="sm:hidden flex justify-center pt-2 pb-1">
                <div className="w-10 h-1 bg-cyan-500/30 rounded-full"></div>
              </div>

              {/* Header */}
              <div
                className="flex items-center justify-between p-3 sm:p-4 lg:p-6 border-b border-cyan-500/15"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(0, 240, 255, 0.04), transparent)",
                }}
              >
                <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                  <div
                    className="p-1.5 sm:p-2 rounded-full border border-cyan-500/20 flex-shrink-0"
                    style={{
                      background:
                        "radial-gradient(circle, rgba(0, 240, 255, 0.1), transparent)",
                    }}
                  >
                    {getIcon()}
                  </div>
                  <div className="min-w-0">
                    <h2
                      className="text-base sm:text-lg lg:text-xl font-bold text-white tracking-wider truncate hud-text-glow-subtle"
                      style={{ fontFamily: "Orbitron, sans-serif" }}
                    >
                      {data.title}
                    </h2>
                    <p
                      className="text-[9px] sm:text-[10px] text-cyan-400/50 uppercase tracking-[0.2em] truncate"
                      style={{ fontFamily: "Space Grotesk, sans-serif" }}
                    >
                      {data.description}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0 ml-2">
                  <button
                    onClick={() => speakMetrics(data.title, data.metrics)}
                    className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-1 sm:py-1.5 border border-cyan-500/25 rounded-full transition-all text-cyan-400 hover:text-cyan-200 hover:border-cyan-400/50 text-[9px] sm:text-[10px] uppercase tracking-wider group"
                    style={{
                      fontFamily: "Space Grotesk, sans-serif",
                      background: "rgba(0, 240, 255, 0.05)",
                    }}
                  >
                    <Mic
                      size={11}
                      className="sm:w-3 sm:h-3 group-hover:animate-pulse"
                    />
                    <span className="hidden sm:inline">Read aloud</span>
                  </button>
                  <button
                    onClick={onClose}
                    className="p-1.5 sm:p-2 hover:bg-cyan-500/10 rounded-full transition-colors text-cyan-500/60 hover:text-cyan-300"
                  >
                    <X size={18} className="sm:w-5 sm:h-5" />
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="p-3 sm:p-4 lg:p-6 overflow-y-auto custom-scrollbar space-y-4 sm:space-y-6 lg:space-y-8 overscroll-contain">
                {/* Key Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
                  {data.metrics.map((metric, idx) => (
                    <div
                      key={idx}
                      className="hud-metric group hover:border-cyan-500/25 transition-colors relative overflow-hidden"
                    >
                      <div
                        className="text-[8px] sm:text-[9px] text-cyan-500/45 uppercase tracking-[0.15em] mb-0.5 sm:mb-1"
                        style={{ fontFamily: "Space Grotesk, sans-serif" }}
                      >
                        {metric.label}
                      </div>
                      <div
                        className="text-base sm:text-xl font-bold text-white"
                        style={{ fontFamily: "Share Tech Mono, monospace" }}
                      >
                        {metric.value}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Chart Section */}
                {data.chartData && (
                  <div
                    className="p-3 sm:p-4 relative"
                    style={{
                      background: "rgba(0, 240, 255, 0.02)",
                      border: "1px solid rgba(0, 240, 255, 0.08)",
                    }}
                  >
                    <h3
                      className="text-[9px] sm:text-[10px] font-bold text-cyan-400/70 uppercase tracking-[0.2em] mb-3 sm:mb-4"
                      style={{ fontFamily: "Orbitron, sans-serif" }}
                    >
                      Performance Trend
                    </h3>
                    <div className="h-[160px] sm:h-[200px] w-full">
                      {type === "robotics" || type === "compute" ? (
                        <Bar data={data.chartData} options={chartOptions} />
                      ) : (
                        <Line
                          data={data.chartData}
                          options={{
                            ...chartOptions,
                            elements: {
                              line: { tension: 0.4 },
                              point: {
                                radius: 3,
                                hoverRadius: 5,
                                backgroundColor: "#030810",
                                borderWidth: 2,
                              },
                            },
                          }}
                        />
                      )}
                    </div>
                    {/* Grid overlay */}
                    <div className="absolute inset-0 hud-grid opacity-20 pointer-events-none" />
                  </div>
                )}

                {/* Timeline */}
                <div>
                  <h3
                    className="text-[10px] sm:text-xs font-bold text-cyan-400/70 uppercase tracking-[0.2em] mb-3 sm:mb-4 flex items-center gap-2"
                    style={{ fontFamily: "Orbitron, sans-serif" }}
                  >
                    <span
                      className="w-1 h-3 sm:h-4 rounded-full"
                      style={{
                        background:
                          "linear-gradient(180deg, rgba(0, 240, 255, 0.8), transparent)",
                      }}
                    />
                    Historical Progression
                  </h3>
                  <div className="space-y-3 sm:space-y-4 relative pl-3 sm:pl-4 border-l border-cyan-500/8">
                    {data.history.map((item, idx) => (
                      <div key={idx} className="relative pl-4 sm:pl-6 group">
                        <div
                          className="absolute left-[-17px] sm:left-[-21px] top-1.5 w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full border border-cyan-500/25 group-hover:border-cyan-400/60 transition-colors"
                          style={{ background: "rgba(3, 8, 16, 0.9)" }}
                        >
                          <div className="absolute inset-0.5 rounded-full bg-cyan-500/40 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>

                        <div className="flex flex-col gap-1 p-2 sm:p-3 rounded hover:bg-cyan-500/3 transition-colors border border-transparent hover:border-cyan-500/8">
                          <div className="flex items-center gap-2 sm:gap-3">
                            <span
                              className="text-xs sm:text-sm text-cyan-300/80 font-bold flex-shrink-0"
                              style={{
                                fontFamily: "Share Tech Mono, monospace",
                              }}
                            >
                              {item.year}
                            </span>
                            <span
                              className="text-xs sm:text-sm text-white/80"
                              style={{
                                fontFamily: "Space Grotesk, sans-serif",
                              }}
                            >
                              {item.event}
                            </span>
                          </div>
                          <div
                            className="text-[9px] sm:text-[10px] text-cyan-500/50 px-2 py-0.5 sm:py-1 border border-cyan-500/8 w-fit"
                            style={{
                              fontFamily: "Share Tech Mono, monospace",
                              background: "rgba(0, 240, 255, 0.02)",
                            }}
                          >
                            {item.metric}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div
                className="p-3 sm:p-4 border-t border-cyan-500/10 flex justify-between items-center text-[8px] sm:text-[9px] text-cyan-500/25"
                style={{
                  fontFamily: "Share Tech Mono, monospace",
                  background: "rgba(0, 240, 255, 0.015)",
                }}
              >
                <div>DATA SOURCE: SINGULARITY NET / METACULUS</div>
                <div>SYNCED: {new Date().toLocaleDateString()}</div>
              </div>

              {/* Scanlines */}
              <div className="absolute inset-0 hud-scanlines pointer-events-none" />
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
