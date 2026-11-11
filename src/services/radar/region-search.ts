/**
 * A13c — Procura por estado de outros países e por cidade (Google Ads Keyword Planner, OBSERVADO). Regras puras.
 * Nomes de regiões são fatos geográficos; volume vem só do Google. Sem número = fora do ranking, nunca zero.
 */
import { BR_UFS } from "./state-search";

export type Region = { code: string; nome: string };

const r = (s: string): Region[] => s.split("|").map((p) => { const [code, nome] = p.split(":"); return { code: code!, nome: nome! }; });

export const REGION_SETS: Record<string, { rotulo: string; regioes: Region[] }> = {
  US: { rotulo: "Estados Unidos", regioes: r("AL:Alabama|AK:Alaska|AZ:Arizona|AR:Arkansas|CA:California|CO:Colorado|CT:Connecticut|DE:Delaware|DC:District of Columbia|FL:Florida|GA:Georgia|HI:Hawaii|ID:Idaho|IL:Illinois|IN:Indiana|IA:Iowa|KS:Kansas|KY:Kentucky|LA:Louisiana|ME:Maine|MD:Maryland|MA:Massachusetts|MI:Michigan|MN:Minnesota|MS:Mississippi|MO:Missouri|MT:Montana|NE:Nebraska|NV:Nevada|NH:New Hampshire|NJ:New Jersey|NM:New Mexico|NY:New York|NC:North Carolina|ND:North Dakota|OH:Ohio|OK:Oklahoma|OR:Oregon|PA:Pennsylvania|RI:Rhode Island|SC:South Carolina|SD:South Dakota|TN:Tennessee|TX:Texas|UT:Utah|VT:Vermont|VA:Virginia|WA:Washington|WV:West Virginia|WI:Wisconsin|WY:Wyoming") },
  MX: { rotulo: "México", regioes: r("AGU:Aguascalientes|BCN:Baja California|BCS:Baja California Sur|CAM:Campeche|CHP:Chiapas|CHH:Chihuahua|CMX:Mexico City|COA:Coahuila|COL:Colima|DUR:Durango|GUA:Guanajuato|GRO:Guerrero|HID:Hidalgo|JAL:Jalisco|MEX:State of Mexico|MIC:Michoacan|MOR:Morelos|NAY:Nayarit|NLE:Nuevo Leon|OAX:Oaxaca|PUE:Puebla|QUE:Queretaro|ROO:Quintana Roo|SLP:San Luis Potosi|SIN:Sinaloa|SON:Sonora|TAB:Tabasco|TAM:Tamaulipas|TLA:Tlaxcala|VER:Veracruz|YUC:Yucatan|ZAC:Zacatecas") },
  PT: { rotulo: "Portugal", regioes: r("01:Aveiro|02:Beja|03:Braga|04:Braganca|05:Castelo Branco|06:Coimbra|07:Evora|08:Faro|09:Guarda|10:Leiria|11:Lisbon|12:Portalegre|13:Porto|14:Santarem|15:Setubal|16:Viana do Castelo|17:Vila Real|18:Viseu|20:Azores|30:Madeira") },
};

/** Capital de cada UF — ponto de partida da busca por cidade no Brasil. */
export const BR_CAPITAIS: Record<string, string> = {
  AC: "Rio Branco", AL: "Maceió", AP: "Macapá", AM: "Manaus", BA: "Salvador", CE: "Fortaleza", DF: "Brasília", ES: "Vitória", GO: "Goiânia",
  MA: "São Luís", MT: "Cuiabá", MS: "Campo Grande", MG: "Belo Horizonte", PA: "Belém", PB: "João Pessoa", PR: "Curitiba", PE: "Recife",
  PI: "Teresina", RJ: "Rio de Janeiro", RN: "Natal", RS: "Porto Alegre", RO: "Porto Velho", RR: "Boa Vista", SC: "Florianópolis",
  SP: "São Paulo", SE: "Aracaju", TO: "Palmas",
};

export const MAX_CIDADES = 6;

export const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/^(state of|estado d[eo]|estado de) /, "").replace(/ (district|state|province)$/, "").trim();

type Sug = { geoTargetConstant?: { id?: string | number; name?: string; countryCode?: string; targetType?: string; canonicalName?: string } };
const list = (json: unknown): Sug[] => ((json as { geoTargetConstantSuggestions?: Sug[] } | null)?.geoTargetConstantSuggestions) ?? [];
const CIDADE = new Set(["city", "municipality"]);

/** Região → id do Google. Só aceita alvo do país, que não seja país nem cidade, com nome igual. */
export function matchRegionGeoIds(json: unknown, country: string, regioes: Region[]): Map<string, string> {
  const out = new Map<string, string>(); const sugs = list(json);
  for (const { code, nome } of regioes) {
    const hit = sugs.find(({ geoTargetConstant: g }) => {
      if (!g?.id || g.countryCode !== country) return false;
      const t = (g.targetType ?? "").toLowerCase(); if (t === "country" || CIDADE.has(t)) return false;
      return norm(g.name ?? "") === norm(nome);
    });
    if (hit) out.set(code, String(hit.geoTargetConstant!.id));
  }
  return out;
}

/** Cidade → id do Google. Só cidade/município do país cujo nome bate e cujo nome completo cita o estado escolhido (evita homônimos). */
export function matchCityGeoIds(json: unknown, country: string, estado: string, cidades: string[]): Map<string, string> {
  const out = new Map<string, string>(); const sugs = list(json); const est = norm(estado);
  for (const c of cidades) {
    const hit = sugs.find(({ geoTargetConstant: g }) => {
      if (!g?.id || g.countryCode !== country || !CIDADE.has((g.targetType ?? "").toLowerCase())) return false;
      if (norm(g.name ?? "") !== norm(c)) return false;
      return (g.canonicalName ?? "").split(",").slice(1).some((p) => norm(p) === est);
    });
    if (hit) out.set(c, String(hit.geoTargetConstant!.id));
  }
  return out;
}

/** Lista de cidades digitada: única, limpa, no máximo MAX_CIDADES. */
export function parseCidades(texto: string): { cidades: string[]; erro: string | null } {
  const vistos = new Set<string>(); const cidades: string[] = [];
  for (const s of texto.split(/[\n,;]+/).map((x) => x.trim().replace(/\s+/g, " "))) {
    if (s.length < 2 || s.length > 60 || vistos.has(norm(s))) continue; vistos.add(norm(s)); cidades.push(s);
  }
  if (!cidades.length) return { cidades: [], erro: "Escreva pelo menos uma cidade." };
  if (cidades.length > MAX_CIDADES) return { cidades: cidades.slice(0, MAX_CIDADES), erro: `No máximo ${MAX_CIDADES} cidades por vez.` };
  return { cidades, erro: null };
}

/** Nome do estado usado na busca por cidade (Brasil vem das UFs; demais países de REGION_SETS). */
export function estadoNome(country: string, code: string): string | null {
  if (country === "BR") return BR_UFS.find((u) => u.uf === code)?.nome ?? null;
  return REGION_SETS[country]?.regioes.find((x) => x.code === code)?.nome ?? null;
}
