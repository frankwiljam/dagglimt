import { Download } from "lucide-react";
import { useWeekExport } from "../hooks/useWeekExport";
import { shiftDate, weekStart } from "../lib/calendarExport";
import { formatShort, isoWeekNumber } from "../lib/dates";

export function WeekExport({ days }: { days: string[] }) {
  const { busy, error, download } = useWeekExport();
  const weeks = [...new Set(days.map(weekStart))];
  return (
    <details className="week-export">
      <summary aria-label="Exportera en vecka" title="Exportera en vecka (.ics)">
        <Download size={18} aria-hidden="true" />
      </summary>
      <div className="week-export-panel">
        <p>
          Kalenderfil (.ics), måndag–söndag. På iPhone kan filen importeras via en bilaga
          i Apple Mail. Importera i Google Kalender på dator under Inställningar →
          Importera och exportera. Ingen automatisk synkning.
        </p>
        <div className="export-weeks">
          {weeks.map((start) => {
            return (
              <button
                key={start}
                disabled={busy}
                onClick={() => {
                  void download(start);
                }}
              >
                v.{isoWeekNumber(start)} · {formatShort(start)}–
                {formatShort(shiftDate(start, 6))}
              </button>
            );
          })}
        </div>
        {busy && <p role="status">Hämtar veckan…</p>}
        {error && <p role="alert">{error}</p>}
      </div>
    </details>
  );
}
