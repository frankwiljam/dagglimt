import { useId } from "react";
import { useCreditChip } from "./useCreditChip";
export interface CreditChipProps {
  endpoint?: string;
  className?: string;
  warningBelow?: number;
  criticalBelow?: number;
  allowConfigure?: boolean;
}
export function CreditChip({
  endpoint = "/api/credits",
  className = "",
  warningBelow = 10,
  criticalBelow = 5,
  allowConfigure = true,
}: CreditChipProps) {
  const model = useCreditChip(endpoint);
  const titleId = useId();
  const { status } = model;
  const amount = status?.estimatedBalance;
  const stale = status?.status === "stale";
  const hasAmount = typeof amount === "number";
  const format = (value: number) => {
    return new Intl.NumberFormat("sv-SE", { style: "currency", currency: "USD" }).format(
      value,
    );
  };
  const color =
    !hasAmount || stale
      ? "neutral"
      : amount <= criticalBelow
        ? "critical"
        : amount <= warningBelow
          ? "warning"
          : "ok";
  const label = hasAmount
    ? `${stale ? "Senast" : "≈"} ${format(amount)}`
    : status?.status === "needs_balance"
      ? "AI-saldo: ange"
      : status?.status === "missing_key"
        ? "AI-saldo: anslut"
        : model.error || status?.status === "unavailable"
          ? "AI-saldo: saknas"
          : "AI-saldo…";
  return (
    <>
      <button
        type="button"
        className={`credit-chip credit-chip--${color} ${className}`}
        onClick={model.open}
        title="Uppskattat OpenAI-saldo för hela organisationen"
        aria-label={`OpenAI-saldo: ${label}. Visa detaljer`}
      >
        <span aria-hidden="true">$</span> {label}
      </button>
      <dialog
        ref={model.dialog}
        className="credit-chip-dialog"
        aria-labelledby={titleId}
        onCancel={(event) => {
          event.preventDefault();
          model.close();
        }}
      >
        <h2 id={titleId}>Uppskattat AI-saldo</h2>
        {hasAmount && <strong className="credit-chip-amount">≈ {format(amount)}</strong>}
        <p>
          Gäller hela OpenAI-organisationen, inklusive andra appar som använder samma
          konto. Uppdateras ungefär var 15:e minut.
        </p>
        <p>
          Utgår från saldot du anger och drar av nya rapporterade kostnader. Rapporter kan
          släpa efter. Påfyllningar och krediter som går ut upptäcks inte automatiskt.
        </p>
        {status?.updatedAt && (
          <p>
            Senast hämtat:{" "}
            <time dateTime={status.updatedAt}>
              {new Date(status.updatedAt).toLocaleString("sv-SE")}
            </time>
            {stale ? " · Uppgiften är inaktuell" : ""}
          </p>
        )}
        {status?.error && <p role="alert">{status.error}</p>}
        {status?.status === "missing_key" && (
          <p>Anslutningen behöver konfigureras på servern innan saldot kan beräknas.</p>
        )}
        <p>
          <a
            href="https://platform.openai.com/settings/organization/billing/overview"
            target="_blank"
            rel="noopener noreferrer"
          >
            Se exakt saldo hos OpenAI ↗
          </a>
        </p>
        {allowConfigure && status?.configured && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void model.save();
            }}
          >
            <label>
              Aktuellt saldo hos OpenAI (USD)
              <input
                type="text"
                inputMode="decimal"
                value={model.balance}
                onChange={(event) => {
                  model.setBalance(event.target.value);
                }}
                placeholder="Exempel: 20,00"
                disabled={model.saving}
                required
              />
            </label>
            <p>
              Ange det aktuella totalsaldot efter påfyllning, inte bara beloppet du fyllde
              på.
            </p>
            <button type="submit" disabled={model.saving}>
              {model.saving ? "Sparar…" : "Använd detta saldo"}
            </button>
          </form>
        )}
        {model.error && <p role="alert">{model.error}</p>}
        <button
          type="button"
          className="credit-chip-close"
          onClick={model.close}
          disabled={model.saving}
        >
          Stäng
        </button>
      </dialog>
    </>
  );
}
