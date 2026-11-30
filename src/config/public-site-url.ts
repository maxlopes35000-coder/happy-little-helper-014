/**
 * Centralização segura da URL pública do NINJA PROMAX.
 *
 * Prioridade:
 * 1. Override explícito passado ao helper (ex.: variável de ambiente validada em teste).
 * 2. Servidor: process.env["PUBLIC_SITE_URL"] (quando HTTPS válido).
 * 3. Cliente/build: import.meta.env["VITE_PUBLIC_SITE_URL"] (quando HTTPS válido).
 * 4. Fallback seguro: domínio publicado atual na Lovable.
 *
 * IMPORTANTE: o domínio provisório recomendado (ninjapromaxhq.com) NÃO foi comprado
 * nem aprovado para produção e NUNCA deve ser usado como fallback ou canônico até
 * registro, configuração de DNS e autorização explícita do proprietário.
 */
export const PUBLISHED_FALLBACK_ORIGIN = "https://happy-little-helper-014.lovable.app";

export function normalizeHttpsOrigin(raw?: string | null): string | null {
  const value = raw?.trim();
  if (!value) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:") return null;
    if (!parsed.hostname) return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

/** Resolve a origem pública no navegador ou em código isomórfico (sem depender de process.env). */
export function getClientPublicSiteOrigin(override?: string | null): string {
  const fromOverride = normalizeHttpsOrigin(override);
  if (fromOverride) return fromOverride;
  const viteEnv = (import.meta as { env?: Record<string, string | undefined> }).env?.["VITE_PUBLIC_SITE_URL"];
  const fromVite = normalizeHttpsOrigin(viteEnv);
  if (fromVite) return fromVite;
  return PUBLISHED_FALLBACK_ORIGIN;
}

/** Resolve a origem pública no servidor (lê PUBLIC_SITE_URL com fallback seguro para o domínio publicado atual). */
export function getServerPublicSiteOrigin(override?: string | null): string {
  const fromOverride = normalizeHttpsOrigin(override);
  if (fromOverride) return fromOverride;
  const serverEnv = typeof process !== "undefined" ? process.env["PUBLIC_SITE_URL"] : undefined;
  const fromServer = normalizeHttpsOrigin(serverEnv);
  if (fromServer) return fromServer;
  return getClientPublicSiteOrigin();
}