export class CreditError extends Error {
  constructor(message, status = 503) {
    super(message);
    this.status = status;
  }
}

// Never return or log provider bodies: they can contain sensitive account details.
export async function readCosts({ adminKey, startTime, endTime, fetchImpl = fetch }) {
  let page;
  let total = 0;
  const seen = new Set();
  const signal = AbortSignal.timeout(15000);
  for (let count = 0; count < 20; count++) {
    const url = new URL("https://api.openai.com/v1/organization/costs");
    url.searchParams.set("start_time", String(startTime));
    url.searchParams.set("end_time", String(endTime));
    url.searchParams.set("limit", "180");
    if (page) {
      url.searchParams.set("page", page);
    }
    let response;
    try {
      response = await fetchImpl(url, {
        headers: { Authorization: `Bearer ${adminKey}` },
        signal,
      });
    } catch {
      throw new CreditError("Kostnaderna kunde inte hämtas. Försök igen senare.");
    }
    if (!response.ok) {
      throw new CreditError(
        [401, 403].includes(response.status)
          ? "Serverns adminnyckel saknar åtkomst till kostnaderna."
          : "OpenAI:s kostnadsrapport är tillfälligt otillgänglig.",
      );
    }
    let body;
    try {
      body = await response.json();
    } catch {
      throw new CreditError("Kostnadsrapporten kunde inte läsas.");
    }
    if (!Array.isArray(body.data) || typeof body.has_more !== "boolean") {
      throw new CreditError("Kostnadsrapporten har ett oväntat format.");
    }
    for (const bucket of body.data) {
      if (!Array.isArray(bucket.results)) {
        throw new CreditError("Kostnadsrapporten saknar belopp.");
      }
      for (const result of bucket.results) {
        const amount = result.amount;
        if (
          !amount ||
          amount.currency?.toLowerCase() !== "usd" ||
          typeof amount.value !== "number" ||
          !Number.isFinite(amount.value)
        ) {
          throw new CreditError(
            "Kostnadsrapporten innehåller ett okänt belopp eller valuta.",
          );
        }
        total += amount.value;
      }
    }
    if (!body.has_more) {
      if (!Number.isFinite(total)) {
        throw new CreditError("Kostnadsrapportens summa är ogiltig.");
      }
      return total;
    }
    if (
      typeof body.next_page !== "string" ||
      !body.next_page ||
      seen.has(body.next_page)
    ) {
      throw new CreditError("Kostnadsrapporten är ofullständig.");
    }
    seen.add(body.next_page);
    page = body.next_page;
  }
  throw new CreditError("Rapportperioden är för lång. Ange ett nytt aktuellt saldo.");
}

export function createCreditService({
  adminKey,
  loadState,
  saveState,
  fetchImpl = fetch,
  now = Date.now,
  cacheMs = 15 * 60 * 1000,
}) {
  let cached = null;
  let expires = 0;
  let queue = Promise.resolve();
  const serialized = (operation) => {
    const result = queue.then(operation);
    queue = result.catch(() => {});
    return result;
  };
  const snapshot = (state, status = "ready", error = null) => {
    return {
      status,
      configured: true,
      currency: "USD",
      error,
      estimatedBalance: state
        ? Math.round(
            (state.balanceUsd - (state.latest.totalUsd - state.baselineCostUsd)) * 100,
          ) / 100
        : null,
      updatedAt: state?.latest.checkedAt ?? null,
      balanceSetAt: state?.recordedAt ?? null,
    };
  };
  const fetchTotal = (startTime) => {
    return readCosts({
      adminKey,
      startTime,
      endTime: Math.floor(now() / 1000),
      fetchImpl,
    });
  };
  const remember = (value, ttl = cacheMs) => {
    cached = value;
    expires = now() + ttl;
    return value;
  };
  return {
    getStatus: () => {
      return serialized(async () => {
        if (!adminKey) {
          return { ...snapshot(null, "missing_key"), configured: false };
        }
        if (cached && now() < expires) {
          return cached;
        }
        const state = await loadState();
        if (!state) {
          try {
            await fetchTotal(Math.floor(now() / 86400000) * 86400);
            return remember(snapshot(null, "needs_balance"));
          } catch (error) {
            return remember(
              snapshot(
                null,
                "unavailable",
                error instanceof CreditError
                  ? error.message
                  : "Anslutningen till kostnaderna saknas.",
              ),
              60000,
            );
          }
        }
        try {
          const totalUsd = await fetchTotal(state.startTime);
          const next = {
            ...state,
            latest: { totalUsd, checkedAt: new Date(now()).toISOString() },
          };
          await saveState(next);
          return remember(snapshot(next));
        } catch (error) {
          return remember(
            snapshot(
              state,
              "stale",
              error instanceof CreditError
                ? error.message
                : "Saldot kunde inte uppdateras.",
            ),
            60000,
          );
        }
      });
    },
    setBalance: (balanceUsd) => {
      return serialized(async () => {
        if (!adminKey) {
          throw new CreditError("Anslutningen behöver konfigureras på servern.");
        }
        if (
          typeof balanceUsd !== "number" ||
          !Number.isFinite(balanceUsd) ||
          balanceUsd < 0 ||
          balanceUsd > 1000000
        ) {
          throw new CreditError(
            "Ange ett giltigt saldo mellan 0 och 1 000 000 USD.",
            400,
          );
        }
        // Anchor to today's report, subtracting the snapshot already reported at setup.
        // Later reporting delays or adjustments make this an estimate, not a bank balance.
        const startTime = Math.floor(now() / 86400000) * 86400;
        const totalUsd = await fetchTotal(startTime);
        const recordedAt = new Date(now()).toISOString();
        const state = {
          version: 1,
          startTime,
          balanceUsd,
          baselineCostUsd: totalUsd,
          recordedAt,
          latest: { totalUsd, checkedAt: recordedAt },
        };
        await saveState(state);
        return remember(snapshot(state));
      });
    },
  };
}
