/** Official Google read transport; credentials and provider bodies never enter error messages. */
export class GoogleReadError extends Error {
  constructor(public readonly status: number, public readonly retryAfterSeconds: number | null = null) {
    super(`google_read_http_${status}`);
    this.name = "GoogleReadError";
  }
}

export async function googleReadJson<T>(url: string, token: string, init: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${token}`);
    headers.set("Content-Type", "application/json");
    const response = await fetch(url, { ...init, headers, signal: controller.signal, redirect: "manual" });
    if (!response.ok) {
      const raw = response.headers.get("Retry-After");
      const seconds = raw && /^\d+$/.test(raw) ? Number(raw) : raw ? Math.ceil((Date.parse(raw) - Date.now()) / 1000) : NaN;
      // Do not retry here: the caller must respect the cooldown and stop on permission failures.
      throw new GoogleReadError(response.status, response.status === 429 ? (Number.isFinite(seconds) ? Math.max(1, Math.min(3600, seconds)) : 60) : null);
    }
    return await response.json() as T;
  } catch (error) {
    if (error instanceof GoogleReadError) throw error;
    throw new Error(controller.signal.aborted ? "google_read_timeout" : "google_read_invalid_or_unavailable_response");
  } finally {
    clearTimeout(timer);
  }
}

export function completeGoogleDateRange(days: number, maxDays = 90, now = new Date()) {
  if (!Number.isFinite(days)) throw new Error("google_report_days_invalid");
  const boundedDays = Math.max(1, Math.min(Math.floor(days), maxDays));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1));
  return { startDate: new Date(end.getTime() - (boundedDays - 1) * 86_400_000).toISOString().slice(0, 10), endDate: end.toISOString().slice(0, 10) };
}

export function observedNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string" && typeof value !== "number") return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}