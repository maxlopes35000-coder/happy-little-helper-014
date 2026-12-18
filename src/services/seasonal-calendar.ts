// A19 · Sazonalidade. Pure date rules: CODE computes the dates, AI never "remembers" them. All dates in UTC.
export type Strength = "forte" | "nicho";
export type DateRule = "fixa" | "movel" | "manual" | "periodo";
export type SeasonalDate = {
  key: string; name: string; strength: Strength; category: string; rule: DateRule;
  date: string; // YYYY-MM-DD (UTC)
  productionDays: number; adDays: number; health: boolean; confirmed: boolean; active: boolean;
  opportunity: string; origin: "base" | "manual" | "sugerida_ia"; id?: string;
};

export const DEFAULT_WINDOWS: Record<Strength, { production: number; ad: number }> = { forte: { production: 45, ad: 21 }, nicho: { production: 25, ad: 10 } };
export const HEALTH_WARNING = "Oferta aqui não pode prometer cura, resultado de saúde nem diagnóstico.";

const iso = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);
const addDays = (s: string, n: number) => { const d = new Date(`${s}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/** Easter Sunday (Anonymous Gregorian / Meeus algorithm). */
export function easter(year: number): string {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return iso(year, month, day);
}
/** n-th weekday (0=Sunday) of a month. */
export function nthWeekday(year: number, month: number, weekday: number, n: number): string {
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  return iso(year, month, 1 + ((weekday - first + 7) % 7) + (n - 1) * 7);
}
export const blackFriday = (y: number) => addDays(nthWeekday(y, 11, 4, 4), 1);

type BaseDef = { key: string; name: string; strength: Strength; category: string; health?: boolean; confirmed?: boolean; opportunity: string } & ({ fixed: [number, number] } | { calc: (y: number) => string; rule?: DateRule });

export const BASE_DATES: BaseDef[] = [
  { key: "volta-aulas", name: "Volta às aulas", strength: "forte", category: "Educação", fixed: [2, 2], confirmed: false, opportunity: "Pais e alunos buscam organização e material de estudo." },
  { key: "carnaval", name: "Carnaval", strength: "forte", category: "Data comercial", calc: (y) => addDays(easter(y), -47), opportunity: "Festas, fantasias e roteiros de folia." },
  { key: "dia-mulher", name: "Dia da Mulher", strength: "forte", category: "Data comercial", fixed: [3, 8], opportunity: "Presentes e homenagens para mulheres." },
  { key: "dia-consumidor", name: "Dia do Consumidor", strength: "forte", category: "Data comercial", fixed: [3, 15], opportunity: "Promoções; público atento a ofertas." },
  { key: "sexta-santa", name: "Sexta-feira Santa", strength: "nicho", category: "Religiosa", calc: (y) => addDays(easter(y), -2), opportunity: "Receitas e reflexões da Semana Santa." },
  { key: "pascoa", name: "Páscoa", strength: "forte", category: "Data comercial", calc: easter, opportunity: "Receitas, ovos de chocolate e atividades para crianças." },
  { key: "dia-trabalhador", name: "Dia do Trabalhador", strength: "nicho", category: "Feriado", fixed: [5, 1], opportunity: "Carreira e organização do trabalho." },
  { key: "dia-maes", name: "Dia das Mães", strength: "forte", category: "Data comercial", calc: (y) => nthWeekday(y, 5, 0, 2), opportunity: "Segunda maior data do varejo: presentes e homenagens." },
  { key: "corpus-christi", name: "Corpus Christi", strength: "nicho", category: "Religiosa", calc: (y) => addDays(easter(y), 60), opportunity: "Feriado prolongado: passeios e lazer." },
  { key: "dia-namorados", name: "Dia dos Namorados", strength: "forte", category: "Data comercial", fixed: [6, 12], opportunity: "Presentes, cartas e encontros." },
  { key: "festa-junina", name: "Festas juninas", strength: "forte", category: "Data comercial", fixed: [6, 24], opportunity: "Receitas, decoração e brincadeiras (período de junho)." },
  { key: "dia-amigo", name: "Dia do Amigo", strength: "nicho", category: "Data comercial", fixed: [7, 20], opportunity: "Lembranças e mensagens para amigos." },
  { key: "dia-avos", name: "Dia dos Avós", strength: "nicho", category: "Data comercial", fixed: [7, 26], opportunity: "Homenagens e atividades com netos." },
  { key: "dia-pais", name: "Dia dos Pais", strength: "forte", category: "Data comercial", calc: (y) => nthWeekday(y, 8, 0, 2), opportunity: "Presentes e homenagens para pais." },
  { key: "dia-cliente", name: "Dia do Cliente", strength: "nicho", category: "Data comercial", fixed: [9, 15], opportunity: "Pequenos negócios querem agradar clientes." },
  { key: "dia-criancas", name: "Dia das Crianças", strength: "forte", category: "Data comercial", fixed: [10, 12], opportunity: "Atividades, brincadeiras e imprimíveis." },
  { key: "dia-professores", name: "Dia dos Professores", strength: "nicho", category: "Dia da profissão", fixed: [10, 15], opportunity: "Lembrancinhas de alunos e material para professores." },
  { key: "dia-medico", name: "Dia do Médico", strength: "nicho", category: "Dia da profissão", fixed: [10, 18], opportunity: "Homenagens e organização para clínicas." },
  { key: "dia-dentista", name: "Dia do Dentista", strength: "nicho", category: "Dia da profissão", fixed: [10, 25], opportunity: "Material para consultórios e homenagens." },
  { key: "halloween", name: "Halloween", strength: "nicho", category: "Data comercial", fixed: [10, 31], opportunity: "Fantasias, decoração e festas temáticas." },
  { key: "outubro-rosa", name: "Outubro Rosa", strength: "nicho", category: "Saúde", fixed: [10, 1], health: true, opportunity: "Conscientização; material informativo sem promessa de saúde." },
  { key: "novembro-azul", name: "Novembro Azul", strength: "nicho", category: "Saúde", fixed: [11, 1], health: true, opportunity: "Conscientização; material informativo sem promessa de saúde." },
  { key: "black-friday", name: "Black Friday", strength: "forte", category: "Data comercial", calc: blackFriday, opportunity: "Maior data de promoções do ano." },
  { key: "cyber-monday", name: "Cyber Monday", strength: "nicho", category: "Data comercial", calc: (y) => addDays(blackFriday(y), 3), opportunity: "Promoções online depois da Black Friday." },
  { key: "natal", name: "Natal", strength: "forte", category: "Data comercial", fixed: [12, 25], opportunity: "Presentes, ceia e decoração." },
  { key: "reveillon", name: "Réveillon", strength: "forte", category: "Data comercial", fixed: [12, 31], opportunity: "Metas do ano novo, festas e planejamento." },
];

export type Override = { date_key: string; active: boolean; production_days: number | null; ad_days: number | null };
export type ManualRow = { id: string; name: string; strength: Strength; category: string; month: number; day: number; year: number | null; origin: "manual" | "sugerida_ia"; confirmed: boolean; active: boolean; health: boolean; production_days: number | null; ad_days: number | null };

/** All dates for a year: base (with overrides) + manual (incl. AI suggestions, flagged unconfirmed). */
export function datesForYear(year: number, overrides: Override[] = [], manual: ManualRow[] = []): SeasonalDate[] {
  const ov = new Map(overrides.map((o) => [o.date_key, o]));
  const out: SeasonalDate[] = BASE_DATES.map((b) => {
    const o = ov.get(b.key); const w = DEFAULT_WINDOWS[b.strength];
    return { key: b.key, name: b.name, strength: b.strength, category: b.category, rule: "fixed" in b ? "fixa" : "movel", date: "fixed" in b ? iso(year, b.fixed[0], b.fixed[1]) : b.calc(year),
      productionDays: o?.production_days ?? w.production, adDays: o?.ad_days ?? w.ad, health: !!b.health, confirmed: b.confirmed !== false, active: o ? o.active : true, opportunity: b.opportunity, origin: "base" };
  });
  for (const m of manual) {
    if (m.year && m.year !== year) continue;
    const w = DEFAULT_WINDOWS[m.strength];
    out.push({ key: `m:${m.id}`, id: m.id, name: m.name, strength: m.strength, category: m.category, rule: "manual", date: iso(year, m.month, m.day), productionDays: m.production_days ?? w.production, adDays: m.ad_days ?? w.ad, health: m.health, confirmed: m.confirmed, active: m.active, opportunity: m.origin === "sugerida_ia" ? "Sugerida pela IA — confirme antes de usar." : "Data adicionada por você.", origin: m.origin });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

export const daysUntil = (date: string, today: string) => Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
export type LaunchWindow = "produzir" | "anunciar" | "passou" | "cedo";
/** Window rule (ESTIMADO): inside ad window → anunciar; inside production window → produzir. */
export function launchWindow(d: Pick<SeasonalDate, "date" | "productionDays" | "adDays">, today: string): LaunchWindow {
  const n = daysUntil(d.date, today);
  if (n < 0) return "passou";
  if (n <= d.adDays) return "anunciar";
  if (n <= d.productionDays) return "produzir";
  return "cedo";
}
/** Active dates and suggestions in the next `days` days, including unconfirmed items for review. */
export function upcomingCandidates(today: string, days: number, overrides: Override[] = [], manual: ManualRow[] = []): SeasonalDate[] {
  const y = Number(today.slice(0, 4));
  return [...datesForYear(y, overrides, manual), ...datesForYear(y + 1, overrides, manual)]
    .filter((d) => d.active && daysUntil(d.date, today) >= 0 && daysUntil(d.date, today) <= days)
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** Upcoming active, confirmed dates in the next `days` days (crosses the year boundary). */
export function upcoming(today: string, days: number, overrides: Override[] = [], manual: ManualRow[] = []): SeasonalDate[] {
  return upcomingCandidates(today, days, overrides, manual).filter((d) => d.confirmed);
}
export const todayUtc = () => new Date().toISOString().slice(0, 10);
