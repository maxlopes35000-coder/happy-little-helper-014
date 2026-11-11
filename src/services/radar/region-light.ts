/**
 * A13 — Semáforo por região (pure). COR = se vale (verde/amarelo/vermelho/cinza); INTENSIDADE = quanto dado existe (0..1).
 * Regras do Max (ESTIMADO, ajustáveis): verde = ≥2 sinais a favor independentes e nenhum contra forte;
 * vermelho = ≥1 sinal contra forte medido; amarelo = misto, só 1 sinal ou dado com mais de 14 dias; cinza = sem dado (nunca vermelho).
 */
import type { GlobePoint } from "./globe-points";

export type Semaforo = "verde" | "amarelo" | "vermelho" | "cinza";
export type Sinal = { id: string; lado: "favor" | "contra"; forte: boolean; texto: string; fonte: string };

export const SEMAFORO_LIMITES = { saturacaoAnuncios: 60, diasVelho: 14 } as const;
export const SEMAFORO_AVISO = "Semáforo mostra sinais, não garante venda.";
export const SEMAFORO_SIMBOLO: Record<Semaforo, string> = { verde: "▲", amarelo: "●", vermelho: "▼", cinza: "–" };
export const SEMAFORO_HEX: Record<Semaforo, string> = { verde: "#2FBF71", amarelo: "#F2C14E", vermelho: "#FF4D4D", cinza: "#8B93A1" };

export type RegiaoLuz = { iso2: string; nome: string; cor: Semaforo; intensidade: number; sinais: Sinal[]; porque: string[]; idadeMin: number | null; precisao: "país" };

export function decidirSemaforo(sinais: Sinal[], idadeMin: number | null): { cor: Semaforo; porque: string[] } {
  if (!sinais.length) return { cor: "cinza", porque: ["Sem dado nesta região."] };
  const favor = sinais.filter((s) => s.lado === "favor");
  const contraForte = sinais.filter((s) => s.lado === "contra" && s.forte);
  const porque = sinais.map((s) => `${SEMAFORO_SIMBOLO[s.lado === "favor" ? "verde" : "vermelho"]} ${s.texto} (${s.fonte})`);
  if (contraForte.length) return { cor: "vermelho", porque };
  const velho = idadeMin != null && idadeMin > SEMAFORO_LIMITES.diasVelho * 1440;
  if (velho) return { cor: "amarelo", porque: [...porque, `Dado com mais de ${SEMAFORO_LIMITES.diasVelho} dias.`] };
  if (new Set(favor.map((s) => s.fonte)).size >= 2 && favor.length === sinais.length) return { cor: "verde", porque };
  return { cor: "amarelo", porque: [...porque, favor.length < 2 ? "Só 1 sinal a favor." : "Sinais mistos."] };
}

/** Força da evidência 0..1: quantidade de sinais (até 4) × frescor. Sem dado = 0. */
export function intensidade(nSinais: number, idadeMin: number | null): number {
  if (nSinais <= 0) return 0;
  const q = Math.min(1, nSinais / 4);
  const f = idadeMin == null ? 0.35 : idadeMin < 1440 ? 1 : idadeMin < 7 * 1440 ? 0.75 : idadeMin < 14 * 1440 ? 0.55 : 0.35;
  return Math.round((0.35 + 0.65 * q) * f * 100) / 100;
}

function idade(iso: string | null, now: Date): number | null {
  if (!iso) return null; const t = Date.parse(iso); return Number.isNaN(t) ? null : Math.max(0, Math.round((now.getTime() - t) / 60000));
}

/** Converte os pontos reais do Radar em sinais por país. Demo nunca entra. Só camadas que dizem algo sobre "vale ou não". */
export function luzesPorPais(points: GlobePoint[], now: Date): RegiaoLuz[] {
  const by = new Map<string, GlobePoint[]>();
  for (const p of points) if (!p.demo) by.set(p.iso2, [...(by.get(p.iso2) ?? []), p]);
  const out: RegiaoLuz[] = [];
  for (const [iso2, list] of by) {
    const sinais: Sinal[] = [];
    for (const p of list) {
      if (p.layer === "busca" && p.trend === "alta") sinais.push({ id: "procura_sobe", lado: "favor", forte: false, texto: "Procura em alta", fonte: "Busca" });
      if (p.layer === "busca" && p.trend === "baixa") sinais.push({ id: "procura_cai", lado: "contra", forte: true, texto: "Procura caindo", fonte: "Busca" });
      if (p.layer === "ofertas" && p.maxScore != null && p.maxScore >= 65) sinais.push({ id: "oferta_boa", lado: "favor", forte: false, texto: `Oferta com nota ${Math.round(p.maxScore)}`, fonte: "Ofertas" });
      if ((p.layer === "ofertas" || p.layer === "anuncios") && p.count > SEMAFORO_LIMITES.saturacaoAnuncios) sinais.push({ id: "saturado", lado: "contra", forte: true, texto: `Saturação: ${p.count} registros (> ${SEMAFORO_LIMITES.saturacaoAnuncios})`, fonte: p.layer === "ofertas" ? "Ofertas" : "Anúncios" });
      else if (p.layer === "anuncios" && p.count > 0) sinais.push({ id: "anuncios", lado: "favor", forte: false, texto: `${p.count} anúncio(s) ativo(s)`, fonte: "Anúncios" });
      if (p.layer === "vendas" && p.count > 0) sinais.push({ id: "venda", lado: "favor", forte: true, texto: `${p.count} venda(s) sua(s)`, fonte: "Minhas vendas" });
    }
    const ages = list.map((p) => idade(p.lastCollectedAt, now)).filter((m): m is number => m != null);
    const idadeMin = ages.length ? Math.min(...ages) : null;
    const { cor, porque } = decidirSemaforo(sinais, idadeMin);
    out.push({ iso2, nome: list[0]!.name, cor, intensidade: intensidade(sinais.length, idadeMin), sinais, porque, idadeMin, precisao: "país" });
  }
  return out.sort((a, b) => b.intensidade - a.intensidade || a.iso2.localeCompare(b.iso2));
}
