/**
 * Each workspace (module of navigation-registry) has its own color so people recognize what a
 * section does at a glance. Values live as CSS tokens (--section-<id>) in src/styles.css; this file
 * only maps module ids to those tokens plus a short "what this color means" line.
 */
export type SectionColor = { token: string; meaning: string };

export const SECTION_COLORS: Record<string, SectionColor> = {
  turbo: { token: "--section-turbo", meaning: "Escritório de inteligência e operações" },
  overview: { token: "--section-overview", meaning: "Visão geral do negócio" },
  ai: { token: "--section-ai", meaning: "Inteligência e conversa" },
  radar: { token: "--section-radar", meaning: "Mercados e descoberta" },
  offers: { token: "--section-offers", meaning: "Ofertas parceiras e salvas" },
  gateways: { token: "--section-gateways", meaning: "Plataformas onde você vende" },
  "ads-library": { token: "--section-ads-library", meaning: "Referências de anúncios" },
  campaigns: { token: "--section-campaigns", meaning: "Tráfego e campanhas" },
  creator: { token: "--section-creator", meaning: "Criação e edição" },
  factory: { token: "--section-factory", meaning: "Produtos digitais" },
  seo: { token: "--section-seo", meaning: "Sites e busca orgânica" },
  sales: { token: "--section-sales", meaning: "Dinheiro entrando" },
  data: { token: "--section-data", meaning: "Números e relatórios" },
  automation: { token: "--section-automation", meaning: "Rotinas com aprovação" },
  integrations: { token: "--section-integrations", meaning: "Conexões externas" },
  dev: { token: "--section-dev", meaning: "Engenharia e agentes de programação" },
  security: { token: "--section-security", meaning: "Proteção e auditoria" },
  settings: { token: "--section-settings", meaning: "Preferências" },
  help: { token: "--section-help", meaning: "Ajuda e guia" },
};

/** Brand red: used when no section is active (e.g. home or sign-in). */
export const BRAND_SECTION: SectionColor = { token: "--section-ai", meaning: "NINJA PROMAX" };

export function sectionColor(moduleId: string | undefined): SectionColor {
  return (moduleId && SECTION_COLORS[moduleId]) || BRAND_SECTION;
}

/** CSS value to drop into a `--section-color` custom property. */
export function sectionColorVar(moduleId: string | undefined): string {
  return `var(${sectionColor(moduleId).token})`;
}
