import { useEffect, useRef, useState } from "react";
import { api, errorMessage } from "../lib/api";
import type { Birthday } from "../types/calendar";

const blank = { name: "", birthDate: "", id: "" };
export function useBirthdays(reload: () => Promise<void>) {
  const [people, setPeople] = useState<Birthday[]>([]);
  const [draft, setDraft] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [version, setVersion] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    api<Birthday[]>("/birthdays", { signal: controller.signal })
      .then((rows) => {
        if (!controller.signal.aborted) {
          setPeople(rows);
        }
      })
      .catch((reason) => {
        if (!controller.signal.aborted) {
          setError(errorMessage(reason));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });
    return () => {
      controller.abort();
    };
  }, [version]);
  function edit(person = blank) {
    setDraft(person);
    setMessage("");
    setError("");
    input.current?.focus();
  }
  async function change(remove?: Birthday) {
    if (busy) {
      return;
    }
    if (remove && !window.confirm("Ta bort " + remove.name + " från födelsedagar?")) {
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    const id = remove?.id || draft.id;
    try {
      await api("/birthdays" + (id ? "/" + id : ""), {
        method: remove ? "DELETE" : id ? "PUT" : "POST",
        body: remove
          ? undefined
          : JSON.stringify({ name: draft.name, birthDate: draft.birthDate }),
      });
      if (!remove || draft.id === remove.id) {
        setDraft(blank);
      }
      setMessage(
        remove ? "Födelsedagen togs bort." : draft.name.trim() + " har sparats.",
      );
      setVersion((n) => {
        return n + 1;
      });
      await reload();
      if (!remove) {
        input.current?.focus();
      }
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  }
  return { people, draft, setDraft, edit, change, error, message, input, busy, loading };
}
