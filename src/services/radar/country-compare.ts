/**
 * Comparar países (pure). Side by side: renda por habitante e usuários de internet (Banco Mundial), atenção
 * (Wikipédia + YouTube), ofertas e nota média, próxima data. Each cell carries its own seal; a missing value
 * stays "—" with INDISPONÍVEL / AGUARDANDO CONEXÃO — never zero.
 */
import type { EvidenceBadge } from "./sources";
import type { RadarOffer } from "./globe-points";

export const MAX_COMPARE = 3;

export type CompareSignal = { country_code: string; signal_type: string; term: string; value: number | null; unit: string | null; window_label: string | null; collected_at: string; source_name: string; source_url: string | null; methodology: string };

export type CompareCell = { value: string; badge: EvidenceBadge; source: string | null; collectedAt: string | null; window: string | null; method: string | null };

export type CompareRow = { iso2: string; name: string; cells: Record<CompareMetric, CompareCell> };

export type CompareMetric = "renda" | "internet" | "atencao" | "video" | "ofertas" | "nota" | "proxima_data" | "moeda" | "idioma" | "fuso";

export const METRIC_LABEL: Record<CompareMetric, string> = {
  renda: "Renda por habitante",
  internet: "Usuários de internet",
  atencao: "Atenção (Wikipédia)",
  video: "Atenção em vídeo (YouTube)",
  ofertas: "Ofertas no radar",
  nota: "Nota média de oportunidade",
  proxima_data: "Próxima data comemorativa",
  moeda: "Moeda",
  idioma: "Idioma",
  fuso: "Fuso horário",
};

export type CountryProfile = { currencies?: string[] | null; languages?: string[] | null; timezones?: string[] | null };

const EMPTY = (badge: EvidenceBadge = "INDISPONÍVEL"): CompareCell => ({ value: "—", badge, source: null, collectedAt: null, window: null, method: null });
const fmtInt = (n: number) => Math.round(n).toLocaleString("pt-BR");

/** Código (BRL, por) → nome em português; código desconhecido fica como está. */
function displayName(code: string, kind?: "language" | "currency"): string {
  if (!kind) return code;
  try { const n = new Intl.DisplayNames(["pt-BR"], { type: kind }).of(code); return n ? `${n} (${code})` : code; } catch { return code; }
}

function latest(signals: CompareSignal[], pred: (s: CompareSignal) => boolean) {
  return signals.filter(pred).sort((a, b) => b.collected_at.localeCompare(a.collected_at))[0] ?? null;
}

export function buildCountryComparison(input: {
  countries: { iso2: string; name: string }[];
  /** Cadastro do país (radar_countries): moeda, idioma e fuso — dado cadastrado, não medido. */
  profiles?: Record<string, CountryProfile | undefined>;
  signals: CompareSignal[];
  offers: RadarOffer[];
  nextDates: Record<string, { date: string; name: string; collectedAt: string } | undefined>;
  youtubeConnected: boolean;
}): CompareRow[] {
  return input.countries.slice(0, MAX_COMPARE).map(({ iso2, name }) => {
    const sig = input.signals.filter((s) => s.country_code === iso2);
    const renda = latest(sig, (s) => s.signal_type === "contexto" && /renda|pib/i.test(s.term));
    const internet = latest(sig, (s) => s.signal_type === "contexto" && /internet/i.test(s.term));
    const interesse = sig.filter((s) => s.signal_type === "interesse");
    const videos = sig.filter((s) => s.signal_type === "video");
    const offers = input.offers.filter((o) => o.countryCode === iso2);
    const scored = offers.filter((o) => o.score != null);
    const next = input.nextDates[iso2];
    const prof = input.profiles?.[iso2];
    const listCell = (v: string[] | null | undefined, max = 3, kind?: "language" | "currency"): CompareCell => v && v.length ? { value: v.slice(0, max).map((x) => displayName(x, kind)).join(", ") + (v.length > max ? ` +${v.length - max}` : ""), badge: "MANUAL", source: "Cadastro de países do NINJA", collectedAt: null, window: null, method: "Lista cadastrada do país" } : EMPTY();

    const fromSignal = (s: CompareSignal | null, render: (s: CompareSignal) => string): CompareCell =>
      s && s.value != null ? { value: render(s), badge: "OBSERVADO", source: s.source_name, collectedAt: s.collected_at, window: s.window_label, method: s.methodology } : EMPTY();

    const sum = (list: CompareSignal[]) => list.reduce((acc, s) => acc + (s.value ?? 0), 0);
    const newest = (list: CompareSignal[]) => list.map((s) => s.collected_at).sort().at(-1) ?? null;

    return {
      iso2, name,
      cells: {
        renda: fromSignal(renda, (s) => `US$ ${fmtInt(s.value!)} /ano`),
        internet: fromSignal(internet, (s) => `${s.value!.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% da população`),
        atencao: interesse.length
          ? { value: `${interesse.length} assunto(s) · ${fmtInt(sum(interesse))} leituras`, badge: "OBSERVADO", source: interesse[0]!.source_name, collectedAt: newest(interesse), window: interesse[0]!.window_label, method: "Soma das visualizações dos assuntos mais lidos coletados para o país." }
          : EMPTY(),
        video: videos.length
          ? { value: `${videos.length} vídeo(s) em alta`, badge: "OBSERVADO", source: videos[0]!.source_name, collectedAt: newest(videos), window: videos[0]!.window_label, method: "Vídeos da lista de mais populares do país." }
          : EMPTY(input.youtubeConnected ? "INDISPONÍVEL" : "AGUARDANDO CONEXÃO"),
        ofertas: offers.length
          ? { value: String(offers.length), badge: offers.every((o) => (o.entryMode ?? "coletado") !== "coletado") ? "MANUAL" : "OBSERVADO", source: "Ofertas do seu projeto", collectedAt: offers.map((o) => o.lastSeenAt).sort().at(-1) ?? null, window: null, method: "Contagem de ofertas registradas para o país." }
          : EMPTY(),
        nota: scored.length
          ? { value: (scored.reduce((a, o) => a + (o.score ?? 0), 0) / scored.length).toFixed(0), badge: "ESTIMADO", source: "Opportunity Score (NINJA)", collectedAt: null, window: null, method: `Média das notas de ${scored.length} oferta(s) com nota calculada.` }
          : EMPTY(),
        proxima_data: next
          ? { value: `${next.name} · ${new Date(`${next.date}T12:00:00Z`).toLocaleDateString("pt-BR")}`, badge: "OBSERVADO", source: "Nager.Date", collectedAt: next.collectedAt, window: "Próximos 90 dias", method: "Feriado nacional oficial." }
          : EMPTY(),
        moeda: listCell(prof?.currencies, 3, "currency"),
        idioma: listCell(prof?.languages, 3, "language"),
        fuso: listCell(prof?.timezones, 2),
      },
    };
  });
}
