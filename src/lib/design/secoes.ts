/** D3: converte o módulo/rota atual numa das 9 seções visuais (data-secao). Puro e testado. */
export type Secao = "visao" | "campanhas" | "oferta" | "radar" | "integracoes" | "sites" | "ninja" | "sistema" | "config";

export const SECOES: readonly Secao[] = ["visao", "campanhas", "oferta", "radar", "integracoes", "sites", "ninja", "sistema", "config"];

const POR_MODULO: Record<string, Secao> = {
  overview: "visao", data: "visao", help: "visao",
  campaigns: "campanhas", automation: "campanhas", creator: "campanhas",
  offers: "oferta", factory: "oferta", sales: "oferta", gateways: "oferta",
  radar: "radar", "ads-library": "radar",
  integrations: "integracoes",
  seo: "sites",
  ai: "ninja",
  security: "sistema",
  settings: "config",
};

/** Rotas de sistema que não têm módulo próprio no menu. */
const POR_PREFIXO: Array<[string, Secao]> = [
  ["/infraestrutura", "sistema"], ["/vpn-ninja", "sistema"], ["/caixa-ninja", "sistema"], ["/diagnostico", "sistema"],
  ["/teste-microfone", "sistema"], ["/settings", "config"], ["/meus-sites", "sites"], ["/sazonalidade", "oferta"],
  ["/minhas-ofertas", "oferta"], ["/oferta/", "oferta"], ["/entregavel/", "oferta"], ["/ninja-produtora", "oferta"],
  ["/criativos-teste/", "campanhas"], ["/criar-campanha", "campanhas"], ["/media-amplifier", "campanhas"],
];

export function secaoDe(pathname: string, moduleId?: string): Secao {
  for (const [prefixo, secao] of POR_PREFIXO) if (pathname === prefixo || pathname.startsWith(prefixo.endsWith("/") ? prefixo : `${prefixo}/`) || pathname === prefixo.replace(/\/$/, "")) return secao;
  return (moduleId && POR_MODULO[moduleId]) || "visao";
}
