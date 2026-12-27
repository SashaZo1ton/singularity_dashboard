import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAudioEngine } from "@/hooks/useAudioEngine";
import type { AlertSeverity, NewsCategory } from "@shared/categories";
import { ManualMetricEditor } from "@/components/ManualMetricEditor";
import { useSession } from "@/hooks/useSession";
import {
  RefreshCw,
  Play,
  Square,
  Clock,
  CheckCircle,
  AlertTriangle,
  Loader2,
  Bell,
  SlidersHorizontal,
} from "lucide-react";

const ALERT_CATEGORY_OPTIONS = [
  "ai",
  "compute",
  "quantum",
  "robotics",
  "fusion",
  "cybersecurity",
] as const satisfies readonly NewsCategory[];
const ALERT_SEVERITY_OPTIONS = [
  "low",
  "medium",
  "high",
  "critical",
] as const satisfies readonly AlertSeverity[];

interface UpdateResult {
  success: boolean;
  timestamp: string;
  news: {
    added: number;
    updated: number;
    errors: number;
    totalInDb: number;
  };
  breakthroughs: {
    scanned: number;
    found: number;
    notificationsSent: number;
    notificationsFailed: number;
  };
  reportSent: boolean;
  duration: number;
}

/**
 * Data-pipeline status and controls.
 *
 * Every visitor sees the read-only status pill. The expandable control panel —
 * which crawls 28 RSS feeds, spends LLM budget and pushes a report to the
 * owner's phone — renders only for the owner. Before this gate, those buttons
 * shipped to anonymous visitors in the site header.
 */
/** "4m ago" style relative time; exact timestamp lives in the title attribute. */
function formatAgo(iso: string): string {
  const minutes = Math.max(
    0,
    Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  );
  if (minutes < 1) return "только что";
  if (minutes < 60) return `${minutes} мин назад`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} ч назад`;
  return `${Math.round(hours / 24)} дн назад`;
}

export function UpdateStatus() {
  const [lastResult, setLastResult] = useState<UpdateResult | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const { playClickSound, playHoverSound } = useAudioEngine();
  const { isOwner } = useSession();
  const [browserPermission, setBrowserPermission] = useState<
    NotificationPermission | "unsupported"
  >(() =>
    typeof window === "undefined" || !("Notification" in window)
      ? "unsupported"
      : Notification.permission
  );

  // Get auto-refresh status
  const utils = trpc.useUtils();
  const { data: metricStatus } = trpc.metrics.current.useQuery(undefined, {
    enabled: isOwner,
    staleTime: 60 * 1000,
  });

  const { data: alertSettings } = trpc.alerts.getSettings.useQuery(undefined, {
    enabled: isOwner,
    staleTime: 60 * 1000,
  });
  const updateAlertSettingsMutation = trpc.alerts.updateSettings.useMutation({
    onSuccess: () => utils.alerts.getSettings.invalidate(),
  });

  const { data: refreshStatus } = trpc.dailyUpdate.status.useQuery(undefined, {
    refetchInterval: 30000, // Check every 30s
  });

  // Run full update mutation
  const runUpdateMutation = trpc.dailyUpdate.runFull.useMutation({
    onSuccess: data => {
      setLastResult(data as UpdateResult);
    },
  });

  // Start auto-refresh mutation
  const startRefreshMutation = trpc.dailyUpdate.startAutoRefresh.useMutation();

  // Stop auto-refresh mutation
  const stopRefreshMutation = trpc.dailyUpdate.stopAutoRefresh.useMutation();

  const handleRunUpdate = () => {
    playClickSound();
    runUpdateMutation.mutate({ sendReport: true });
  };

  const handleToggleAutoRefresh = () => {
    playClickSound();
    if (refreshStatus?.isRunning) {
      stopRefreshMutation.mutate();
    } else {
      startRefreshMutation.mutate({ intervalMinutes: 60 });
    }
  };

  const enableBrowserNotifications = async () => {
    playClickSound();
    if (typeof window === "undefined" || !("Notification" in window)) {
      setBrowserPermission("unsupported");
      return;
    }
    setBrowserPermission(await Notification.requestPermission());
  };

  const updateAlertSettings = (
    settings: Parameters<typeof updateAlertSettingsMutation.mutate>[0]
  ) => {
    playClickSound();
    updateAlertSettingsMutation.mutate(settings);
  };

  const toggleAlertCategory = (
    category: (typeof ALERT_CATEGORY_OPTIONS)[number]
  ) => {
    const selected = (alertSettings?.categories ?? []) as NewsCategory[];
    const categories = selected.includes(category)
      ? selected.filter(item => item !== category)
      : [...selected, category];
    updateAlertSettings({ categories });
  };

  const isRunning = runUpdateMutation.isPending;
  const autoRefreshActive = refreshStatus?.isRunning ?? false;

  return (
    <div className="relative">
      {/* Compact status indicator */}
      <button
        onClick={() => {
          playClickSound();
          if (isOwner) setIsExpanded(!isExpanded);
        }}
        onMouseEnter={playHoverSound}
        className="flex items-center gap-1.5 px-2 py-1 border border-cyan-500/30 rounded bg-cyan-950/30 hover:bg-cyan-950/50 transition-all text-[9px] sm:text-[10px] tracking-wider"
        title="Статус обновления данных"
      >
        {isRunning ? (
          <Loader2 size={10} className="animate-spin text-cyan-400" />
        ) : autoRefreshActive ? (
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
        ) : (
          <div className="w-2 h-2 rounded-full bg-yellow-500/70" />
        )}
        <span className="text-cyan-400 hidden sm:inline">
          {isRunning ? "UPDATING..." : autoRefreshActive ? "AUTO" : "MANUAL"}
        </span>
        <Clock size={10} className="text-cyan-500/50" />
      </button>

      {/* Expanded panel — owner only */}
      {isExpanded && isOwner && (
        <div className="absolute top-full right-0 mt-1 w-72 sm:w-80 bg-[#0a1628] border border-cyan-500/30 rounded-lg shadow-[0_0_30px_rgba(6,182,212,0.15)] z-50 overflow-hidden">
          {/* Header */}
          <div className="px-3 py-2 border-b border-cyan-500/20 bg-cyan-950/30">
            <div className="flex items-center justify-between">
              <span className="text-[10px] sm:text-xs text-cyan-400 tracking-widest font-bold">
                DATA UPDATE CONTROL
              </span>
              <button
                onClick={() => setIsExpanded(false)}
                className="text-cyan-500/50 hover:text-cyan-300 text-xs"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Controls */}
          <div className="p-3 space-y-3">
            {/* Auto-refresh toggle */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {autoRefreshActive ? (
                  <Play size={12} className="text-green-400" />
                ) : (
                  <Square size={12} className="text-yellow-500/70" />
                )}
                <div>
                  <div className="text-[10px] sm:text-xs text-cyan-300">
                    Авто-обновление
                  </div>
                  <div className="text-[8px] sm:text-[9px] text-cyan-500/50">
                    {autoRefreshActive
                      ? `Каждые ${refreshStatus?.intervalMinutes ?? 60} мин`
                      : "Выключено"}
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-cyan-500/10 pt-3">
                <div className="flex items-center gap-2">
                  <Bell size={12} className="text-cyan-400/70" />
                  <div>
                    <div className="text-[10px] sm:text-xs text-cyan-300">
                      Браузерные alerts
                    </div>
                    <div className="text-[8px] sm:text-[9px] text-cyan-500/50">
                      Только для прорывов, когда вкладка неактивна
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={enableBrowserNotifications}
                  disabled={
                    browserPermission === "granted" ||
                    browserPermission === "unsupported"
                  }
                  className={`px-2 py-1 border text-[8px] transition-colors ${
                    browserPermission === "granted"
                      ? "border-green-400/35 text-green-300 bg-green-400/5"
                      : browserPermission === "denied"
                        ? "border-red-400/35 text-red-300"
                        : "border-cyan-400/40 text-cyan-200 hover:bg-cyan-400/10"
                  } disabled:opacity-60`}
                >
                  {browserPermission === "granted"
                    ? "ВКЛ"
                    : browserPermission === "denied"
                      ? "ЗАБЛОК."
                      : browserPermission === "unsupported"
                        ? "Н/Д"
                        : "ВКЛЮЧИТЬ"}
                </button>
              </div>

              <button
                onClick={handleToggleAutoRefresh}
                onMouseEnter={playHoverSound}
                disabled={
                  startRefreshMutation.isPending ||
                  stopRefreshMutation.isPending
                }
                className={`px-2 py-1 text-[9px] sm:text-[10px] border rounded transition-all ${
                  autoRefreshActive
                    ? "border-red-500/50 text-red-400 hover:bg-red-500/10"
                    : "border-green-500/50 text-green-400 hover:bg-green-500/10"
                } disabled:opacity-50`}
              >
                {autoRefreshActive ? "СТОП" : "СТАРТ"}
              </button>
            </div>

            {/* Last background run — distinguishes "found nothing" from "has
                not run in days", which the status endpoint could not express
                while lastRefresh was hardcoded to null. */}
            {refreshStatus?.lastRefresh && (
              <div className="border border-cyan-500/15 rounded p-2 space-y-1">
                <div className="flex items-center justify-between text-[9px] sm:text-[10px]">
                  <span className="text-cyan-500/60">Последний прогон</span>
                  <span
                    className="text-cyan-400/80 font-mono"
                    title={new Date(refreshStatus.lastRefresh).toLocaleString()}
                  >
                    {formatAgo(refreshStatus.lastRefresh)}
                  </span>
                </div>

                {refreshStatus.lastResult && (
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[8px] sm:text-[9px] text-cyan-500/50 font-mono">
                    <span>
                      +{refreshStatus.lastResult.articlesAdded} статей
                    </span>
                    <span>
                      {refreshStatus.lastResult.metricsUpdated} метрик
                    </span>
                    <span>
                      {refreshStatus.lastResult.breakthroughsFound} прорывов
                    </span>
                    <span>
                      {(refreshStatus.lastResult.durationMs / 1000).toFixed(1)}s
                    </span>
                  </div>
                )}

                {refreshStatus.lastResult?.error && (
                  <div className="flex items-start gap-1 text-[8px] sm:text-[9px] text-red-400/80">
                    <AlertTriangle size={10} className="flex-shrink-0 mt-px" />
                    <span className="break-all">
                      {refreshStatus.lastResult.error}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Breakthrough policy — owner-controlled and persisted in DB. */}
            {alertSettings && (
              <section className="border border-cyan-500/15 rounded p-2.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-cyan-300">
                    <SlidersHorizontal size={12} />
                    <span className="text-[9px] sm:text-[10px] tracking-wider">
                      ALERT POLICY
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateAlertSettings({
                        notificationsEnabled:
                          !alertSettings.notificationsEnabled,
                      })
                    }
                    disabled={updateAlertSettingsMutation.isPending}
                    className={`flex items-center gap-1 px-1.5 py-0.5 border text-[8px] transition-colors ${
                      alertSettings.notificationsEnabled
                        ? "border-green-400/35 text-green-300 bg-green-400/5"
                        : "border-cyan-500/20 text-cyan-500/45"
                    } disabled:opacity-45`}
                  >
                    <Bell size={9} />
                    {alertSettings.notificationsEnabled ? "ON" : "OFF"}
                  </button>
                </div>

                <div className="space-y-1">
                  <span className="block text-[8px] text-cyan-500/45">
                    Порог уведомления
                  </span>
                  <div className="grid grid-cols-4 gap-1">
                    {ALERT_SEVERITY_OPTIONS.map(severity => (
                      <button
                        key={severity}
                        type="button"
                        onClick={() =>
                          updateAlertSettings({
                            minSeverityForNotification: severity,
                          })
                        }
                        disabled={updateAlertSettingsMutation.isPending}
                        className={`border px-1 py-1 text-[7px] uppercase transition-colors ${
                          alertSettings.minSeverityForNotification === severity
                            ? "border-cyan-400/55 text-cyan-200 bg-cyan-400/10"
                            : "border-cyan-500/15 text-cyan-500/45 hover:text-cyan-300"
                        } disabled:opacity-45`}
                      >
                        {severity}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="block text-[8px] text-cyan-500/45">
                    Отслеживаемые домены
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {ALERT_CATEGORY_OPTIONS.map(category => {
                      const active =
                        alertSettings.categories.includes(category);
                      return (
                        <button
                          key={category}
                          type="button"
                          onClick={() => toggleAlertCategory(category)}
                          disabled={updateAlertSettingsMutation.isPending}
                          className={`border px-1 py-0.5 text-[7px] uppercase transition-colors ${
                            active
                              ? "border-cyan-400/45 text-cyan-200 bg-cyan-400/10"
                              : "border-cyan-500/15 text-cyan-500/35"
                          } disabled:opacity-45`}
                        >
                          {category}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {metricStatus && (
              <section className="border border-cyan-500/15 rounded p-2.5 space-y-1.5">
                <div className="flex items-center justify-between text-[9px] sm:text-[10px]">
                  <span className="text-cyan-300 tracking-wider">
                    SRI DATA SOURCES
                  </span>
                  <span className="text-cyan-500/50 font-mono">
                    {metricStatus.values.length} LIVE
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1 text-center font-mono">
                  <div className="border border-cyan-500/10 py-1">
                    <div className="text-cyan-400 text-[9px]">
                      {metricStatus.values.length}
                    </div>
                    <div className="text-cyan-500/35 text-[6px]">AUTO</div>
                  </div>
                  <div className="border border-amber-400/15 py-1">
                    <div className="text-amber-300/80 text-[9px]">
                      {metricStatus.unverifiedSources.length}
                    </div>
                    <div className="text-amber-400/35 text-[6px]">REVIEW</div>
                  </div>
                  <div className="border border-cyan-500/10 py-1">
                    <div className="text-cyan-500/70 text-[9px]">
                      {metricStatus.manualOnly.length}
                    </div>
                    <div className="text-cyan-500/35 text-[6px]">MANUAL</div>
                  </div>
                </div>
                <p className="text-[7px] text-cyan-500/35 leading-relaxed">
                  Непроверенные источники не влияют на индекс, пока не пройдут
                  validation.
                </p>
              </section>
            )}
            <ManualMetricEditor />

            {/* Manual update button */}
            <button
              onClick={handleRunUpdate}
              onMouseEnter={playHoverSound}
              disabled={isRunning}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 border border-cyan-500/40 rounded bg-cyan-950/40 hover:bg-cyan-500/10 transition-all disabled:opacity-50 text-[10px] sm:text-xs text-cyan-300"
            >
              {isRunning ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Обновление данных...</span>
                </>
              ) : (
                <>
                  <RefreshCw size={14} />
                  <span>Обновить сейчас + отправить отчёт</span>
                </>
              )}
            </button>

            {/* Last result */}
            {lastResult && (
              <div className="border border-cyan-500/20 rounded p-2 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[10px] sm:text-xs">
                  {lastResult.success ? (
                    <CheckCircle size={12} className="text-green-400" />
                  ) : (
                    <AlertTriangle size={12} className="text-red-400" />
                  )}
                  <span className="text-cyan-300">Последнее обновление</span>
                  <span className="text-cyan-500/50 ml-auto">
                    {new Date(lastResult.timestamp).toLocaleTimeString(
                      "ru-RU",
                      { hour: "2-digit", minute: "2-digit" }
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-[8px] sm:text-[9px]">
                  <div className="bg-cyan-900/20 p-1.5 rounded">
                    <div className="text-cyan-500/60">Новых статей</div>
                    <div className="text-cyan-300 font-mono">
                      {lastResult.news.added}
                    </div>
                  </div>
                  <div className="bg-cyan-900/20 p-1.5 rounded">
                    <div className="text-cyan-500/60">Всего в базе</div>
                    <div className="text-cyan-300 font-mono">
                      {lastResult.news.totalInDb}
                    </div>
                  </div>
                  <div className="bg-cyan-900/20 p-1.5 rounded">
                    <div className="text-cyan-500/60">Прорывов</div>
                    <div className="text-cyan-300 font-mono">
                      {lastResult.breakthroughs.found}
                    </div>
                  </div>
                  <div className="bg-cyan-900/20 p-1.5 rounded">
                    <div className="text-cyan-500/60">Отчёт</div>
                    <div
                      className={`font-mono ${lastResult.reportSent ? "text-green-400" : "text-red-400"}`}
                    >
                      {lastResult.reportSent ? "Отправлен" : "Ошибка"}
                    </div>
                  </div>
                </div>

                <div className="text-[7px] sm:text-[8px] text-cyan-500/40 text-right">
                  Время: {(lastResult.duration / 1000).toFixed(1)}с
                </div>
              </div>
            )}

            {/* Error display */}
            {runUpdateMutation.isError && (
              <div className="border border-red-500/30 rounded p-2 text-[9px] sm:text-[10px] text-red-400">
                <AlertTriangle size={12} className="inline mr-1" />
                {runUpdateMutation.error?.message || "Ошибка обновления"}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-3 py-1.5 border-t border-cyan-500/20 text-[7px] sm:text-[8px] text-cyan-500/30">
            RSS: Nature, Science, arXiv, MIT, IEEE, Wired, Ars, Verge,
            TechCrunch
          </div>
        </div>
      )}
    </div>
  );
}
