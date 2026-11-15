// A20 · oferta_calcular — PURE, integer math: cents × basis points (1% = 100 bp), rounded only at the end (half cent up).
export type Addon = { name: string; priceCents: number | null; rateBp: number | null };
export type CalcInput = { frontCents: number | null; bumps: Addon[]; upsell: Addon | null; feePercentBp: number | null; feeFixedCents: number | null; cpaCents: number | null };
export type CalcResult = {
  ok: true; ticketCents: number; netCents: number | null; profitCents: number | null; breakEvenCpaCents: number | null; minRoas: number | null;
  missing: string[]; warnings: string[]; simulations: { label: string; factor: number; ticketCents: number; profitCents: number | null }[];
} | { ok: false; missing: string[] };

const halfUp = (x: number, div: number) => Math.floor((x * 2 + div) / (2 * div)); // x/div rounded half up (x ≥ 0)

/** Parses "27,90", "27.90", "1.234,50" into cents. Returns null when empty, NaN when invalid/negative. */
export function parseMoney(text: string): number | null {
  const t = text.trim().replace(/^R\$\s*/i, "");
  if (!t) return null;
  if (t.startsWith("-")) return Number.NaN;
  const norm = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t;
  if (!/^\d+(\.\d{1,2})?$/.test(norm)) return Number.NaN;
  const [i, d = ""] = norm.split(".");
  return Number(i) * 100 + Number(d.padEnd(2, "0"));
}
/** Parses a percentage ("35", "35,5") into basis points; null empty, NaN invalid. */
export function parsePercent(text: string): number | null {
  const t = text.trim().replace("%", "").replace(",", ".");
  if (!t) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return Number.NaN;
  return Math.round(Number(t) * 100);
}
export const formatCents = (c: number) => `R$ ${(c / 100).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

/** Ticket in units of (cents × 10000) so nothing is rounded before the end. */
function ticketScaled(front: number, addons: Addon[], factor: number) {
  let s = front * 10000;
  for (const a of addons) if (a.priceCents != null && a.rateBp != null) s += a.priceCents * Math.min(10000, Math.round(a.rateBp * factor));
  return s;
}
export function calculateOffer(i: CalcInput): CalcResult {
  const missing: string[] = [];
  if (i.frontCents == null) missing.push("preço do front-end");
  const bad = [i.frontCents, i.feeFixedCents, i.cpaCents, i.feePercentBp, ...i.bumps.flatMap((b) => [b.priceCents, b.rateBp]), i.upsell?.priceCents, i.upsell?.rateBp]
    .some((v) => v != null && (Number.isNaN(v) || v < 0));
  if (bad) return { ok: false, missing: ["valores válidos (sem negativos)"] };
  if (i.frontCents == null) return { ok: false, missing };
  const addons = [...i.bumps, ...(i.upsell ? [i.upsell] : [])];
  const ticketS = ticketScaled(i.frontCents, addons, 1);
  const ticketCents = halfUp(ticketS, 10000);
  const feesKnown = i.feePercentBp != null && i.feeFixedCents != null;
  if (!feesKnown) missing.push("taxas do seu checkout");
  if (i.cpaCents == null) missing.push("CPA alvo");
  const net = (s: number) => feesKnown ? halfUp(s - Math.floor(s * i.feePercentBp! / 10000) - i.feeFixedCents! * 10000 > 0 ? s - Math.floor(s * i.feePercentBp! / 10000) - i.feeFixedCents! * 10000 : 0, 10000) : null;
  const netCents = net(ticketS);
  const profitCents = netCents != null && i.cpaCents != null ? netCents - i.cpaCents : null;
  const warnings: string[] = [];
  for (const b of i.bumps) if ((b.rateBp ?? 0) > 4000) warnings.push(`Taxa do bump "${b.name || "sem nome"}" acima de 40%: confirme, parece alta.`);
  if (i.cpaCents != null && i.frontCents <= i.cpaCents) warnings.push("O front-end só empata ou perde com esse CPA; o lucro depende dos bumps e do upsell.");
  if (i.upsell?.priceCents != null && i.upsell.priceCents > 3 * i.frontCents) warnings.push("Upsell mais caro que 3× o front-end: preço alto para compra por impulso.");
  const simulations = [0.5, 1, 1.5].map((f) => { const s = ticketScaled(i.frontCents!, addons, f); const n = net(s); return { label: `SIMULAÇÃO taxas × ${f * 100}%`, factor: f, ticketCents: halfUp(s, 10000), profitCents: n != null && i.cpaCents != null ? n - i.cpaCents : null }; });
  return { ok: true, ticketCents, netCents, profitCents, breakEvenCpaCents: netCents, minRoas: i.cpaCents ? Math.round((ticketCents / i.cpaCents) * 100) / 100 : null, missing, warnings, simulations };
}
