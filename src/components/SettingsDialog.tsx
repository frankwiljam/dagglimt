import { Check, Settings2, X } from "lucide-react";

import type { DagglimtModel } from "../hooks/useDagglimt";

type Props = Pick<
  DagglimtModel,
  "settingsOpen" | "setSettingsOpen" | "groupsDraft" | "setGroupsDraft" | "saveGroups"
>;
export function SettingsDialog({
  settingsOpen,
  setSettingsOpen,
  groupsDraft,
  setGroupsDraft,
  saveGroups,
}: Props) {
  return (
    settingsOpen && (
      <div
        className="modal-backdrop"
        onClick={() => {
          return setSettingsOpen(false);
        }}
      >
        <div
          className="settings-modal"
          onClick={(e) => {
            return e.stopPropagation();
          }}
        >
          <div className="modal-head">
            <div className="modal-icon">
              <Settings2 />
            </div>
            <button
              className="modal-close"
              onClick={() => {
                return setSettingsOpen(false);
              }}
            >
              <X />
            </button>
            <h2>Inställningar</h2>
            <p>Dagisgrupper hjälper AI:n koppla information till rätt barn.</p>
          </div>
          <label className="field-label">Sam · dagisgrupp</label>
          <input
            value={groupsDraft.Sam || ""}
            onChange={(e) => {
              return setGroupsDraft((p) => {
                return { ...p, Sam: e.target.value };
              });
            }}
          />
          <label className="field-label">Robin · dagisgrupp</label>
          <input
            value={groupsDraft.Robin || ""}
            onChange={(e) => {
              return setGroupsDraft((p) => {
                return { ...p, Robin: e.target.value };
              });
            }}
          />
          <div className="modal-actions">
            <button
              className="secondary"
              onClick={() => {
                return setSettingsOpen(false);
              }}
            >
              Avbryt
            </button>
            <button className="primary" onClick={saveGroups}>
              <Check size={16} /> Spara
            </button>
          </div>
        </div>
      </div>
    )
  );
}
