// PROMAX AI Factory — Fases F (motores próprios) e G (integração). Regras puras.
// Regra do dono: nunca usar créditos de IA da Lovable; só motores gratuitos configurados.
import type { BriefFields } from "./promax-factory";

export type EngineState = "pronto" | "sem chave" | "desligado";
export type FactoryEngine = { id: string; label: string; provider: string; state: EngineState; note: string };

export function factoryEngines(c: { groq: boolean; cloudflare: boolean }): FactoryEngine[] {
  return [
    { id: "texto", label: "Texto e roteiros", provider: "Groq / Cloudflare", state: c.groq || c.cloudflare ? "pronto" : "sem chave", note: "Grátis, com fila automática entre os dois." },
    { id: "imagem", label: "Imagens", provider: "Cloudflare (flux-1-schnell)", state: c.cloudflare ? "pronto" : "sem chave", note: "Grátis, uma imagem por clique." },
    { id: "transcricao", label: "Legendas (transcrição)", provider: "Groq Whisper", state: c.groq ? "pronto" : "sem chave", note: "Grátis." },
    { id: "edicao", label: "Remover fundo / melhorar foto", provider: "—", state: "desligado", note: "Sem IA grátis para isso." },
    { id: "narracao", label: "Narração por IA", provider: "—", state: "desligado", note: "Sem voz grátis em português." },
    { id: "video", label: "Vídeo por IA", provider: "—", state: "desligado", note: "Sem IA grátis de vídeo; créditos da Lovable são proibidos." },
  ];
}

/** Uso real dos últimos 30 dias, a partir das linhas salvas (nunca estimado). */
export function usageSummary(runs: { created_at: string; mode: string }[], now = new Date()) {
  const since = now.getTime() - 30 * 86_400_000;
  const recent = runs.filter((r) => Date.parse(r.created_at) >= since);
  const byMode: Record<string, number> = {};
  for (const r of recent) byMode[r.mode] = (byMode[r.mode] ?? 0) + 1;
  return { total: recent.length, byMode, cost: "R$ 0 (só motores grátis)" };
}

export type FactoryLink = { to: "/radar" | "/demand-finder" | "/fabrica" | "/criar-campanha" | "/meus-sites" | "/origem-vendas" | "/creator"; label: string; why: string };

/** Ligações do brief com os outros módulos. Só abre telas; nunca cria campanha, venda ou gasto. */
export function factoryLinks(brief: BriefFields | null): FactoryLink[] {
  const pais = brief?.pais_idioma?.trim();
  const produto = brief?.produto?.trim();
  return [
    { to: "/radar", label: "Radar de Mercado", why: pais ? `Ver sinais reais do país do brief (${pais.slice(0, 40)}).` : "Escolher país com sinais reais antes de produzir." },
    { to: "/demand-finder", label: "Demand Finder", why: produto ? `Conferir procura real por "${produto.slice(0, 40)}".` : "Conferir procura real pelo tema." },
    { to: "/fabrica", label: "Fábrica de Produtos", why: "Ligar o criativo a um produto com direitos confirmados." },
    { to: "/criar-campanha", label: "Campanhas", why: "Usar as imagens num rascunho de campanha (nada é enviado sem conta conectada)." },
    { to: "/meus-sites", label: "Sites", why: "Usar as imagens na página de venda." },
    { to: "/origem-vendas", label: "Vendas", why: "Ver de onde vieram vendas reais depois de publicar." },
  ];
}
