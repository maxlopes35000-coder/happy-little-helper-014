import { useSyncExternalStore } from "react";
import { ptBR } from "./pt-BR";
import { enUS } from "./en-US";
import { esES } from "./es-ES";

export type NinjaLocale = "pt-BR" | "en-US" | "es-ES";
export type NinjaCountry = "BR" | "US" | "CA" | "MX" | "ES" | "GB" | "FR" | "DE";
export type NinjaCurrency = "BRL" | "USD" | "CAD" | "MXN" | "EUR" | "GBP";
export type NinjaLocaleSettings = {
  locale: NinjaLocale;
  country: NinjaCountry;
  currency: NinjaCurrency;
  timezone: string;
};

const STORAGE_KEY = "ninja-globalization-settings";
const defaults: NinjaLocaleSettings = {
  locale: "pt-BR",
  country: "BR",
  currency: "BRL",
  timezone: typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Sao_Paulo" : "America/Sao_Paulo",
};

let snapshot: NinjaLocaleSettings = defaults;
const listeners = new Set<() => void>();

function readStored(): NinjaLocaleSettings {
  if (typeof window === "undefined") return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const value = JSON.parse(raw) as Partial<NinjaLocaleSettings>;
    return {
      locale: value.locale === "en-US" || value.locale === "es-ES" ? value.locale : "pt-BR",
      country: isCountry(value.country) ? value.country : defaults.country,
      currency: isCurrency(value.currency) ? value.currency : defaults.currency,
      timezone: typeof value.timezone === "string" && value.timezone ? value.timezone : defaults.timezone,
    };
  } catch {
    return defaults;
  }
}

function isCountry(value: unknown): value is NinjaCountry {
  return typeof value === "string" && ["BR","US","CA","MX","ES","GB","FR","DE"].includes(value);
}
function isCurrency(value: unknown): value is NinjaCurrency {
  return typeof value === "string" && ["BRL","USD","CAD","MXN","EUR","GBP"].includes(value);
}

if (typeof window !== "undefined") {
  snapshot = readStored();
  document.documentElement.lang = snapshot.locale;
}

export function getLocaleSettings() { return snapshot; }
export function subscribeLocaleSettings(listener: () => void) { listeners.add(listener); return () => listeners.delete(listener); }

export function setLocaleSettings(patch: Partial<NinjaLocaleSettings>) {
  snapshot = { ...snapshot, ...patch };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    document.documentElement.lang = snapshot.locale;
  }
  listeners.forEach((listener) => listener());
}

export function useLocaleSettings() {
  return useSyncExternalStore(subscribeLocaleSettings, getLocaleSettings, () => defaults);
}

export type NinjaMessages = typeof ptBR;

function deepMerge<T>(base: T, override: Partial<T>): T {
  if (!base || typeof base !== "object" || !override || typeof override !== "object") return (override ?? base) as T;
  const result: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [key, value] of Object.entries(override as Record<string, unknown>)) {
    const baseValue = result[key];
    result[key] = baseValue && typeof baseValue === "object" && value && typeof value === "object" ? deepMerge(baseValue, value as Partial<typeof baseValue>) : value;
  }
  return result as T;
}

export function getMessages(locale: NinjaLocale = snapshot.locale): NinjaMessages {
  const source = locale === "en-US" ? enUS : locale === "es-ES" ? esES : ptBR;
  return deepMerge(ptBR, source) as NinjaMessages;
}

export function formatMoneyLocalized(cents: number, currency = snapshot.currency) {
  return new Intl.NumberFormat(snapshot.locale, { style: "currency", currency }).format((Number(cents) || 0) / 100);
}
export function formatNumberLocalized(value: number, options?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat(snapshot.locale, options).format(Number(value) || 0);
}
export function formatDateLocalized(value: string | Date, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(snapshot.locale, { ...(options ?? { dateStyle: "short" }), timeZone: snapshot.timezone }).format(new Date(value));
}
export function formatDateTimeLocalized(value: string | Date, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(snapshot.locale, { dateStyle: "short", timeStyle: "short", timeZone: snapshot.timezone, ...options }).format(new Date(value));
}
export function formatTimeLocalized(value: string | Date) {
  return new Intl.DateTimeFormat(snapshot.locale, { timeStyle: "short", timeZone: snapshot.timezone }).format(new Date(value));
}

export const LOCALE_OPTIONS: Array<{ value: NinjaLocale; label: string }> = [
  { value: "pt-BR", label: "Português (Brasil)" },
  { value: "en-US", label: "English (United States)" },
  { value: "es-ES", label: "Español (España)" },
];
export const COUNTRY_OPTIONS: Array<{ value: NinjaCountry; label: string; currency: NinjaCurrency }> = [
  { value: "BR", label: "Brasil", currency: "BRL" },
  { value: "US", label: "Estados Unidos", currency: "USD" },
  { value: "CA", label: "Canadá", currency: "CAD" },
  { value: "MX", label: "México", currency: "MXN" },
  { value: "ES", label: "Espanha", currency: "EUR" },
  { value: "GB", label: "Reino Unido", currency: "GBP" },
  { value: "FR", label: "França", currency: "EUR" },
  { value: "DE", label: "Alemanha", currency: "EUR" },
];
export const TIMEZONE_OPTIONS = [
  "America/Sao_Paulo","America/New_York","America/Toronto","America/Mexico_City",
  "Europe/Madrid","Europe/London","Europe/Paris","Europe/Berlin","UTC",
];
