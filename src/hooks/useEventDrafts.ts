import { useRef, useState } from "react";
import { api, errorMessage } from "../lib/api";
import { blankEvent } from "../lib/events";
import type {
  DraftChange,
  EventDraft,
  ExtractResult,
  UploadedImage,
  UploadedDocument,
  SaveEventsResult,
} from "../types/calendar";
interface Options {
  setError: (message: string) => void;
  setNotice: (message: string) => void;
  onSaved: (showCalendar: boolean) => Promise<void>;
}
export function useEventDrafts({ setError, setNotice, onSaved }: Options) {
  const [submitter, setSubmitter] = useState(() => {
    return localStorage.getItem("dagglimt_submitter") || "";
  });
  const [sourceText, setSourceText] = useState("");
  const [image, setImage] = useState<UploadedImage | null>(null);
  const [document, setDocument] = useState<UploadedDocument | null>(null);
  const [fileName, setFileName] = useState("");
  const [drafts, setDrafts] = useState<EventDraft[]>([]);
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reviewBeforeSave, setReviewBeforeSave] = useState(false);
  const busy = useRef(false);
  const persistDrafts = async (events: EventDraft[], reviewed: boolean) => {
    setSaving(true);
    try {
      const result = await api<SaveEventsResult>("/events/batch", {
        method: "POST",
        body: JSON.stringify({ events, reviewed }),
      });
      const remaining = result.review.map((event) => {
        return { ...event, date: event.date || "" };
      });
      setDrafts(remaining);
      if (!remaining.length) {
        setSourceText("");
        setImage(null);
        setDocument(null);
        setFileName("");
      }
      await onSaved(!remaining.length);
      const messages = [];
      if (result.saved.length) {
        messages.push(
          `${result.saved.length} ${result.saved.length === 1 ? "händelse sparad" : "händelser sparade"}.`,
        );
      }
      if (result.duplicates.length) {
        messages.push(
          `${result.duplicates.length} ${result.duplicates.length === 1 ? "dublett hoppades" : "dubletter hoppades"} över.`,
        );
      }
      if (remaining.length) {
        messages.push(
          `${remaining.length} ${remaining.length === 1 ? "händelse behöver" : "händelser behöver"} granskas nedan.`,
        );
      }
      setNotice(messages.join(" "));
    } finally {
      setSaving(false);
    }
  };
  const pickSubmitter = (v: string) => {
    if (
      v !== submitter &&
      submitter &&
      !window.confirm(
        `Byta avsändare från ${submitter} till ${v || "ingen vald"}? Kontrollera att rätt person står som den som lade in informationen.`,
      )
    ) {
      return;
    }
    setSubmitter(v);
    if (v) {
      localStorage.setItem("dagglimt_submitter", v);
    } else {
      localStorage.removeItem("dagglimt_submitter");
    }
  };
  const selectFile = async (f?: File) => {
    if (!f) {
      return;
    }
    const isDocument = f.name.toLowerCase().endsWith(".docx");
    if (!f.type.startsWith("image/") && !isDocument) {
      setError("Välj en bild eller ett Word-dokument (.docx).");
      return;
    }
    if (f.size > 8 * 1024 * 1024) {
      setError("Filen är för stor. Max 8 MB.");
      return;
    }
    try {
      const data = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => {
          return resolve(String(r.result).split(",")[1]);
        };
        r.onerror = reject;
        r.readAsDataURL(f);
      });
      if (isDocument) {
        setDocument({ data, name: f.name });
        setImage(null);
      } else {
        setImage({ data, mimeType: f.type });
        setDocument(null);
      }
      setFileName(f.name);
    } catch {
      setError("Kunde inte läsa filen. Försök igen.");
    }
  };
  const extract = async () => {
    if (busy.current) {
      return;
    }
    setError("");
    setNotice("");
    if (!submitter) {
      setError("Välj vem som lägger in informationen först.");
      return;
    }
    if (!sourceText.trim() && !image && !document) {
      setError("Klistra in text eller välj en bild eller .docx-fil att tolka.");
      return;
    }
    busy.current = true;
    setExtracting(true);
    try {
      const r = await api<ExtractResult>("/extract", {
        method: "POST",
        body: JSON.stringify({ text: sourceText, image, document, submitter }),
      });
      const extracted = r.events.map((event) => {
        return {
          ...blankEvent(submitter),
          ...event,
          createdBy: submitter,
          date: event.date || "",
          participants: event.participants || [],
          bringItems: event.bringItems || [],
        };
      });
      setDrafts(extracted);
      if (extracted.length && !reviewBeforeSave) {
        await persistDrafts(extracted, false);
      }
      if (!r.events.length) {
        setNotice(
          "Jag hittade inga datumhändelser. Prova en tydligare text eller lägg till en rad manuellt.",
        );
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setExtracting(false);
      busy.current = false;
    }
  };
  const updateDraft: DraftChange = (i, k, v) => {
    return setDrafts((p) => {
      return p.map((x, j) => {
        if (j !== i) {
          return x;
        }
        if (k === "category") {
          return {
            ...x,
            category: v as EventDraft["category"],
            child: "",
            responsible: "",
            participants: v === "dagis" ? [] : x.createdBy ? [x.createdBy] : [],
          };
        }
        if (k === "participants") {
          const names = v as string[];
          const children = names.filter((name) => {
            return ["Robin", "Sam"].includes(name);
          });
          return {
            ...x,
            participants: names,
            child:
              x.category === "dagis"
                ? children.length === 2
                  ? "Båda barnen"
                  : children[0] || ""
                : "",
          };
        }
        return { ...x, [k]: v };
      });
    });
  };
  const saveDrafts = async () => {
    if (busy.current || !drafts.length) {
      return;
    }
    setError("");
    setNotice("");
    const bad = drafts.findIndex((event) => {
      return !event.title.trim() || !event.date || !event.participants.length;
    });
    if (bad >= 0) {
      setError(`Kontrollera rubrik, datum och vem det gäller för händelse ${bad + 1}.`);
      return;
    }
    busy.current = true;
    try {
      await persistDrafts(drafts, true);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      busy.current = false;
    }
  };
  const manual = () => {
    setDrafts((p) => {
      return [...p, blankEvent(submitter)];
    });
  };
  const removeDraft = (i: number) => {
    return setDrafts((p) => {
      return p.filter((_, j) => {
        return j !== i;
      });
    });
  };

  return {
    submitter,
    sourceText,
    setSourceText,
    image,
    setImage,
    setDocument,
    fileName,
    setFileName,
    drafts,
    setDrafts,
    extracting,
    saving,
    reviewBeforeSave,
    setReviewBeforeSave,
    pickSubmitter,
    selectFile,
    extract,
    updateDraft,
    saveDrafts,
    manual,
    removeDraft,
  };
}
