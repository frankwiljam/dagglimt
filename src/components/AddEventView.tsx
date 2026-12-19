import {
  CalendarDays,
  Check,
  Image as ImageIcon,
  LoaderCircle,
  Plus,
  Upload,
  X,
} from "lucide-react";

import { FAMILY } from "../constants";
import type { DagglimtModel } from "../hooks/useDagglimt";
import { DraftCard } from "./DraftCard";

type Props = Pick<
  DagglimtModel,
  | "submitter"
  | "pickSubmitter"
  | "sourceText"
  | "setSourceText"
  | "selectFile"
  | "fileName"
  | "setImage"
  | "setDocument"
  | "setFileName"
  | "manual"
  | "extract"
  | "extracting"
  | "drafts"
  | "updateDraft"
  | "removeDraft"
  | "saveDrafts"
  | "saving"
  | "setDrafts"
  | "reviewBeforeSave"
  | "setReviewBeforeSave"
>;
export function AddEventView({
  submitter,
  pickSubmitter,
  sourceText,
  setSourceText,
  selectFile,
  fileName,
  setImage,
  setDocument,
  setFileName,
  manual,
  extract,
  extracting,
  drafts,
  updateDraft,
  removeDraft,
  saveDrafts,
  saving,
  setDrafts,
  reviewBeforeSave,
  setReviewBeforeSave,
}: Props) {
  return (
    <section className="content add-page">
      <div className="hero-row">
        <div>
          <p className="eyebrow">NYTT TILL FAMILJENS KALENDER</p>
          <h1>
            Fånga det viktiga<span className="period">.</span>
          </h1>
          <p className="subhead">
            Klistra in ett meddelande eller välj en bild eller ett Word-dokument. Dagglimt
            plockar ut datum, vem det gäller och det som ska med.
          </p>
        </div>
        <div className="page-illustration">
          <div className="ill-sun" />
          <div className="ill-note">
            <CalendarDays />
            <i />
            <i />
            <i />
          </div>
          <span className="ill-spark">✦</span>
        </div>
      </div>
      <div className="form-grid">
        <div className="input-card">
          <div className="card-title">
            <div className="step">1</div>
            <div>
              <h2>Vem lägger in?</h2>
              <p>Namnet sparas på just den här händelsen.</p>
            </div>
          </div>
          <label className="field-label" htmlFor="submitter">
            Ditt namn
          </label>
          <select
            id="submitter"
            value={submitter}
            onChange={(e) => {
              return pickSubmitter(e.target.value);
            }}
          >
            <option value="">Välj person…</option>
            {FAMILY.slice(0, 2).map((x) => {
              return <option key={x}>{x}</option>;
            })}
          </select>
          {!submitter && (
            <p className="helper">Välj Alex eller Kim innan du fortsätter.</p>
          )}
        </div>
        <div className="input-card source-card">
          <div className="card-title">
            <div className="step">2</div>
            <div>
              <h2>Klistra in text eller lägg till fil</h2>
              <p>Text från dagisappen, arbete eller en egen kom ihåg-lapp.</p>
            </div>
          </div>
          <textarea
            value={sourceText}
            onChange={(e) => {
              return setSourceText(e.target.value);
            }}
            placeholder={
              "Exempel: Hej! Grupp A åker till biblioteket torsdag 12.12 kl. 9.30. Ta med reflexväst och matsäck."
            }
          />
          <div className="upload-row">
            <label className="upload-button">
              <ImageIcon size={17} /> Välj bild eller Word-fil
              <input
                type="file"
                accept="image/*,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(e) => {
                  return selectFile(e.target.files?.[0]);
                }}
                hidden
              />
            </label>
            {fileName && (
              <span className="file-pill">
                {fileName}
                <button
                  onClick={() => {
                    setImage(null);
                    setDocument(null);
                    setFileName("");
                  }}
                >
                  <X size={14} />
                </button>
              </span>
            )}
            <span className="upload-hint">Bild eller DOCX · max 8 MB</span>
          </div>
        </div>
      </div>
      <div className="review-option">
        <label className="check-label">
          <input
            type="checkbox"
            checked={reviewBeforeSave}
            disabled={extracting || saving}
            onChange={(event) => {
              setReviewBeforeSave(event.target.checked);
            }}
          />
          Granska innan sparning
        </label>
        <p>
          {reviewBeforeSave
            ? "Du granskar och sparar händelserna själv."
            : "Tydliga händelser sparas direkt. Dubletter hoppas över; osäkra uppgifter granskas."}
        </p>
      </div>
      <div className="actions-row">
        <button className="secondary" onClick={manual} disabled={extracting || saving}>
          <Plus size={17} /> Lägg till manuellt
        </button>
        <button
          className="primary"
          onClick={extract}
          disabled={extracting || saving || !submitter}
        >
          {extracting || saving ? (
            <>
              <LoaderCircle className="spin" size={17} />{" "}
              {saving ? "Sparar…" : "Läser informationen…"}
            </>
          ) : (
            <>
              <Upload size={17} /> {reviewBeforeSave ? "Tolka med AI" : "Tolka och spara"}
            </>
          )}
        </button>
      </div>
      {drafts.length > 0 && (
        <div className="review-section">
          <div className="review-title">
            <div>
              <p className="eyebrow">GRANSKA FÖRE SPARANDE</p>
              <h2>
                {drafts.length}{" "}
                {drafts.length === 1 ? "händelse hittad" : "händelser hittade"}
              </h2>
              <p>Rätta till det som behövs. Inget sparas förrän du väljer Spara.</p>
            </div>
            <button className="secondary small" onClick={manual}>
              <Plus size={16} /> Egen händelse
            </button>
          </div>
          <div className="draft-stack">
            {drafts.map((e, i) => {
              return (
                <DraftCard
                  key={i}
                  event={e}
                  index={i}
                  onChange={updateDraft}
                  onRemove={removeDraft}
                />
              );
            })}
          </div>
          <div className="actions-row review-actions">
            <button
              className="secondary"
              onClick={() => {
                return setDrafts([]);
              }}
            >
              Avbryt
            </button>
            <button
              className="primary"
              onClick={saveDrafts}
              disabled={saving || extracting}
            >
              {saving ? (
                <>
                  <LoaderCircle className="spin" size={17} /> Sparar…
                </>
              ) : (
                <>
                  <Check size={17} /> Spara{" "}
                  {drafts.length === 1 ? "händelsen" : `${drafts.length} händelser`}
                </>
              )}
            </button>
          </div>
        </div>
      )}
      <div className="privacy-note">
        <span className="privacy-icon">✳</span>
        <span>
          Text, bilder och dokumenttext skickas till OpenAI när du väljer att tolka.
          API-nyckeln stannar på servern.
        </span>
      </div>
    </section>
  );
}
