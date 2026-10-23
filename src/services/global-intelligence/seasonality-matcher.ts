/**
 * SeasonalityMatcher — crosses offer + country + commemorative calendar.
 * Dates follow public, rule-based calendars. Matching is by keyword in the offer name,
 * or "evento comercial amplo" for retail-wide dates. Without a country there is no match.
 */
export type SeasonalMatch = {
  event: string;
  country: string;
  date: string;
  daysUntil: number;
  matchType: "palavra-chave" | "evento comercial amplo";
  keyword?: string;
};

type Rule =
  | { kind: "fixed"; month: number; day: number }
  | { kind: "nth"; month: number; weekday: number; n: number }
  | { kind: "last"; month: number; weekday: number }
  | { kind: "afterNth"; month: number; weekday: number; n: number; plusDays: number };

type CalendarEvent = { name: string; countries: string[]; rule: Rule; keywords: string[]; broad?: boolean };

const ALL = ["BR", "PT", "US", "CA", "MX", "ES", "FR", "DE", "GB", "AR", "CL", "CO", "IT"];

export const SEASONAL_CALENDAR: CalendarEvent[] = [
  { name: "Ano Novo", countries: ALL, rule: { kind: "fixed", month: 1, day: 1 }, keywords: ["meta", "planejamento", "habito", "dieta", "emagrec", "financ", "produtividade", "organiza"] },
  { name: "Dia dos Namorados / Valentine's Day", countries: ["US", "CA", "GB", "MX", "FR", "DE", "ES", "PT", "IT", "AR", "CL"], rule: { kind: "fixed", month: 2, day: 14 }, keywords: ["casal", "relacionamento", "namoro", "presente", "romant", "conquista"] },
  { name: "Dia do Consumidor", countries: ["BR"], rule: { kind: "fixed", month: 3, day: 15 }, keywords: [], broad: true },
  { name: "Dia do Pai", countries: ["PT", "ES", "IT"], rule: { kind: "fixed", month: 3, day: 19 }, keywords: ["pai", "presente", "paternidade"] },
  { name: "Dia das Mães", countries: ["PT", "ES"], rule: { kind: "nth", month: 5, weekday: 0, n: 1 }, keywords: ["mae", "maternidade", "presente", "gestante", "bebe"] },
  { name: "Dia das Mães", countries: ["BR", "US", "CA", "DE", "IT"], rule: { kind: "nth", month: 5, weekday: 0, n: 2 }, keywords: ["mae", "maternidade", "presente", "gestante", "bebe"] },
  { name: "Día de las Madres", countries: ["MX"], rule: { kind: "fixed", month: 5, day: 10 }, keywords: ["mae", "madre", "maternidade", "presente"] },
  { name: "Dia dos Namorados", countries: ["BR"], rule: { kind: "fixed", month: 6, day: 12 }, keywords: ["casal", "relacionamento", "namoro", "presente", "romant", "conquista"] },
  { name: "Father's Day", countries: ["US", "CA", "GB", "MX", "FR", "AR", "CL", "CO"], rule: { kind: "nth", month: 6, weekday: 0, n: 3 }, keywords: ["pai", "padre", "father", "presente", "paternidade"] },
  { name: "Dia dos Pais", countries: ["BR"], rule: { kind: "nth", month: 8, weekday: 0, n: 2 }, keywords: ["pai", "presente", "paternidade"] },
  { name: "Black Friday", countries: ALL, rule: { kind: "nth", month: 11, weekday: 5, n: 4 }, keywords: [], broad: true },
  { name: "Cyber Monday", countries: ["US", "BR", "CA", "GB", "MX", "ES", "CO", "CL"], rule: { kind: "afterNth", month: 11, weekday: 5, n: 4, plusDays: 3 }, keywords: [], broad: true },
  { name: "Natal", countries: ALL, rule: { kind: "fixed", month: 12, day: 25 }, keywords: [], broad: true },
];

const DAY = 86_400_000;

function nthWeekday(year: number, month: number, weekday: number, n: number) {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const offset = (weekday - first.getUTCDay() + 7) % 7;
  return new Date(Date.UTC(year, month - 1, 1 + offset + (n - 1) * 7));
}

export function resolveEventDate(rule: Rule, year: number): Date {
  switch (rule.kind) {
    case "fixed": return new Date(Date.UTC(year, rule.month - 1, rule.day));
    case "nth": return nthWeekday(year, rule.month, rule.weekday, rule.n);
    case "afterNth": return new Date(nthWeekday(year, rule.month, rule.weekday, rule.n).getTime() + rule.plusDays * DAY);
    case "last": {
      const last = new Date(Date.UTC(year, rule.month, 0));
      const back = (last.getUTCDay() - rule.weekday + 7) % 7;
      return new Date(last.getTime() - back * DAY);
    }
  }
}

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function matchSeasonality(
  offer: { offerName: string; countryCode: string | null | undefined },
  now: Date = new Date(),
  windowDays = 60,
): SeasonalMatch[] {
  const country = offer.countryCode?.toUpperCase();
  if (!country || country.length !== 2) return [];
  const name = fold(offer.offerName);
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const out: SeasonalMatch[] = [];
  for (const ev of SEASONAL_CALENDAR) {
    if (!ev.countries.includes(country)) continue;
    let date = resolveEventDate(ev.rule, now.getUTCFullYear());
    if (date.getTime() < today) date = resolveEventDate(ev.rule, now.getUTCFullYear() + 1);
    const daysUntil = Math.round((date.getTime() - today) / DAY);
    if (daysUntil > windowDays) continue;
    const keyword = ev.keywords.find((k) => name.includes(k));
    if (!keyword && !ev.broad) continue;
    out.push({
      event: ev.name,
      country,
      date: date.toISOString().slice(0, 10),
      daysUntil,
      matchType: keyword ? "palavra-chave" : "evento comercial amplo",
      ...(keyword ? { keyword } : {}),
    });
  }
  return out.sort((a, b) => a.daysUntil - b.daysUntil);
}
