export type JsonRecord = Record<string, unknown>;

const SENSITIVE_KEY = /(token|secret|password|client[_-]?secret|access[_-]?token|refresh[_-]?token|authorization|api[_-]?key|card|pan|cvv|cvc|security[_-]?code)/i;

export function redactSensitive(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactSensitive);
  if (value && typeof value === "object") {
    const out: JsonRecord = {};
    for (const [key, child] of Object.entries(value as JsonRecord)) {
      out[key] = SENSITIVE_KEY.test(key) ? "[REDACTED]" : redactSensitive(child);
    }
    return out;
  }
  return value;
}
