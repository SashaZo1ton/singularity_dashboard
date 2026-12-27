import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { useAudioEngine } from "@/hooks/useAudioEngine";
import { useSession } from "@/hooks/useSession";
import {
  AlertTriangle,
  X,
  ExternalLink,
  Zap,
  AlertCircle,
  Info,
} from "lucide-react";

interface Alert {
  id: number;
  severity: "low" | "medium" | "high" | "critical";
  category: string;
  score: number;
  title: string;
  articleUrl: string;
  isAcknowledged: boolean;
}

const SEVERITY_CONFIG = {
  critical: {
    icon: Zap,
    color: "text-red-400",
    bgColor: "bg-red-500/10",
    borderColor: "border-red-500",
    glowColor: "shadow-[0_0_20px_rgba(239,68,68,0.5)]",
  },
  high: {
    icon: AlertTriangle,
    color: "text-orange-400",
    bgColor: "bg-orange-500/10",
    borderColor: "border-orange-500",
    glowColor: "shadow-[0_0_20px_rgba(249,115,22,0.5)]",
  },
  medium: {
    icon: AlertCircle,
    color: "text-yellow-400",
    bgColor: "bg-yellow-500/10",
    borderColor: "border-yellow-500",
    glowColor: "shadow-[0_0_15px_rgba(234,179,8,0.3)]",
  },
  low: {
    icon: Info,
    color: "text-cyan-400",
    bgColor: "bg-cyan-500/10",
    borderColor: "border-cyan-500",
    glowColor: "shadow-[0_0_10px_rgba(6,182,212,0.3)]",
  },
};

export function BreakthroughToast() {
  const [visibleAlerts, setVisibleAlerts] = useState<Alert[]>([]);
  const [dismissedIds, setDismissedIds] = useState<Set<number>>(new Set());
  const { playClickSound } = useAudioEngine();

  // Fetch unacknowledged alerts
  const { data: alerts } = trpc.alerts.list.useQuery(
    { limit: 5, unacknowledgedOnly: true },
    { refetchInterval: 15000 } // Check every 15 seconds
  );

  const { isOwner } = useSession();
  const acknowledgeMutation = trpc.alerts.acknowledge.useMutation();

  // Update visible alerts when new ones come in
  useEffect(() => {
    if (alerts) {
      const newAlerts = alerts.filter(
        a =>
          !dismissedIds.has(a.id) &&
          (a.severity === "critical" || a.severity === "high")
      );
      setVisibleAlerts(newAlerts.slice(0, 3)); // Show max 3 toasts
    }
  }, [alerts, dismissedIds]);

  const handleDismiss = (alertId: number) => {
    playClickSound();
    // Dismissal is always local so any visitor can clear a toast. Marking the
    // alert acknowledged server-side is an owner action — it changes shared
    // state and would otherwise let anyone silence the owner's alert queue.
    setDismissedIds(prev => new Set(Array.from(prev).concat(alertId)));
    if (isOwner) acknowledgeMutation.mutate({ alertId });
  };

  const handleOpenArticle = (url: string, alertId: number) => {
    playClickSound();
    window.open(url, "_blank");
    handleDismiss(alertId);
  };

  if (visibleAlerts.length === 0) return null;

  return (
    <div className="fixed top-14 sm:top-20 right-2 sm:right-4 left-2 sm:left-auto z-50 flex flex-col gap-2 sm:gap-3 sm:max-w-sm">
      {visibleAlerts.map((alert, index) => {
        const config = SEVERITY_CONFIG[alert.severity];
        const Icon = config.icon;

        return (
          <div
            key={alert.id}
            className={`
              ${config.bgColor} ${config.borderColor} ${config.glowColor}
              border-l-4 backdrop-blur-md rounded-r-lg p-3 sm:p-4
              animate-[slideIn_0.3s_ease-out]
              transition-all duration-300
            `}
            style={{ animationDelay: `${index * 100}ms` }}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <Icon
                  size={16}
                  className={`sm:w-[18px] sm:h-[18px] ${config.color} animate-pulse`}
                />
                <span
                  className={`text-xs font-bold ${config.color} uppercase tracking-wider`}
                >
                  {alert.severity} ALERT
                </span>
                <span className="text-[10px] text-cyan-500/50 uppercase">
                  {alert.category}
                </span>
              </div>
              <button
                onClick={() => handleDismiss(alert.id)}
                className="p-1 hover:bg-white/10 rounded transition-colors"
              >
                <X size={14} className="text-cyan-500/50" />
              </button>
            </div>

            {/* Title */}
            <p className="text-xs sm:text-sm text-cyan-100 font-semibold line-clamp-2 mb-1.5 sm:mb-2">
              {alert.title}
            </p>

            {/* Footer */}
            <div className="flex items-center justify-between">
              <span className={`text-[10px] ${config.color} font-mono`}>
                SCORE: {alert.score}/100
              </span>
              <button
                onClick={() => handleOpenArticle(alert.articleUrl, alert.id)}
                className="flex items-center gap-1 text-[10px] text-cyan-400 hover:text-cyan-300 transition-colors"
              >
                Read More <ExternalLink size={10} />
              </button>
            </div>

            {/* Progress bar for auto-dismiss */}
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-cyan-900/50 overflow-hidden rounded-b-lg">
              <div
                className={`h-full ${config.borderColor.replace("border", "bg")} animate-[shrink_10s_linear_forwards]`}
                onAnimationEnd={() => handleDismiss(alert.id)}
              />
            </div>
          </div>
        );
      })}

      <style>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateX(100%);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
        @keyframes shrink {
          from {
            width: 100%;
          }
          to {
            width: 0%;
          }
        }
      `}</style>
    </div>
  );
}
