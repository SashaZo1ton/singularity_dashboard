import { useCallback, useEffect, useRef, useState } from "react";

export interface BrowserBreakthroughAlert {
  id: number;
  severity: "low" | "medium" | "high" | "critical";
  category: string;
  score: number;
  title: string;
  articleUrl: string;
}

export function getBrowserNotificationPermission(notification?: {
  permission: NotificationPermission;
}): NotificationPermission | "unsupported" {
  if (notification) return notification.permission;
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

/**
 * Delivers high-priority breakthrough alerts through the browser after a
 * deliberate owner opt-in. Notifications are emitted only when the dashboard
 * is not visible, so the HUD toast remains the primary in-app signal.
 */
export function useBrowserAlerts(alerts: readonly BrowserBreakthroughAlert[]) {
  const [permission, setPermission] = useState(
    getBrowserNotificationPermission
  );
  const notifiedIdsRef = useRef(new Set<number>());

  const requestPermission = useCallback(async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      return "unsupported" as const;
    }

    const result = await Notification.requestPermission();
    setPermission(result);
    return result;
  }, []);

  useEffect(() => {
    const syncPermission = () =>
      setPermission(getBrowserNotificationPermission());
    window.addEventListener("focus", syncPermission);
    return () => window.removeEventListener("focus", syncPermission);
  }, []);

  useEffect(() => {
    if (
      permission !== "granted" ||
      typeof document === "undefined" ||
      document.visibilityState === "visible"
    ) {
      return;
    }

    for (const alert of alerts) {
      if (notifiedIdsRef.current.has(alert.id)) continue;
      notifiedIdsRef.current.add(alert.id);

      const notification = new Notification(
        `${alert.severity.toUpperCase()} · ${alert.category.toUpperCase()}`,
        {
          body: `${alert.title}\nScore: ${alert.score}/100`,
          tag: `sri-breakthrough-${alert.id}`,
        }
      );
      notification.onclick = () => {
        window.focus();
        window.open(alert.articleUrl, "_blank", "noopener,noreferrer");
        notification.close();
      };
    }
  }, [alerts, permission]);

  return {
    isSupported: permission !== "unsupported",
    permission,
    requestPermission,
  };
}
