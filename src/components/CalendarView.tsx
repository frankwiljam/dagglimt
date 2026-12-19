import {
  Cake,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Plus,
} from "lucide-react";

import type { DagglimtModel } from "../hooks/useDagglimt";
import {
  dateIso,
  dateObj,
  formatLong,
  formatShort,
  isoWeekNumber,
  months,
  weekdays,
} from "../lib/dates";
import { blankEvent } from "../lib/events";
import { WeekExport } from "./WeekExport";
import { EventCard } from "./EventCard";

type Props = Pick<
  DagglimtModel,
  | "editor"
  | "events"
  | "setPage"
  | "setDrafts"
  | "rangeStart"
  | "rangeEnd"
  | "jump"
  | "setToday"
  | "loading"
  | "days"
  | "grouped"
  | "setDeleteId"
  | "submitter"
> & { readOnly?: boolean };
export function CalendarView({
  events,
  editor,
  setPage,
  setDrafts,
  rangeStart,
  rangeEnd,
  jump,
  setToday,
  loading,
  days,
  grouped,
  setDeleteId,
  submitter,
  readOnly = false,
}: Props) {
  return (
    <section className="content calendar-page">
      <div className="hero-row">
        <div>
          <h1>Vem, vad när</h1>
        </div>
        {!readOnly && (
          <button
            className="primary"
            onClick={() => {
              setPage("add");
              setDrafts([]);
            }}
          >
            <Plus size={18} /> Lägg till info
          </button>
        )}
      </div>
      {!readOnly && (
        <div className="section-heading">
          <div>
            <h2>Kommande</h2>
            <button
              className="bd-link"
              onClick={() => {
                setPage("birthdays");
              }}
            >
              <Cake size={16} />
              Födelsedagar
            </button>
          </div>
          <div className="week-nav">
            <button
              onClick={() => {
                return jump(-1);
              }}
              aria-label="Föregående vecka"
            >
              <ChevronLeft />
            </button>
            <button
              onClick={() => {
                return setToday(new Date());
              }}
              className="today"
            >
              Idag
            </button>
            <button
              onClick={() => {
                return jump(1);
              }}
              aria-label="Nästa vecka"
            >
              <ChevronRight />
            </button>
          </div>
        </div>
      )}
      <div className="summary-strip">
        {!readOnly && <WeekExport days={days} />}
        <div>
          <strong>
            {events.length === 0
              ? "Kalendern är tom"
              : `${events.length} ${events.length === 1 ? "händelse" : "händelser"} framåt`}
          </strong>
          <span>Visar 4 veckor · vecka börjar måndag</span>
        </div>
        <div className="summary-date">
          <span>FRÅN</span>
          <b>{formatShort(rangeStart)}</b>
          <ArrowUpRight size={15} />
          <b>{formatShort(rangeEnd)}</b>
        </div>
      </div>
      <div className="weekdays">
        <span>VECKA</span>
        <span>DATUM</span>
        <span>PLANER</span>
        <span />
      </div>
      {loading ? (
        <div className="loading">
          <LoaderCircle className="spin" /> Hämtar familjens kalender…
        </div>
      ) : (
        <div className="calendar-list">
          {days.map((iso, index) => {
            const d = dateObj(iso),
              items = grouped[iso] || [],
              isToday = iso === dateIso(new Date()),
              weekMonday = d.getDay() === 1;
            const isWeekend = d.getDay() === 0 || d.getDay() === 6;
            return (
              <div
                className={`day-row ${items.length ? "has-items" : ""} ${isToday ? "is-today" : ""} ${weekMonday ? "week-start" : ""} ${isWeekend ? "is-weekend" : ""}`}
                key={iso}
              >
                <div className="week-col">
                  {(weekMonday || index === 0) && <span>v.{isoWeekNumber(iso)}</span>}
                </div>
                <div className="date-col">
                  <div className="day-number">{String(d.getDate()).padStart(2, "0")}</div>
                  <div>
                    <b>{weekdays[d.getDay()]}</b>
                    <small>{months[d.getMonth()]}</small>
                  </div>
                  {isToday && <em>idag</em>}
                </div>
                <div className="event-col">
                  {items.length ? (
                    items.map((e) => {
                      if (e.birthdayId) {
                        return (
                          <div key={e.id} className="bd-card">
                            <Cake size={19} />
                            <strong>{e.title}</strong>
                            {!readOnly && (
                              <button
                                onClick={() => {
                                  setPage("birthdays");
                                }}
                              >
                                Visa alla
                              </button>
                            )}
                          </div>
                        );
                      }
                      return (
                        <EventCard
                          key={e.id}
                          event={e}
                          readOnly={readOnly}
                          onEdit={() => {
                            editor.open(e);
                          }}
                          onDelete={() => {
                            return setDeleteId(e.id);
                          }}
                        />
                      );
                    })
                  ) : (
                    <div className="empty-day">
                      <span />—
                    </div>
                  )}
                </div>
                {!readOnly && (
                  <div className="add-col">
                    <button
                      title={`Lägg till ${formatLong(iso)}`}
                      onClick={() => {
                        setPage("add");
                        setDrafts([{ ...blankEvent(submitter), date: iso }]);
                      }}
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      <div className="calendar-foot">
        <span className="foot-dot" /> Kommande fyra veckor{" "}
        <span className="foot-sep">·</span> Senast uppdaterad just nu
      </div>
    </section>
  );
}
