/**
 * D8 · Ninja AI — como uma mensagem aparece na tela (puro, sem I/O).
 * O contexto da tela (rota) viaja num campo separado; mensagens antigas que já o gravaram
 * no texto são limpas SÓ na exibição, sem apagar nada do banco.
 */

const CONTEXTO_TELA = /\s*\((?:Tela atual|Tela|Rota atual):\s*[^)\n]{0,200}\)\s*$/i;

/** Remove o "(Tela atual: /rota)" do fim do texto e devolve a rota encontrada. */
export function separarContextoTela(texto: string): { texto: string; rota: string | null } {
  const m = texto.match(/\((?:Tela atual|Tela|Rota atual):\s*([^)\n]{0,200})\)\s*$/i);
  if (!m) return { texto, rota: null };
  return { texto: texto.replace(CONTEXTO_TELA, "").trimEnd(), rota: m[1]!.trim() };
}

/** Rota segura para mandar à IA: só caminho do app, sem domínio nem parâmetros. */
export function rotaSegura(raw: unknown): string | null {
  const s = String(raw ?? "").trim();
  if (!/^\/[A-Za-z0-9/_\-$.]{0,120}$/.test(s)) return null;
  return s;
}

export type TipoAnexo = "imagem" | "arquivo" | "link" | "video";
export type ChipAnexo = { tipo: TipoAnexo; nome: string };

const VIDEO = /(youtube\.com|youtu\.be|tiktok\.com|vimeo\.com|\.mp4\b|\.webm\b|\/reel)/i;

/**
 * Texto da bolha do usuário: tira o conteúdo de arquivos anexados (fica só o chip),
 * a nota de imagens e o contexto da tela; links viram chips também (o texto continua).
 */
export function textoDaBolha(original: string): { texto: string; anexos: ChipAnexo[] } {
  const anexos: ChipAnexo[] = [];
  let texto = separarContextoTela(original).texto;
  // [Arquivo: nome]\nconteúdo... até o próximo [Arquivo: ou o fim
  texto = texto.replace(/\n*\[Arquivo: ([^\]\n]{1,200})\]\n[\s\S]*?(?=\n\n\[Arquivo: |$)/g, (_m, nome: string) => {
    anexos.push({ tipo: "arquivo", nome: nome.trim() });
    return "";
  });
  texto = texto.replace(/\n*\[(\d+) imagem\(ns\) enviada\(s\)[^\]]*\]/g, (_m, n: string) => {
    const qtd = Number(n);
    for (let i = 0; i < qtd && i < 4; i++) anexos.push({ tipo: "imagem", nome: `Imagem ${i + 1}` });
    return "";
  });
  for (const url of texto.match(/https?:\/\/[^\s)]+/g) ?? []) {
    let nome = url;
    try { nome = new URL(url).hostname.replace(/^www\./, ""); } catch { /* fica a URL */ }
    anexos.push({ tipo: VIDEO.test(url) ? "video" : "link", nome });
  }
  return { texto: texto.trim(), anexos };
}

/** Resposta da IA que avalia, recomenda ou supõe: recebe o selo HIPÓTESE DA IA. */
export function eAnalise(texto: string): boolean {
  return /\b(nota\s*\d|avalia|análise|analis|recomendo|sugiro|sugestão|hipótese|provável|provavelmente|acho que|minha opinião|vale testar)/i.test(texto);
}

export type EstadoProvedor = "ok" | "sem_ia" | "desconhecido";

/** Erro devolvido pelo servidor quando nenhum provedor grátis respondeu (sem fila: não existe fila no app). */
export function semIaLivre(mensagem: string): boolean {
  return /nenhuma ia (gratuita )?(respondeu|configurada)|limite ou fora do ar|provedor gratuito/i.test(mensagem);
}

/** Nome legível do provedor que respondeu; desconhecido vira null (a tela mostra "—"). */
export function nomeProvedor(id: unknown): string | null {
  const nomes: Record<string, string> = { groq: "Groq", cloudflare: "Cloudflare", gemini: "Gemini", openrouter: "OpenRouter", mistral: "Mistral" };
  return typeof id === "string" && nomes[id] ? nomes[id]! : null;
}
