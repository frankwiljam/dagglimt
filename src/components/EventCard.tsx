import {
  Clock,
  CalendarPlus,
  Pencil,
  MapPin,
  PackageOpen,
  Trash2,
  Users,
} from "lucide-react";

import { downloadCalendar } from "../lib/downloadCalendar";
import { CATS, FAMILY } from "../constants";
import type { CalendarEvent } from "../types/calendar";
export function EventCard({
  event: e,
  onDelete,
  onEdit,
  readOnly = false,
}: {
  event: CalendarEvent;
  readOnly?: boolean;
  onDelete: () => void;
  onEdit: () => void;
}) {
  const cat = CATS[e.category] || CATS.fritid,
    Icon = cat.icon;
  const people = e.participants || [];
  return (
    <article className={`event-card cat-${cat.color}`}>
      <div className="event-time">
        {e.allDay ? (
          <span className="all-day">Hela dagen</span>
        ) : (
          <>
            <Clock size={14} />
            <b>{e.start_time || e.startTime || "Tid saknas"}</b>
            {(e.end_time || e.endTime) && <span>– {e.end_time || e.endTime}</span>}
          </>
        )}
      </div>
      <div className="event-main">
        <div className="event-name-row">
          <h3>{e.title}</h3>
          <span className={`category-tag ${cat.color}`}>
            <Icon size={13} />
            {cat.label}
          </span>
        </div>
        {e.details && <p className="event-details">{e.details}</p>}
        <div className="event-meta">
          {people.length > 0 && (
            <span className="person-line">
              <Users size={14} /> Gäller:
              {FAMILY.every((person) => {
                return people.includes(person);
              }) ? (
                <b>Hela familjen</b>
              ) : (
                people.map((p) => {
                  return <b key={p}>{p}</b>;
                })
              )}
            </span>
          )}
          {e.location && (
            <span>
              <MapPin size={14} />
              {e.location}
            </span>
          )}
          {(e.bringItems || []).length > 0 && (
            <span className="bring-line">
              <PackageOpen size={14} />
              {(e.bringItems || []).join(" · ")}
            </span>
          )}
        </div>
        <div className="event-source">
          {e.created_by || e.createdBy ? (
            <span>Inlagt av {e.created_by || e.createdBy}</span>
          ) : null}
        </div>
      </div>
      {!readOnly && (
        <div className="event-actions">
          <button
            className="delete-btn"
            onClick={() => {
              downloadCalendar([e], `dagglimt-${e.date}.ics`);
            }}
            aria-label={`Exportera ${e.title} till kalender`}
            title="Exportera till kalender (.ics)"
          >
            <CalendarPlus size={16} />
          </button>
          <button
            className="delete-btn"
            onClick={onEdit}
            aria-label={`Redigera ${e.title}`}
            title="Redigera inlägg"
          >
            <Pencil size={16} />
          </button>
          <button
            className="delete-btn"
            onClick={onDelete}
            aria-label={`Ta bort ${e.title}`}
            title="Ta bort händelsen"
          >
            <Trash2 size={16} />
          </button>
        </div>
      )}
    </article>
  );
}
