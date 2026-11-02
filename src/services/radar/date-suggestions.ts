/**
 * Datas por país — sugestão de produto de ticket baixo para cada data (pure).
 * The suggestion is ESTIMADO and always carries its rule: the window is counted only from the date itself,
 * and attention is the number of real observed signals for the country (never a made-up demand number).
 */
import { daysUntil } from "./globe-points";

export type DateSource = "nager" | "meu";
export type RadarDateItem = { id: string; date: string; name: string; countryCode: string; source: DateSource };

export type WindowKind = "planejar" | "ideal" | "curta" | "tarde";

export type DateSuggestion = {
  item: RadarDateItem;
  daysLeft: number;
  window: WindowKind;
  headline: string;
  rule: string;
  attentionSignals: number;
};

export const IDEAL_MIN_DAYS = 30;
export const IDEAL_MAX_DAYS = 45;

export function windowFor(daysLeft: number): WindowKind {
  if (daysLeft > IDEAL_MAX_DAYS) return "planejar";
  if (daysLeft >= IDEAL_MIN_DAYS) return "ideal";
  if (daysLeft >= 7) return "curta";
  return "tarde";
}

const HEADLINE: Record<WindowKind, string> = {
  planejar: "Anote e planeje: ainda é cedo para lançar.",
  ideal: "Janela ideal: prepare agora uma oferta de ticket baixo para esta data.",
  curta: "Janela curta: só vale reaproveitar uma oferta que já esteja pronta.",
  tarde: "Tarde para preparar algo novo para esta data.",
};

export const SUGGESTION_RULE = `Regra: a melhor janela para preparar uma oferta de ticket baixo é de ${IDEAL_MIN_DAYS} a ${IDEAL_MAX_DAYS} dias antes da data. Menos de 7 dias = tarde. "Atenção" é a contagem de sinais reais (Wikipédia e YouTube) já coletados para o país. É uma estimativa, não promessa de venda.`;

export function buildDateSuggestions(input: { dates: RadarDateItem[]; attentionByCountry: Record<string, number>; now: Date; horizonDays?: number }): DateSuggestion[] {
  const horizon = input.horizonDays ?? 90;
  return input.dates
    .map((item) => ({ item, daysLeft: daysUntil(item.date, input.now) }))
    .filter((d) => d.daysLeft >= 0 && d.daysLeft <= horizon)
    .sort((a, b) => a.daysLeft - b.daysLeft || a.item.name.localeCompare(b.item.name))
    .map(({ item, daysLeft }) => {
      const window = windowFor(daysLeft);
      return {
        item, daysLeft, window,
        headline: HEADLINE[window],
        rule: `Faltam ${daysLeft} dia(s). ${SUGGESTION_RULE}`,
        attentionSignals: input.attentionByCountry[item.countryCode] ?? 0,
      };
    });
}
