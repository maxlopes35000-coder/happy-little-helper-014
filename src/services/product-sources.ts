// Product Factory source catalog (pure). Every source states HOW it is read and whether
// automated collection is allowed. A source is never a license: rights are recorded per
// candidate in product_rights_evidence.

export type SourceId =
  | "manual"
  | "url_manual"
  | "radar_ofertas"
  | "radar_sinais"
  | "google_ads"
  | "oportunidades_renda"
  | "drive_de_pobre"
  | "ia_hipotese";

export type CollectionMode = "automatica" | "manual" | "bloqueada";

export type ProductSource = {
  id: SourceId;
  name: string;
  method: string;
  mode: CollectionMode;
  /** What this source can prove. */
  proves: string;
  /** What it never proves. */
  limits: string;
  baseUrl?: string;
  investigation?: SourceInvestigation;
};

export type SourceInvestigation = {
  checkedAt: string; // ISO
  method: string;
  findings: string[];
  decision: string;
};

export const DRIVE_DE_POBRE_INVESTIGATION: SourceInvestigation = {
  checkedAt: "2026-11-04T23:23:00Z",
  method: "Leitura direta (HTTP GET, sem login) da página inicial, /termos, /robots.txt e /sitemap.xml a partir do servidor do app.",
  findings: [
    "Página inicial e /termos responderam HTTP 403 com a tela “Só um instante… Estamos confirmando que você é uma pessoa” (verificação anti-robô).",
    "robots.txt permite “/”, mas proíbe /api/, /download/, /stream/, /entrar, /registrar, /conta, /admin e /desafio.",
    "sitemap.xml é público (1.242 sub-mapas); o primeiro lista 122 endereços com categoria (livros, outros-cursos, idiomas, tecnologia-e-programacao, militares, medicina-e-saude, enem-e-vestibulares) e um código opaco — sem título, autor, preço ou licença.",
    "Não há API pública documentada nem licença de revenda publicada que pudesse ser lida sem passar pela verificação anti-robô.",
  ],
  decision:
    "Coleta automática BLOQUEADA: passar pela verificação anti-robô seria contornar uma proteção técnica. Fica só a importação manual de um endereço, sempre como “Direitos desconhecidos” (referência e análise, sem venda). Para vender algo parecido, crie um produto original na Fábrica.",
};

export const PRODUCT_SOURCES: ProductSource[] = [
  { id: "radar_ofertas", name: "Radar de Ofertas", method: "Leitura das ofertas já salvas no seu Radar (importadas por você).", mode: "automatica", proves: "Que a oferta foi vista e quando.", limits: "Não traz preço nem vendas." },
  { id: "radar_sinais", name: "Sinais de demanda do Radar", method: "Leitura dos sinais oficiais coletados (Google Trends, Google Ads, YouTube, Wikipédia).", mode: "automatica", proves: "Interesse de busca/visualização por país e data.", limits: "Interesse não é venda." },
  { id: "google_ads", name: "Planejador do Google Ads", method: "Consulta ao vivo pela conexão Google Ads (somente leitura, sem gasto).", mode: "automatica", proves: "Buscas por mês, tendência, concorrência e faixa de lance.", limits: "Lance estimado pelo Google não é o custo real por clique." },
  { id: "oportunidades_renda", name: "Oportunidades de renda", method: "Leitura das oportunidades que você cadastrou.", mode: "automatica", proves: "O que você registrou e a avaliação antifraude.", limits: "Depende do que você preencheu." },
  { id: "url_manual", name: "Endereço colado por você", method: "Você cola o endereço e preenche o que viu na página.", mode: "manual", proves: "O que você viu na página, na data do cadastro.", limits: "O app não confirma o conteúdo da página." },
  { id: "manual", name: "Cadastro manual", method: "Você preenche os dados.", mode: "manual", proves: "Só o que você informou.", limits: "Sem fonte externa." },
  { id: "ia_hipotese", name: "Ideia da IA", method: "Sugestão gerada pela IA a partir dos sinais acima.", mode: "manual", proves: "Nada: é uma hipótese para investigar.", limits: "Sem preço, sem vendas, sem fonte." },
  {
    id: "drive_de_pobre",
    name: "Drive de Pobre",
    baseUrl: "https://drivedepobre.com/",
    method: "Somente importação manual de endereço (coleta automática bloqueada pela própria fonte).",
    mode: "bloqueada",
    proves: "Que um item com aquele endereço existia na data em que você colou.",
    limits: "Não prova autoria nem licença. Disponível de graça ≠ autorizado para revenda.",
    investigation: DRIVE_DE_POBRE_INVESTIGATION,
  },
];

export function sourceById(id: string): ProductSource | undefined {
  return PRODUCT_SOURCES.find((s) => s.id === id);
}

/** Picks the catalog source for a pasted URL (manual import). */
export function sourceForUrl(url: string): SourceId {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    if (host === "drivedepobre.com" || host.endsWith(".drivedepobre.com")) return "drive_de_pobre";
  } catch {
    /* invalid URL handled by validation */
  }
  return "url_manual";
}

/** Sources whose items can never be pre-classified above "unknown". */
export function forcedUnknownRights(source: SourceId): boolean {
  return source === "drive_de_pobre" || source === "url_manual" || source === "ia_hipotese";
}

/** Same normalization as public.product_dedupe_key (keep in sync). */
export function dedupeKey(title: string, url?: string | null): string {
  const t = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9à-ÿ]+/g, " ")
    .trim();
  const u = url
    ? url
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\/(www\.)?/, "")
        .replace(/[?#].*$|\/+$/, "")
    : "";
  return `${t}|${u}`;
}
