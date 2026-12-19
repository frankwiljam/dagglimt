import { BirthdaysView } from "./components/BirthdaysView";
import { Cake } from "lucide-react";
import { CreditChip } from "@family/credit-chip";
import "@family/credit-chip/styles.css";
import { EditEventDialog } from "./components/EditEventDialog";
import { AlertCircle, CalendarDays, Check, Plus, Settings2, X } from "lucide-react";
import { AddEventView } from "./components/AddEventView";
import { CalendarView } from "./components/CalendarView";
import { DeleteEventDialog } from "./components/DeleteEventDialog";
import { SettingsDialog } from "./components/SettingsDialog";
import { useDagglimt } from "./hooks/useDagglimt";
import { ActivityChip } from "./components/ActivityChip";
export function App() {
  const model = useDagglimt();
  const { page, setPage, setSettingsOpen, error, setError, notice, setNotice } = model;
  return (
    <div className="app-shell">
      <aside className="rail">
        <div className="brand-mark">
          d<span>·</span>
        </div>
        <div className="rail-line" />
        <button
          aria-label="Översikt"
          title="Översikt"
          className={page === "calendar" ? "rail-btn active" : "rail-btn"}
          onClick={() => {
            setPage("calendar");
          }}
        >
          <CalendarDays />
        </button>
        <button
          aria-label="Lägg till"
          title="Lägg till"
          className={page === "add" ? "rail-btn active" : "rail-btn"}
          onClick={() => {
            setPage("add");
          }}
        >
          <Plus />
        </button>
        <button
          aria-label="Födelsedagar"
          title="Födelsedagar"
          className={page === "birthdays" ? "rail-btn active" : "rail-btn"}
          onClick={() => {
            setPage("birthdays");
          }}
        >
          <Cake />
        </button>
        <div className="rail-bottom">
          <button
            aria-label="Inställningar"
            title="Inställningar"
            className="rail-btn"
            onClick={() => {
              setSettingsOpen(true);
            }}
          >
            <Settings2 />
          </button>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div className="crumb">
            <span>Familjen</span>
            <span className="crumb-slash">/</span>
            <b>
              {page === "calendar"
                ? "Översikt"
                : page === "birthdays"
                  ? "Födelsedagar"
                  : "Lägg till"}
            </b>
            <ActivityChip {...model.activity} />
          </div>
          <CreditChip />
        </header>
        {error && (
          <div className="toast error" role="alert">
            <AlertCircle size={17} />
            {error}
            <button
              aria-label="Stäng felmeddelande"
              onClick={() => {
                setError("");
              }}
            >
              <X size={16} />
            </button>
          </div>
        )}
        {notice && (
          <div className="toast success" role="status">
            <Check size={17} />
            {notice}
            <button
              aria-label="Stäng meddelande"
              onClick={() => {
                setNotice("");
              }}
            >
              <X size={16} />
            </button>
          </div>
        )}
        {page === "birthdays" ? (
          <BirthdaysView {...model} />
        ) : page === "calendar" ? (
          <CalendarView {...model} />
        ) : (
          <AddEventView {...model} />
        )}
      </main>
      <EditEventDialog editor={model.editor} />
      <DeleteEventDialog {...model} />
      <SettingsDialog {...model} />
    </div>
  );
}
