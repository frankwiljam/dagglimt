import { useEditEvent } from "./useEditEvent";
import { useEffect, useState } from "react";
import { api, errorMessage } from "../lib/api";
import type { Settings } from "../types/calendar";
import { useCalendar } from "./useCalendar";
import { useEventDrafts } from "./useEventDrafts";
import { useActivity } from "./useActivity";
export function useDagglimt() {
  const [page, setPage] = useState("calendar");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = window.setTimeout(() => {
      setNotice("");
    }, 8000);
    return () => {
      window.clearTimeout(timer);
    };
  }, [notice]);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [groupsDraft, setGroupsDraft] = useState<Record<string, string>>({});
  const calendar = useCalendar(setError);
  const activity = useActivity();
  const editor = useEditEvent(async () => {
    await calendar.reload();
    setNotice("Ändringarna sparades.");
  });
  const { setEvents, setSettings } = calendar;
  const drafts = useEventDrafts({
    setError,
    setNotice,
    onSaved: async (showCalendar) => {
      if (showCalendar) {
        setPage("calendar");
      }
      await Promise.all([calendar.reload(), activity.refresh()]);
    },
  });
  useEffect(() => {
    setGroupsDraft(calendar.settings.groups);
  }, [calendar.settings.groups]);
  const deleteEvent = async () => {
    try {
      await api(`/events/${deleteId}`, { method: "DELETE" });
      setEvents((p) => {
        return p.filter((x) => {
          return x.id !== deleteId;
        });
      });
      setDeleteId(null);
      setNotice("Händelsen är borttagen.");
    } catch (e) {
      setError(errorMessage(e));
      setDeleteId(null);
    }
  };
  const saveGroups = async () => {
    try {
      const s = await api<Settings>("/settings", {
        method: "PUT",
        body: JSON.stringify({ groups: groupsDraft }),
      });
      setSettings(s);
      setSettingsOpen(false);
      setNotice("Inställningarna sparades.");
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return {
    ...calendar,
    activity,
    editor,
    ...drafts,
    page,
    setPage,
    error,
    setError,
    notice,
    setNotice,
    deleteId,
    setDeleteId,
    settingsOpen,
    setSettingsOpen,
    groupsDraft,
    setGroupsDraft,
    deleteEvent,
    saveGroups,
  };
}
export type DagglimtModel = ReturnType<typeof useDagglimt>;
