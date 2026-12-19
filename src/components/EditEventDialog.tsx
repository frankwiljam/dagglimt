import { useEffect, useRef } from "react";
import type { DagglimtModel } from "../hooks/useDagglimt";
import { DraftCard } from "./DraftCard";

export function EditEventDialog({ editor }: Pick<DagglimtModel, "editor">) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opened = Boolean(editor.event);
  useEffect(() => {
    if (opened) {
      dialog.current?.showModal();
    } else {
      dialog.current?.close();
    }
  }, [opened]);
  return (
    <dialog
      ref={dialog}
      className="edit-dialog"
      aria-labelledby="edit-title"
      onCancel={(event) => {
        event.preventDefault();
        editor.close();
      }}
    >
      <h2 id="edit-title">Redigera inlägg</h2>
      {editor.event && (
        <fieldset disabled={editor.saving} className="edit-fields">
          <DraftCard event={editor.event} index={0} onChange={editor.change} />
        </fieldset>
      )}
      {editor.error && <p role="alert">{editor.error}</p>}
      <div className="modal-actions">
        <button className="secondary" disabled={editor.saving} onClick={editor.close}>
          Avbryt
        </button>
        <button
          className="primary"
          disabled={editor.saving}
          onClick={() => {
            void editor.save();
          }}
        >
          {editor.saving ? "Sparar…" : "Spara ändringar"}
        </button>
      </div>
    </dialog>
  );
}
