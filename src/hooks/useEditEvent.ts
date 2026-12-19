import { useRef, useState } from "react";
import { api, errorMessage } from "../lib/api";
import type { CalendarEvent, DraftChange, EventDraft } from "../types/calendar";

export function useEditEvent(onSaved: () => Promise<void>) {
  const [event, setEvent] = useState<(EventDraft & { id: string }) | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const open = (entry: CalendarEvent) => {
    setError("");
    setEvent({ ...entry, confidence: "high", needsClarification: "" });
  };
  const close = () => {
    if (!busy.current) {
      setEvent(null);
    }
  };
  const change: DraftChange = (_index, key, value) => {
    setEvent((current) => {
      if (!current) {
        return current;
      }
      if (key === "category") {
        return {
          ...current,
          category: value as EventDraft["category"],
          child: "",
          participants:
            value === "dagis" ? [] : current.createdBy ? [current.createdBy] : [],
        };
      }
      if (key === "participants") {
        const names = value as string[];
        const children = names.filter((name) => {
          return ["Robin", "Sam"].includes(name);
        });
        return {
          ...current,
          participants: names,
          child:
            current.category === "dagis"
              ? children.length === 2
                ? "Båda barnen"
                : children[0] || ""
              : "",
        };
      }
      return { ...current, [key]: value };
    });
  };
  const save = async () => {
    if (busy.current || !event) {
      return;
    }
    busy.current = true;
    setSaving(true);
    setError("");
    try {
      await api(`/events/${encodeURIComponent(event.id)}`, {
        method: "PUT",
        body: JSON.stringify(event),
      });
      setEvent(null);
      await onSaved();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };
  return { event, error, saving, open, close, change, save };
}
