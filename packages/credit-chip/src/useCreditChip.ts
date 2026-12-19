import { useCallback, useEffect, useRef, useState } from "react";
import { creditRequest } from "./api";
import type { CreditStatus } from "./types";

export function useCreditChip(endpoint: string) {
  const [status, setStatus] = useState<CreditStatus | null>(null);
  const [error, setError] = useState("");
  const [balance, setBalance] = useState("");
  const [saving, setSaving] = useState(false);
  const [opened, setOpened] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const request = useRef<AbortController | null>(null);
  const busy = useRef(false);
  const refresh = useCallback(async () => {
    if (busy.current) {
      return;
    }
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    try {
      const next = await creditRequest(endpoint, controller.signal);
      if (!controller.signal.aborted) {
        setStatus(next);
        setError("");
      }
    } catch {
      if (!controller.signal.aborted) {
        setStatus((previous) => {
          return previous
            ? { ...previous, status: "stale", error: "Anslutningen till saldot saknas." }
            : null;
        });
        setError("Saldot kunde inte hämtas.");
      }
    }
  }, [endpoint]);
  useEffect(() => {
    void refresh();
    const update = () => {
      void refresh();
    };
    const timer = window.setInterval(update, 60000);
    window.addEventListener("focus", update);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", update);
      request.current?.abort();
    };
  }, [refresh]);
  useEffect(() => {
    if (opened) {
      dialog.current?.showModal();
    } else {
      dialog.current?.close();
    }
  }, [opened]);
  const save = async () => {
    if (busy.current) {
      return;
    }
    const amount = Number(balance.trim().replace(",", "."));
    if (!balance.trim() || !Number.isFinite(amount) || amount < 0) {
      setError("Ange ditt aktuella saldo i USD.");
      return;
    }
    busy.current = true;
    setSaving(true);
    setError("");
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    try {
      const next = await creditRequest(endpoint, controller.signal, amount);
      if (!controller.signal.aborted) {
        setStatus(next);
        setBalance("");
        setOpened(false);
      }
    } catch (cause) {
      if (!controller.signal.aborted) {
        setError(cause instanceof Error ? cause.message : "Saldot kunde inte sparas.");
      }
    } finally {
      busy.current = false;
      if (!controller.signal.aborted) {
        setSaving(false);
      }
    }
  };
  const close = () => {
    if (!busy.current) {
      setOpened(false);
    }
  };
  return {
    status,
    error,
    balance,
    setBalance,
    saving,
    opened,
    dialog,
    save,
    close,
    open: () => {
      setOpened(true);
    },
  };
}
