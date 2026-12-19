export async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(
    (window.location.pathname.startsWith("/dagglimt/") ? "/dagglimt/api" : "/api") + path,
    {
      ...options,
      headers: { "Content-Type": "application/json", ...options?.headers },
    },
  );
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => {
      return null;
    });
    const message =
      body &&
      typeof body === "object" &&
      "error" in body &&
      typeof body.error === "string"
        ? body.error
        : "Något gick fel.";
    throw new Error(message);
  }
  return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
}
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Något gick fel.";
}
