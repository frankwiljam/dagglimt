import type { CreditStatus } from "./types";
export async function creditRequest(
  endpoint: string,
  signal?: AbortSignal,
  balanceUsd?: number,
): Promise<CreditStatus> {
  if (!endpoint.startsWith("/") || endpoint.startsWith("//")) {
    throw new Error("Använd en lokal serveradress för saldot.");
  }
  const response = await fetch(endpoint, {
    method: balanceUsd === undefined ? "GET" : "PUT",
    signal,
    headers: { "Content-Type": "application/json" },
    body: balanceUsd === undefined ? undefined : JSON.stringify({ balanceUsd }),
  });
  const body = await response.json();
  if (!response.ok) {
    throw new Error(body.error || "Saldot kunde inte hämtas.");
  }
  return body as CreditStatus;
}
