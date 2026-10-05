export type ShippingRule = {
  id: string; countryCode: string; region?: string | null; postalPrefix?: string | null;
  method: string; minWeightGrams: number; maxWeightGrams?: number | null;
  minOrderCents: number; maxOrderCents?: number | null; currency: string; priceCents: number; active: boolean;
};
export type TaxRule = {
  id: string; countryCode: string; region?: string | null; rateBps?: number | null;
  fixedCents?: number | null; currency?: string | null; minOrderCents: number; maxOrderCents?: number | null;
  validFrom: string; validUntil?: string | null; sourceNote: string; active: boolean;
};
export type FxRate = { id: string; baseCurrency: string; quoteCurrency: string; rate: number; source: string; observedAt: string };

export function resolveShippingRule(rules: readonly ShippingRule[], input: {countryCode:string; region?:string|null; postalCode?:string|null; weightGrams:number; orderCents:number}): ShippingRule | null {
  const postal = input.postalCode?.trim().toUpperCase() ?? "";
  return rules.find(r => r.active && r.countryCode === input.countryCode.toUpperCase()
    && (!r.region || r.region === (input.region ?? ""))
    && (!r.postalPrefix || postal.startsWith(r.postalPrefix.toUpperCase()))
    && input.weightGrams >= r.minWeightGrams && (r.maxWeightGrams == null || input.weightGrams <= r.maxWeightGrams)
    && input.orderCents >= r.minOrderCents && (r.maxOrderCents == null || input.orderCents <= r.maxOrderCents)) ?? null;
}
export function calculateTax(rule: TaxRule | null, orderCents: number): {taxCents:number; source:string; ruleId:string}|null {
  if (!rule || !rule.active || orderCents < rule.minOrderCents || (rule.maxOrderCents != null && orderCents > rule.maxOrderCents)) return null;
  const taxCents = rule.rateBps != null ? Math.floor(orderCents * rule.rateBps / 10000) : (rule.fixedCents ?? 0);
  return {taxCents, source:rule.sourceNote, ruleId:rule.id};
}
export function resolveFxRate(rates: readonly FxRate[], baseCurrency:string, quoteCurrency:string, now=new Date()): FxRate|null {
  if (baseCurrency === quoteCurrency) return {id:"same-currency",baseCurrency,quoteCurrency,rate:1,source:"same_currency",observedAt:now.toISOString()};
  return rates.filter(r => r.baseCurrency === baseCurrency && r.quoteCurrency === quoteCurrency && r.rate > 0 && r.source.trim())
    .sort((a,b)=>Date.parse(b.observedAt)-Date.parse(a.observedAt))[0] ?? null;
}
