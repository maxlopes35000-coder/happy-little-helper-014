/**
 * A13b — Procura por estado do Brasil (Google Ads Keyword Planner, OBSERVADO). Regras puras:
 * casar a sugestão de geoTargetConstants com cada UF e montar o ranking/brilho. Estado sem número fica fora, nunca zero.
 */
export const BR_UFS: ReadonlyArray<{ uf: string; nome: string }> = [
  { uf: "AC", nome: "Acre" }, { uf: "AL", nome: "Alagoas" }, { uf: "AP", nome: "Amapá" }, { uf: "AM", nome: "Amazonas" },
  { uf: "BA", nome: "Bahia" }, { uf: "CE", nome: "Ceará" }, { uf: "DF", nome: "Distrito Federal" }, { uf: "ES", nome: "Espírito Santo" },
  { uf: "GO", nome: "Goiás" }, { uf: "MA", nome: "Maranhão" }, { uf: "MT", nome: "Mato Grosso" }, { uf: "MS", nome: "Mato Grosso do Sul" },
  { uf: "MG", nome: "Minas Gerais" }, { uf: "PA", nome: "Pará" }, { uf: "PB", nome: "Paraíba" }, { uf: "PR", nome: "Paraná" },
  { uf: "PE", nome: "Pernambuco" }, { uf: "PI", nome: "Piauí" }, { uf: "RJ", nome: "Rio de Janeiro" }, { uf: "RN", nome: "Rio Grande do Norte" },
  { uf: "RS", nome: "Rio Grande do Sul" }, { uf: "RO", nome: "Rondônia" }, { uf: "RR", nome: "Roraima" }, { uf: "SC", nome: "Santa Catarina" },
  { uf: "SP", nome: "São Paulo" }, { uf: "SE", nome: "Sergipe" }, { uf: "TO", nome: "Tocantins" },
];

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/^state of /, "").replace(/^estado d[eo] /, "").trim();

type Suggestion = { searchTerm?: string; geoTargetConstant?: { id?: string | number; name?: string; countryCode?: string; targetType?: string } };

/** UF → id do geoTargetConstant do Google. Só aceita alvo do Brasil que não seja país nem cidade, com nome igual ao da UF. */
export function matchStateGeoIds(json: unknown): Map<string, string> {
  const list = ((json as { geoTargetConstantSuggestions?: Suggestion[] } | null)?.geoTargetConstantSuggestions) ?? [];
  const out = new Map<string, string>();
  for (const { uf, nome } of BR_UFS) {
    const alvo = norm(nome);
    const hit = list.find((s) => { const g = s.geoTargetConstant; if (!g?.id || g.countryCode !== "BR") return false;
      const t = (g.targetType ?? "").toLowerCase(); if (t === "country" || t === "city" || t === "municipality") return false;
      return norm(g.name ?? "") === alvo; });
    if (hit) out.set(uf, String(hit.geoTargetConstant!.id));
  }
  return out;
}

export type StateVolume = { uf: string; nome: string; volume: number | null };
export type StateRank = { uf: string; nome: string; volume: number; intensidade: number; posicao: number };

/** Ranking por procura mensal. Estado sem número sai do ranking (lista em `semDado`); brilho = volume / maior volume. */
export function rankStates(rows: StateVolume[]): { ranking: StateRank[]; semDado: string[] } {
  const com = rows.filter((r): r is StateVolume & { volume: number } => typeof r.volume === "number" && Number.isFinite(r.volume) && r.volume >= 0);
  const max = Math.max(0, ...com.map((r) => r.volume));
  const ranking = [...com].sort((a, b) => b.volume - a.volume || a.uf.localeCompare(b.uf))
    .map((r, i) => ({ uf: r.uf, nome: r.nome, volume: r.volume, intensidade: max > 0 ? r.volume / max : 0, posicao: i + 1 }));
  return { ranking, semDado: rows.filter((r) => !com.includes(r as never)).map((r) => r.uf) };
}
