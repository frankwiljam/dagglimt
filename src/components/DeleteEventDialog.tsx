import { Trash2, X } from "lucide-react";

import type { DagglimtModel } from "../hooks/useDagglimt";

type Props = Pick<DagglimtModel, "deleteId" | "setDeleteId" | "events" | "deleteEvent">;
export function DeleteEventDialog({ deleteId, setDeleteId, events, deleteEvent }: Props) {
  return (
    deleteId && (
      <div
        className="modal-backdrop"
        onClick={() => {
          return setDeleteId(null);
        }}
      >
        <div
          className="confirm-modal"
          onClick={(e) => {
            return e.stopPropagation();
          }}
        >
          <div className="modal-icon danger">
            <Trash2 />
          </div>
          <button
            className="modal-close"
            onClick={() => {
              return setDeleteId(null);
            }}
          >
            <X />
          </button>
          <h2>Ta bort händelsen?</h2>
          <p>
            <b>
              {
                events.find((e) => {
                  return e.id === deleteId;
                })?.title
              }
            </b>{" "}
            tas bort från familjens kalender. Det går inte att ångra.
          </p>
          <div className="modal-actions">
            <button
              className="secondary"
              onClick={() => {
                return setDeleteId(null);
              }}
            >
              Behåll
            </button>
            <button className="danger-button" onClick={deleteEvent}>
              <Trash2 size={16} /> Ta bort
            </button>
          </div>
        </div>
      </div>
    )
  );
}
