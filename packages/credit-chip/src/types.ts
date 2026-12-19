export interface CreditStatus {
  status: "ready" | "stale" | "missing_key" | "needs_balance" | "unavailable";
  configured: boolean;
  currency: "USD";
  estimatedBalance: number | null;
  updatedAt: string | null;
  balanceSetAt: string | null;
  error: string | null;
}
