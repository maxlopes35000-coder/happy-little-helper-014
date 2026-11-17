/** D3 · registro de marcas. Sem logos de terceiros embutidos: só sigla + cor oficial aproximada (licença: nenhuma necessária). */
export type Marca = { nome: string; sigla: string; cor: string; texto: string };
export const MARCAS: Record<string, Marca> = {
  tiktok: { nome: "TikTok", sigla: "TT", cor: "#111111", texto: "#25F4EE" },
  meta: { nome: "Meta", sigla: "M", cor: "#0866FF", texto: "#ffffff" },
  instagram: { nome: "Instagram", sigla: "IG", cor: "#E1306C", texto: "#ffffff" },
  google: { nome: "Google", sigla: "G", cor: "#ffffff", texto: "#1a73e8" },
  youtube: { nome: "YouTube", sigla: "YT", cor: "#FF0000", texto: "#ffffff" },
  stripe: { nome: "Stripe", sigla: "S", cor: "#635BFF", texto: "#ffffff" },
  hotmart: { nome: "Hotmart", sigla: "H", cor: "#F04E23", texto: "#ffffff" },
  kiwify: { nome: "Kiwify", sigla: "K", cor: "#00C16A", texto: "#05170d" },
  github: { nome: "GitHub", sigla: "GH", cor: "#24292F", texto: "#ffffff" },
  amazon: { nome: "Amazon", sigla: "A", cor: "#FF9900", texto: "#111111" },
  shopee: { nome: "Shopee", sigla: "SH", cor: "#EE4D2D", texto: "#ffffff" },
  groq: { nome: "Groq", sigla: "GQ", cor: "#F55036", texto: "#ffffff" },
  cloudflare: { nome: "Cloudflare", sigla: "CF", cor: "#F38020", texto: "#111111" },
  gemini: { nome: "Gemini", sigla: "GE", cor: "#1A73E8", texto: "#ffffff" },
  openrouter: { nome: "OpenRouter", sigla: "OR", cor: "#6467F2", texto: "#ffffff" },
  mercadolivre: { nome: "Mercado Livre", sigla: "ML", cor: "#FFE600", texto: "#2D3277" },
};
export function marca(id: string): Marca {
  const k = id.toLowerCase().replace(/[^a-z]/g, "");
  return MARCAS[k] ?? { nome: id, sigla: id.slice(0, 2).toUpperCase(), cor: "#334155", texto: "#e2e8f0" };
}
