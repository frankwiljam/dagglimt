import { Cake, Pencil, Trash2, Plus, Check, ArrowLeft } from "lucide-react";
import { useBirthdays } from "../hooks/useBirthdays";
import type { DagglimtModel } from "../hooks/useDagglimt";
import { currentAge, dateObj, months } from "../lib/dates";

export function BirthdaysView({
  reload,
  setPage,
}: Pick<DagglimtModel, "reload" | "setPage">) {
  const { people, draft, setDraft, input, edit, change, busy, loading, error, message } =
    useBirthdays(reload);
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Helsinki" }).format(
    new Date(),
  );
  const age = currentAge(draft.birthDate, today);
  return (
    <section className="content birthday-page">
      <button
        className="bd-back"
        onClick={() => {
          setPage("calendar");
        }}
      >
        <ArrowLeft size={16} /> Kalender
      </button>
      <h1>Födelsedagar</h1>
      <p>För hela familjen. Visas varje år i Dagglimt och på skärmen.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void change();
        }}
      >
        <label>
          Namn
          <input
            ref={input}
            value={draft.name}
            onChange={(e) => {
              setDraft({ ...draft, name: e.target.value });
            }}
            required
            maxLength={80}
            placeholder="Till exempel mormor"
          />
        </label>
        <label>
          Födelsedatum
          <input
            type="date"
            required
            max={today}
            value={draft.birthDate}
            onChange={(e) => {
              setDraft({ ...draft, birthDate: e.target.value });
            }}
          />
        </label>
        <button className="primary" disabled={busy || !draft.name.trim() || age === null}>
          {draft.id ? (
            <>
              <Check size={17} />
              Spara ändringar
            </>
          ) : (
            <>
              <Plus size={17} />
              Lägg till
            </>
          )}
        </button>
        {draft.id && (
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={() => {
              edit();
            }}
          >
            Avbryt
          </button>
        )}
      </form>
      {error && <p role="alert">{error}</p>}
      <div className="bd-status" role="status">
        {age !== null ? "Ålder idag · " + age + " år" : message}
      </div>
      <h2>Alla födelsedagar ({people.length})</h2>
      {loading ? (
        <p>Hämtar födelsedagar…</p>
      ) : !people.length && !error ? (
        <p>Lägg till den första personen ovan.</p>
      ) : null}
      <ul>
        {people.map((person) => {
          const date = dateObj(person.nextDate);
          return (
            <li key={person.id}>
              <div className="bd-date">
                <strong>{date.getDate()}</strong>
                {months[date.getMonth()].slice(0, 3)}
              </div>
              <div className="bd-person">
                <b>{person.name}</b>
                <small>Född {person.birthDate.split("-").reverse().join(".")}</small>
              </div>
              <div className="bd-age">
                <Cake size={16} />
                {currentAge(person.birthDate, today)} år
                {person.nextDate === today ? " idag" : ""}
              </div>
              <div className="bd-actions">
                <button
                  title="Redigera"
                  aria-label={"Redigera " + person.name}
                  disabled={busy}
                  onClick={() => {
                    edit(person);
                  }}
                >
                  <Pencil size={17} />
                </button>
                <button
                  title="Ta bort"
                  aria-label={"Ta bort " + person.name}
                  disabled={busy}
                  onClick={() => {
                    void change(person);
                  }}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
