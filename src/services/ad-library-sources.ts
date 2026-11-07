// Pure rules for the Ad Library "Conectar fontes da Biblioteca" assistant and
// the "validado" rule (A5). No I/O: the screen passes in real readiness facts.

export type SourceState = "conectada" | "aguardando" | "erro" | "sempre_disponivel";

export type LibrarySource = {
  id: "api_meta" | "captura_assistida" | "minhas_campanhas";
  title: string;
  state: SourceState;
  reason: string;
  covers: string;
  doesNotCover: string;
};

export type SourceFacts = {
  /** Result of the last real server check; undefined = not checked yet. */
  metaLibraryConnected?: boolean | undefined;
  metaLibraryError?: string | undefined;
  metaAppConfigured?: boolean | undefined;
  marketingApiConnected?: boolean | undefined;
};

export function librarySources(f: SourceFacts): LibrarySource[] {
  const apiState: SourceState = f.metaLibraryError ? "erro" : f.metaLibraryConnected === true ? "conectada" : "aguardando";
  return [
    {
      id: "api_meta",
      title: "API oficial da Biblioteca de Anúncios (Meta)",
      state: apiState,
      reason: apiState === "erro" ? `A última tentativa falhou: ${f.metaLibraryError}` : apiState === "conectada" ? "Conferida agora pelo servidor." : f.metaAppConfigured ? "O app da Meta existe; falta o token de acesso da Biblioteca." : "Falta conta de desenvolvedor com identidade confirmada e o token.",
      covers: "Anúncios entregues na União Europeia e no Reino Unido, e anúncios de política e temas sociais de qualquer país.",
      doesNotCover: "Anúncios comerciais do Brasil não vêm por esta API.",
    },
    {
      id: "captura_assistida",
      title: "Captura assistida (Brasil e mundo todo)",
      state: "sempre_disponivel",
      reason: "Você acha o anúncio na Biblioteca pública e traz o link para cá. Entra com o selo MANUAL.",
      covers: "Qualquer país, inclusive anúncios comerciais do Brasil.",
      doesNotCover: "Prints, vídeos e CSV em lote estão planejados.",
    },
    {
      id: "minhas_campanhas",
      title: "Minhas campanhas (Marketing API da Meta)",
      state: f.marketingApiConnected === true ? "conectada" : "aguardando",
      reason: f.marketingApiConnected === true ? "Conta de anúncios conectada." : "Aguardando você conectar sua conta de anúncios.",
      covers: "Seus números reais (gasto, alcance, resultado) como régua de comparação.",
      doesNotCover: "Não mostra números de concorrentes.",
    },
  ];
}

export type ValidatedRule = { minDays: number; minVariations: number; requireRepeat: boolean };
export const DEFAULT_VALIDATED_RULE: ValidatedRule = { minDays: 30, minVariations: 3, requireRepeat: true };

export type AdFacts = { daysLive: number | null; activeVariations: number | null; repeatedElsewhere: boolean | null };
export type ConditionResult = { label: string; met: boolean | null };

/** "Validado" = someone keeps investing, never "profitable". Unknown facts => not validated, shown as unknown. */
export function evaluateValidated(ad: AdFacts, rule: ValidatedRule = DEFAULT_VALIDATED_RULE): { validated: boolean; conditions: ConditionResult[] } {
  const conditions: ConditionResult[] = [
    { label: `No ar há ${rule.minDays} dias ou mais`, met: ad.daysLive == null ? null : ad.daysLive >= rule.minDays },
    { label: `${rule.minVariations} ou mais variações ativas`, met: ad.activeVariations == null ? null : ad.activeVariations >= rule.minVariations },
  ];
  if (rule.requireRepeat) conditions.push({ label: "Anunciante repetiu a oferta em outra data, país ou plataforma", met: ad.repeatedElsewhere });
  return { validated: conditions.every((c) => c.met === true), conditions };
}

/**
 * "Faixa de investimento por dia" (ESTIMADO). Only with observed reach AND a CPM that is
 * OBSERVED (my campaigns) or MANUAL. Formula: reach ÷ days live × CPM ÷ 1000, shown from half to double.
 * Returns null when any input is missing — never a guessed number.
 */
export function estimateDailySpendRange(input: { reach: number | null; daysLive: number | null; cpmCents: number | null }): { lowCents: number; highCents: number; midCents: number } | null {
  const { reach, daysLive, cpmCents } = input;
  if (reach == null || daysLive == null || cpmCents == null || reach <= 0 || daysLive <= 0 || cpmCents <= 0) return null;
  const mid = (reach / daysLive) * cpmCents / 1000;
  return { midCents: Math.round(mid), lowCents: Math.round(mid / 2), highCents: Math.round(mid * 2) };
}

/** Whole days between a start date and now (UTC); null when unknown or in the future. */
export function daysLiveSince(startIso: string | null | undefined, now: Date = new Date()): number | null {
  if (!startIso) return null;
  const t = Date.parse(startIso);
  if (Number.isNaN(t) || t > now.getTime()) return null;
  return Math.floor((now.getTime() - t) / 86_400_000);
}
