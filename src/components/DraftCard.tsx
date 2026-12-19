import { AlertCircle, X } from "lucide-react";

import { CATS, FAMILY } from "../constants";
import type { Category, DraftChange, EventDraft } from "../types/calendar";
export function DraftCard({
  event: e,
  index,
  onChange,
  onRemove,
}: {
  event: EventDraft;
  index: number;
  onChange: DraftChange;
  onRemove?: (index: number) => void;
}) {
  const set = <K extends keyof EventDraft>(k: K, v: EventDraft[K]) => {
    return onChange(index, k, v);
  };
  const people = FAMILY;
  return (
    <article className="draft-card">
      <div className="draft-top">
        <div>
          <span className={`category-tag ${(CATS[e.category] || CATS.fritid).color}`}>
            {(CATS[e.category] || CATS.fritid).label}
          </span>
          <span className="draft-label">HÄNDELSE {index + 1}</span>
        </div>
        {onRemove && (
          <button
            className="delete-btn"
            onClick={() => {
              return onRemove(index);
            }}
            aria-label="Ta bort utkast"
          >
            <X size={17} />
          </button>
        )}
      </div>
      {e.needsClarification && (
        <div className="clarification">
          <AlertCircle size={15} />
          {e.needsClarification}
        </div>
      )}
      <div className="draft-grid">
        <label className="wide">
          Rubrik
          <input
            value={e.title}
            onChange={(x) => {
              return set("title", x.target.value);
            }}
            placeholder="Vad händer?"
          />
        </label>
        <label>
          Datum
          <input
            type="date"
            value={e.date}
            onChange={(x) => {
              return set("date", x.target.value);
            }}
          />
        </label>
        <div className="time-inputs">
          <label>
            Från
            <input
              type="time"
              value={e.startTime}
              onChange={(x) => {
                return set("startTime", x.target.value);
              }}
            />
          </label>
          <label>
            Till
            <input
              type="time"
              value={e.endTime}
              onChange={(x) => {
                return set("endTime", x.target.value);
              }}
            />
          </label>
        </div>
        <label>
          Kategori
          <select
            value={e.category}
            onChange={(x) => {
              return set("category", x.target.value as Category);
            }}
          >
            {Object.entries(CATS).map(([k, v]) => {
              return (
                <option value={k} key={k}>
                  {v.label}
                </option>
              );
            })}
          </select>
        </label>
        <fieldset className="wide audience-picker">
          <legend>Gäller</legend>
          <label className="check-label">
            <input
              type="checkbox"
              checked={people.every((person) => {
                return e.participants.includes(person);
              })}
              onChange={(x) => {
                set("participants", x.target.checked ? [...people] : []);
              }}
            />{" "}
            Hela familjen
          </label>
          {people.map((person) => {
            return (
              <label className="check-label" key={person}>
                <input
                  type="checkbox"
                  checked={e.participants.includes(person)}
                  onChange={(x) => {
                    set(
                      "participants",
                      x.target.checked
                        ? [...e.participants, person]
                        : e.participants.filter((name) => {
                            return name !== person;
                          }),
                    );
                  }}
                />{" "}
                {person}
              </label>
            );
          })}
        </fieldset>
        <label>
          Plats
          <input
            value={e.location}
            onChange={(x) => {
              return set("location", x.target.value);
            }}
            placeholder="Ex. dagis, bibliotek"
          />
        </label>
        <label className="wide">
          Ta med
          <input
            value={(e.bringItems || []).join(", ")}
            onChange={(x) => {
              return set(
                "bringItems",
                x.target.value
                  .split(",")
                  .map((t) => {
                    return t.trim();
                  })
                  .filter(Boolean),
              );
            }}
            placeholder="Ex. matsäck, reflexväst"
          />
        </label>
        <label className="wide">
          Anteckning
          <textarea
            value={e.details}
            onChange={(x) => {
              return set("details", x.target.value);
            }}
            placeholder="Kort sammanfattning"
          />
        </label>
      </div>
      <div className="draft-bottom">
        <label className="check-label">
          <input
            type="checkbox"
            checked={e.allDay}
            onChange={(x) => {
              return set("allDay", x.target.checked);
            }}
          />{" "}
          Hela dagen
        </label>
        <span>
          Inlagt av <b>{e.createdBy || "—"}</b>
        </span>
      </div>
    </article>
  );
}
