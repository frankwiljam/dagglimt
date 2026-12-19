import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
interface Activity {
  lastInfoAddedAt: string | null;
  lastInfoAddedBy: string | null;
}
export function useActivity() {
  const [lastInfoAddedAt, setLastInfoAddedAt] = useState<string | null>(null);
  const [lastInfoAddedBy, setLastInfoAddedBy] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [now, setNow] = useState(Date.now());
  const request = useRef<AbortController | null>(null);
  const refresh = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    try {
      const activity = await api<Activity>("/activity", { signal: controller.signal });
      if (!controller.signal.aborted) {
        setLastInfoAddedAt(activity.lastInfoAddedAt);
        setLastInfoAddedBy(activity.lastInfoAddedBy);
        setLoaded(true);
        setUnavailable(false);
        setNow(Date.now());
      }
    } catch {
      if (!controller.signal.aborted) {
        setUnavailable(true);
      }
    }
  }, []);
  useEffect(() => {
    const update = () => {
      void refresh();
    };
    update();
    const timer = window.setInterval(update, 60000);
    window.addEventListener("focus", update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", update);
      request.current?.abort();
    };
  }, [refresh]);
  return { lastInfoAddedAt, lastInfoAddedBy, loaded, unavailable, now, refresh };
}
