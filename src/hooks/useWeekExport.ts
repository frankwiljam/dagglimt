import { useEffect, useRef, useState } from "react";
import { api, errorMessage } from "../lib/api";
import { downloadCalendar } from "../lib/downloadCalendar";
import type { CalendarEvent } from "../types/calendar";

export function useWeekExport() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    return () => {
      request.current?.abort();
    };
  }, []);
  async function download(start: string) {
    if (request.current) {
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError("");
    try {
      const events = await api<CalendarEvent[]>(`/events?from=${start}&days=6`, {
        signal: controller.signal,
      });
      if (!events.length) {
        throw new Error("Veckan har inga händelser att exportera.");
      }
      downloadCalendar(events, `dagglimt-vecka-${start}.ics`);
    } catch (cause) {
      if (!controller.signal.aborted) {
        setError(errorMessage(cause));
      }
    } finally {
      request.current = null;
      if (!controller.signal.aborted) {
        setBusy(false);
      }
    }
  }
  return { busy, error, download };
}
