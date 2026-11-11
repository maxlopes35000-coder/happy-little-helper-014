/**
 * A14 — one bar per real item on the globe (offer or market signal), never one colour per country.
 * Colour = the item's own evaluation; height = score (offer) or signal volume; position = spread around the country centre.
 * Pure: the globe and the filter panel only read what this module returns. No row, no bar.
 */
import type { GlobePoint, RadarOffer } from "./globe-points";

/** Saved product row (radar_products, MANUAL or OBSERVED). sales_signal is the platform's own number, never invented. */
export type ProdutoSalvo = { id: string; title: string; product_kind: "info" | "fisico"; country_code: string; sales_signal: number | null; origin: string; updated_at: string };

export type Avaliacao = "verde" | "amarelo" | "vermelho" | "prata";
export type TipoBarra = "oferta" | "sinal" | "data";
export type Categoria = "digital" | "fisico";

export type Barra = {
  id: string; iso2: string; pais: string; lat: number; lng: number;
  tipo: TipoBarra; categoria: Categoria | null; avaliacao: Avaliacao;
  altura: number; rotulo: string; frescorMin: number | null;
};

export const AVALIACAO_HEX: Record<Avaliacao, string> = { verde: "#2FBF71", amarelo: "#F2C14E", vermelho: "#FF4D4D", prata: "#C9CED6" };
export const AVALIACAO_TEXTO: Record<Avaliacao, string> = { verde: "Dando bom", amarelo: "Atenção", vermelho: "Caindo", prata: "Sem avaliação" };

/** Digital = infoproduto, curso, e-book, SaaS/micro app, assinatura, low ticket digital. Everything else = physical (afiliado/dropshipping). */
export function categoriaOferta(offerType: string): Categoria {
  return /info|digital|curso|ebook|e-book|mentoria|assinatura|course|saas|app|software|template|low.?ticket/i.test(offerType) ? "digital" : "fisico";
}

/** Offer evaluation: falling → vermelho; score ≥70 and not falling → verde; any score/trend → amarelo; nothing measured → prata. */
export function avaliarOferta(o: Pick<RadarOffer, "score" | "trend">): Avaliacao {
  if (o.trend === "baixa") return "vermelho";
  if (o.score != null && o.score >= 70) return "verde";
  if (o.score != null || o.trend === "alta" || o.trend === "estavel") return o.trend === "alta" && o.score == null ? "verde" : "amarelo";
  return "prata";
}

export function avaliarSinal(p: Pick<GlobePoint, "color" | "trend">): Avaliacao {
  if (p.color === "ambar") return "amarelo";
  if (p.trend === "alta") return "verde";
  if (p.trend === "baixa") return "vermelho";
  return "prata";
}

/** Golden-angle spiral around the centre: item 0 sits on the centre, the rest spread ~0.7° apart. Deterministic. */
export function espalhar(lat: number, lng: number, i: number): [number, number] {
  if (i === 0) return [lat, lng];
  const r = 0.7 * Math.sqrt(i), a = i * 2.39996323;
  const la = Math.max(-85, Math.min(85, lat + r * Math.sin(a)));
  return [la, lng + (r * Math.cos(a)) / Math.max(0.2, Math.cos((la * Math.PI) / 180))];
}

const minutos = (iso: string | null, now: Date) => { if (!iso) return null; const t = Date.parse(iso); return Number.isNaN(t) ? null : Math.max(0, Math.round((now.getTime() - t) / 60000)); };

export function construirBarras(input: { points: GlobePoint[]; offers: RadarOffer[]; produtos?: ProdutoSalvo[]; countries: { iso2: string; name_pt: string; lat: number; lng: number }[]; now: Date }): Barra[] {
  const byIso = new Map(input.countries.map((c) => [c.iso2, c]));
  const out: Barra[] = [];
  for (const p of input.points) {
    if (p.layer === "ofertas") continue; // offers come one by one below
    out.push({ id: `s:${p.key}`, iso2: p.iso2, pais: p.name, lat: p.lat, lng: p.lng, tipo: p.layer === "datas" ? "data" : "sinal", categoria: null,
      avaliacao: avaliarSinal(p), altura: Math.max(0.15, Math.min(1, p.size)), rotulo: `${p.label} · ${p.layer}`, frescorMin: minutos(p.lastCollectedAt, input.now) });
  }
  for (const o of input.offers) {
    const iso = o.countryCode?.toUpperCase(); const c = iso ? byIso.get(iso) : undefined; if (!iso || !c) continue;
    out.push({ id: `o:${o.id}`, iso2: iso, pais: c.name_pt, lat: c.lat, lng: c.lng, tipo: "oferta", categoria: categoriaOferta(o.offerType), avaliacao: avaliarOferta(o),
      altura: o.score != null ? Math.max(0.15, Math.min(1, o.score / 100)) : 0.2, rotulo: o.name, frescorMin: minutos(o.lastSeenAt, input.now) });
  }
  const maxVenda = Math.max(0, ...(input.produtos ?? []).map((p) => p.sales_signal ?? 0));
  for (const p of input.produtos ?? []) {
    const iso = p.country_code?.toUpperCase(); const c = iso ? byIso.get(iso) : undefined; if (!iso || !c) continue;
    const temSinal = p.sales_signal != null && maxVenda > 0;
    out.push({ id: `p:${p.id}`, iso2: iso, pais: c.name_pt, lat: c.lat, lng: c.lng, tipo: "oferta", categoria: p.product_kind === "info" ? "digital" : "fisico",
      avaliacao: temSinal ? (p.sales_signal! / maxVenda >= 0.5 ? "verde" : "amarelo") : "prata",
      altura: temSinal ? Math.max(0.15, p.sales_signal! / maxVenda) : 0.2, rotulo: `${p.title} · ${p.origin}`, frescorMin: minutos(p.updated_at, input.now) });
  }
  const idx = new Map<string, number>();
  return out.map((b) => { const i = idx.get(b.iso2) ?? 0; idx.set(b.iso2, i + 1); const [lat, lng] = espalhar(b.lat, b.lng, i); return { ...b, lat, lng }; });
}

export type FiltroBarras = {
  digital: boolean; fisico: boolean; sinais: boolean; datas: boolean;
  avaliacoes: Avaliacao[]; frescoMaxHoras: number | null; alturaMin: number; pais: string;
};
export const FILTRO_PADRAO: FiltroBarras = { digital: true, fisico: true, sinais: true, datas: true, avaliacoes: ["verde", "amarelo", "vermelho", "prata"], frescoMaxHoras: null, alturaMin: 0, pais: "" };

/** Both product switches off = clean globe (only country names/borders), as the owner asked. */
export function filtrarBarras(barras: Barra[], f: FiltroBarras): Barra[] {
  if (!f.digital && !f.fisico) return [];
  const q = f.pais.trim().toLowerCase();
  return barras.filter((b) => {
    if (b.tipo === "oferta" && !(b.categoria === "digital" ? f.digital : f.fisico)) return false;
    if (b.tipo === "sinal" && !f.sinais) return false;
    if (b.tipo === "data" && !f.datas) return false;
    if (!f.avaliacoes.includes(b.avaliacao)) return false;
    if (b.altura < f.alturaMin) return false;
    if (f.frescoMaxHoras != null && (b.frescorMin == null || b.frescorMin > f.frescoMaxHoras * 60)) return false;
    if (q && !`${b.iso2} ${b.pais}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

export function contarPorAvaliacao(barras: Barra[]): Record<Avaliacao, number> {
  const c: Record<Avaliacao, number> = { verde: 0, amarelo: 0, vermelho: 0, prata: 0 };
  for (const b of barras) c[b.avaliacao]++;
  return c;
}

/** Heat of search (A14 etapa 3): only the "busca" layer, strength relative to the strongest country. Shows how much people search, never whether it is good. */
export type Calor = { iso2: string; lat: number; lng: number; forca: number; buscas: number };
export function calorDeProcura(points: GlobePoint[]): Calor[] {
  const busca = points.filter((p) => p.layer === "busca" && !p.demo && p.count > 0);
  const max = Math.max(0, ...busca.map((p) => p.count));
  return max ? busca.map((p) => ({ iso2: p.iso2, lat: p.lat, lng: p.lng, forca: p.count / max, buscas: p.count })) : [];
}
