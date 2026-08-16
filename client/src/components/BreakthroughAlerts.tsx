import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { useAudioEngine } from "@/hooks/useAudioEngine";
import {
  AlertTriangle,
  Bell,
  BellOff,
  Check,
  ExternalLink,
  RefreshCw,
  Settings,
  X,
  Zap,
  AlertCircle,
  Info,
} from "lucide-react";

interface Alert {
  id: number;
  articleId: number;
  severity: "low" | "medium" | "high" | "critical";
  category: string;
  matchedKeywords: string[];
  score: number;
  title: string;
  summary: string | null;
  articleUrl: string;
  notificationSent: boolean;
  isAcknowledged: boolean;
  triggeredAt: Date;
}

const SEVERITY_CONFIG = {
  critical: {
    icon: Zap,
    color: "text-red-400",
    bgColor: "bg-red-500/20",
    borderColor: "border-red-500/50",
    pulseColor: "bg-red-500",
    label: "CRITICAL",
  },
  high: {
    icon: AlertTriangle,
    color: "text-orange-400",
    bgColor: "bg-orange-500/20",
    borderColor: "border-orange-500/50",
    pulseColor: "bg-orange-500",
    label: "HIGH",
  },
  medium: {
    icon: AlertCircle,
    color: "text-yellow-400",
    bgColor: "bg-yellow-500/20",
    borderColor: "border-yellow-500/50",
    pulseColor: "bg-yellow-500",
    label: "MEDIUM",
  },
  low: {
    icon: Info,
    color: "text-cyan-400",
    bgColor: "bg-cyan-500/20",
    borderColor: "border-cyan-500/50",
    pulseColor: "bg-cyan-500",
    label: "LOW",
  },
};

export function BreakthroughAlerts() {
  const [showSettings, setShowSettings] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const { playClickSound, playHoverSound } = useAudioEngine();

  // Fetch alerts
  const {
    data: alerts,
    isLoading,
    refetch,
  } = trpc.alerts.list.useQuery(
    { limit: 10, unacknowledgedOnly: false },
    { refetchInterval: 30000 } // Refetch every 30 seconds
  );

  // Fetch stats
  const { data: stats } = trpc.alerts.stats.useQuery(undefined, {
    refetchInterval: 60000,
  });

  // Fetch settings
  const { data: settings, refetch: refetchSettings } =
    trpc.alerts.getSettings.useQuery();

  // Mutations
  const scanMutation = trpc.alerts.scan.useMutation({
    onSuccess: () => {
      refetch();
      setIsScanning(false);
    },
    onError: () => setIsScanning(false),
  });

  const acknowledgeMutation = trpc.alerts.acknowledge.useMutation({
    onSuccess: () => refetch(),
  });

  const updateSettingsMutation = trpc.alerts.updateSettings.useMutation({
    onSuccess: () => refetchSettings(),
  });

  const sendNotificationsMutation = trpc.alerts.sendNotifications.useMutation();

  const handleScan = () => {
    playClickSound();
    setIsScanning(true);
    scanMutation.mutate();
  };

  const handleAcknowledge = (alertId: number) => {
    playClickSound();
    acknowledgeMutation.mutate({ alertId });
  };

  const handleToggleNotifications = () => {
    playClickSound();
    if (settings) {
      updateSettingsMutation.mutate({
        notificationsEnabled: !settings.notificationsEnabled,
      });
    }
  };

  const formatDate = (date: Date | string) => {
    const d = new Date(date);
    return d.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const unacknowledgedCount =
    alerts?.filter(a => !a.isAcknowledged).length || 0;

  return (
    <div className="hud-panel p-3 sm:p-4 h-full flex flex-col relative overflow-hidden">
      {/* Header */}
      <div className="flex justify-between items-center mb-3 sm:mb-4 border-b border-cyan-500/30 pb-2">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <AlertTriangle size={14} className="sm:w-4 sm:h-4 text-cyan-400" />
          <span className="text-[10px] sm:text-xs text-cyan-500/70 uppercase tracking-widest">
            Alerts
          </span>
          {unacknowledgedCount > 0 && (
            <span className="px-2 py-0.5 text-[10px] bg-red-500/20 border border-red-500/50 text-red-400 rounded-full animate-pulse">
              {unacknowledgedCount} NEW
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            onClick={handleToggleNotifications}
            onMouseEnter={playHoverSound}
            className={`p-1.5 rounded transition-colors active:scale-95 ${
              settings?.notificationsEnabled
                ? "bg-green-500/20 text-green-400 hover:bg-green-500/30"
                : "bg-gray-500/20 text-gray-400 hover:bg-gray-500/30"
            }`}
            title={
              settings?.notificationsEnabled
                ? "Notifications ON"
                : "Notifications OFF"
            }
          >
            {settings?.notificationsEnabled ? (
              <Bell size={14} />
            ) : (
              <BellOff size={14} />
            )}
          </button>
          <button
            onClick={() => {
              playClickSound();
              setShowSettings(!showSettings);
            }}
            onMouseEnter={playHoverSound}
            className="p-1.5 hover:bg-cyan-500/10 rounded transition-colors"
            title="Settings"
          >
            <Settings size={14} />
          </button>
          <button
            onClick={handleScan}
            onMouseEnter={playHoverSound}
            disabled={isScanning || scanMutation.isPending}
            className="p-1.5 hover:bg-cyan-500/10 rounded transition-colors disabled:opacity-50"
            title="Scan for breakthroughs"
          >
            <RefreshCw size={14} className={isScanning ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* Stats bar */}
      {stats && (
        <div className="text-[9px] text-cyan-500/50 flex gap-3 mb-3 flex-wrap">
          <span>Total: {stats.total}</span>
          <span>•</span>
          <span className="text-red-400">
            Critical:{" "}
            {stats.bySeverity.find(
              (s: { severity: string }) => s.severity === "critical"
            )?.count || 0}
          </span>
          <span className="text-orange-400">
            High:{" "}
            {stats.bySeverity.find(
              (s: { severity: string }) => s.severity === "high"
            )?.count || 0}
          </span>
          <span className="text-yellow-400">
            Medium:{" "}
            {stats.bySeverity.find(
              (s: { severity: string }) => s.severity === "medium"
            )?.count || 0}
          </span>
        </div>
      )}

      {/* Settings Panel */}
      {showSettings && settings && (
        <div className="mb-4 p-3 bg-cyan-900/20 border border-cyan-500/30 rounded">
          <h4 className="text-xs text-cyan-400 mb-2 uppercase tracking-wider">
            Alert Settings
          </h4>
          <div className="space-y-2 text-[10px]">
            <div className="flex justify-between items-center">
              <span className="text-cyan-500/70">
                Min Severity for Notifications:
              </span>
              <select
                value={settings.minSeverityForNotification}
                onChange={e => {
                  playClickSound();
                  updateSettingsMutation.mutate({
                    minSeverityForNotification: e.target.value as
                      | "low"
                      | "medium"
                      | "high"
                      | "critical",
                  });
                }}
                className="bg-cyan-900/50 border border-cyan-500/30 text-cyan-300 text-[10px] px-2 py-1 rounded"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-cyan-500/70">Categories:</span>
              <span className="text-cyan-300">
                {settings.categories.join(", ")}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Alerts List */}
      <div className="flex-1 overflow-y-auto pr-1 sm:pr-2 space-y-2 sm:space-y-3 scrollbar-thin scrollbar-thumb-cyan-500/30 scrollbar-track-transparent overscroll-contain">
        {isLoading ? (
          <div className="text-cyan-500/50 text-xs animate-pulse">
            &gt; Scanning intelligence network for breakthroughs...
          </div>
        ) : alerts && alerts.length > 0 ? (
          alerts.map(alert => {
            const config = SEVERITY_CONFIG[alert.severity];
            const Icon = config.icon;

            return (
              <div
                key={alert.id}
                className={`relative border-l-2 ${config.borderColor} ${config.bgColor} pl-3 pr-2 py-2 transition-all ${
                  !alert.isAcknowledged
                    ? "ring-1 ring-inset ring-white/10"
                    : "opacity-70"
                }`}
              >
                {/* Severity indicator */}
                <div className="flex justify-between items-start mb-1">
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <Icon size={12} className={config.color} />
                    <span className={`text-[9px] font-bold ${config.color}`}>
                      {config.label}
                    </span>
                    <span className="text-[9px] text-cyan-500/50 uppercase">
                      {alert.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[9px] text-cyan-500/40">
                      {formatDate(alert.triggeredAt)}
                    </span>
                    {!alert.isAcknowledged && (
                      <button
                        onClick={() => handleAcknowledge(alert.id)}
                        onMouseEnter={playHoverSound}
                        className="p-1 hover:bg-cyan-500/20 rounded transition-colors"
                        title="Acknowledge"
                      >
                        <Check size={10} className="text-green-400" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Title */}
                <h4
                  className="text-[10px] sm:text-[11px] text-cyan-200 font-medium mb-1 line-clamp-2 cursor-pointer hover:text-cyan-100 active:text-cyan-50 transition-colors"
                  onClick={() => {
                    playClickSound();
                    window.open(alert.articleUrl, "_blank");
                  }}
                >
                  {alert.title}
                  <ExternalLink size={10} className="inline ml-1 opacity-50" />
                </h4>

                {/* Score and keywords */}
                <div className="flex items-center gap-2 text-[9px]">
                  <span className={`${config.color} font-mono`}>
                    SCORE: {alert.score}/100
                  </span>
                  <span className="text-cyan-500/40">|</span>
                  <span className="text-cyan-500/50 truncate">
                    {alert.matchedKeywords.slice(0, 3).join(", ")}
                    {alert.matchedKeywords.length > 3 &&
                      ` +${alert.matchedKeywords.length - 3}`}
                  </span>
                </div>

                {/* Pulse animation for unacknowledged critical/high */}
                {!alert.isAcknowledged &&
                  (alert.severity === "critical" ||
                    alert.severity === "high") && (
                    <div
                      className={`absolute left-0 top-0 w-0.5 h-full ${config.pulseColor} animate-pulse`}
                    />
                  )}
              </div>
            );
          })
        ) : (
          <div className="text-cyan-500/50 text-xs text-center py-8">
            <AlertTriangle size={24} className="mx-auto mb-2 opacity-50" />
            <p>No breakthrough alerts detected.</p>
            <button
              onClick={handleScan}
              className="mt-2 text-cyan-400 hover:text-cyan-300 underline text-[10px]"
            >
              Scan news for breakthroughs
            </button>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="mt-1.5 sm:mt-2 pt-1.5 sm:pt-2 border-t border-cyan-500/20 text-[8px] sm:text-[9px] text-cyan-500/40 flex justify-between">
        <span>Keywords: breakthrough, record...</span>
        <span className="hidden sm:inline">Auto-scan: 30s</span>
      </div>

      {/* Scanline overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(0,240,255,0.02)_50%)] bg-[length:100%_4px] pointer-events-none"></div>
    </div>
  );
}
