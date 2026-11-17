/** Pure: which 3D environment each section gets and how the camera follows scroll. */
export type EnvKind = "hangar" | "tunel" | "pilares" | "grade" | "forja" | "orbita" | "cofre";
export interface SectionEnv { kind: EnvKind; blades: number; turbines: number; }
const GROUPS: Record<Exclude<EnvKind, "hangar">, string[]> = {
  grade: ["radar", "global-intelligence", "globo", "demanda", "em-alta", "cacador", "fontes", "palavras-chave", "sazonalidade", "origem", "trip-angle", "ads-library"],
  forja: ["fabrica", "factory", "creator", "produtora", "ninja-produtora", "editor", "criar", "modelar", "produtos", "biblioteca", "sites", "seo", "seo-auto"],
  tunel: ["conversa-ia", "conversa", "promax", "ai", "cerebro", "zypher", "recomendacoes", "capacidades", "teste-microfone"],
  pilares: ["vendas", "sales", "crm", "clientes", "funis", "funil", "afiliados", "checkout", "pedidos", "ofertas", "offers", "minhas-ofertas", "campaigns", "orcamento", "organica", "publicacao-gratuita", "postador-automatico", "assinaturas", "lucro", "viabilidade", "renda"],
  orbita: ["overview", "visao", "hoje", "resumo", "dados", "data", "relatorios", "experimentos", "laboratorio", "rastreamento", "atividade", "historico", "alertas", "notificacoes", "automacoes", "automation", "fila", "caixa-ninja"],
  cofre: ["security", "seguranca", "auditoria", "permissoes", "membros", "registros", "infraestrutura", "saude", "diagnosticos", "vpn-ninja", "api", "gateways", "conectores", "integrations", "contas", "conta", "controle", "legal"],
};
const MAP: Record<string, EnvKind> = Object.fromEntries(Object.entries(GROUPS).flatMap(([k, ids]) => ids.map(id => [id, k as EnvKind])));
export function sectionEnv(moduleId?: string): SectionEnv {
  const kind = (moduleId && MAP[moduleId]) || "hangar";
  const blades = kind === "forja" ? 14 : kind === "tunel" ? 10 : kind === "cofre" ? 8 : 12;
  const turbines = kind === "hangar" ? 4 : kind === "grade" || kind === "cofre" ? 2 : kind === "orbita" ? 5 : 3;
  return { kind, blades, turbines };
}
/** Camera path: starts wide, dollies in and orbits ~35° as the page scrolls. */
export function scrollCamera(progress: number) {
  const p = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));
  const angle = p * 0.6;
  return { orbit: angle, height: 0.7 + p * 1.4, zoom: 1 - p * 0.28 };
}
