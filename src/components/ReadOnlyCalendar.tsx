import { useEffect, useRef } from "react";
import { useDagglimt } from "../hooks/useDagglimt";
import { CalendarView } from "./CalendarView";
import { dateIso } from "../lib/dates";

// Reuse the same view and event cards; editing surfaces are never mounted here.
export function ReadOnlyCalendar() {
  const model = useDagglimt();
  const { reload, setToday } = model;
  const day = useRef(dateIso(new Date()));
  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = dateIso(new Date());
      if (current !== day.current) {
        day.current = current;
        setToday(new Date());
      } else {
        void reload(true);
      }
    }, 60000);
    return () => {
      window.clearInterval(timer);
    };
  }, [reload, setToday]);
  return (
    <main className="readonly-calendar">
      {model.error && <p role="alert">{model.error}</p>}
      <CalendarView {...model} readOnly />
    </main>
  );
}
