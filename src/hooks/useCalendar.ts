import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FAMILY } from "../constants";
import { api, errorMessage } from "../lib/api";
import { dateIso, plusDays } from "../lib/dates";
import type { CalendarEvent, Settings } from "../types/calendar";
export function useCalendar(setError: (message: string) => void) {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [settings, setSettings] = useState<Settings>({
    family: FAMILY,
    groups: { Sam: "Grupp A", Robin: "Grupp B" },
  });
  const [loading, setLoading] = useState(true);
  const [today, setToday] = useState(new Date());
  const request = useRef<AbortController | null>(null);
  const rangeStart = dateIso(today);
  const rangeEnd = dateIso(plusDays(today, 27));
  const reload = useCallback(
    async (silent = false) => {
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      if (!silent) {
        setLoading(true);
      }
      try {
        const [nextEvents, nextSettings] = await Promise.all([
          api<CalendarEvent[]>(`/events?days=27&birthdays=1&from=${rangeStart}`, {
            signal: controller.signal,
          }),
          api<Settings>("/settings", { signal: controller.signal }),
        ]);
        if (!controller.signal.aborted) {
          setEvents(nextEvents);
          setSettings(nextSettings);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(errorMessage(error));
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [rangeStart, setError],
  );
  useEffect(() => {
    void reload();
    return () => {
      request.current?.abort();
    };
  }, [reload]);
  const grouped = useMemo(() => {
    const result: Record<string, CalendarEvent[]> = {};
    for (const event of events) {
      (result[event.date] ??= []).push(event);
    }
    return result;
  }, [events]);
  const days = useMemo(() => {
    return Array.from({ length: 28 }, (_, index) => {
      return dateIso(plusDays(today, index));
    });
  }, [today]);
  const jump = (direction: number) => {
    setToday((previous) => {
      return plusDays(previous, direction * 7);
    });
  };
  return {
    events,
    setEvents,
    settings,
    setSettings,
    loading,
    today,
    setToday,
    rangeStart,
    rangeEnd,
    grouped,
    days,
    jump,
    reload,
  };
}
