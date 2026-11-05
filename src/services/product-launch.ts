// Launch Builder (pure): offer content model, claim checks and the sale-approval gate.
// The approveBuildForSale server function recomputes this gate; the database refuses
// 'aprovado_venda' from a user session.
import { calculateMargin } from "./ninja-viability";
import { evaluateRights, type RightsEvidence } from "./product-rights";
import { OVERPROMISE_RE, type ProductDoc } from "./product-doc";

export type OfferBenefit = { text: string; chapter: number | null };
export type Offer = {
  name: string;
  subtitle: string;
  positioning: string;
  valueProp: string;
  description: string;
  audience: string;
  benefits: OfferBenefit[];
  priceNote: string;
  bonuses: string[];
  faq: { q: string; a: string }[];
  salesPage: string;
  adTexts: string[];
  videoScripts: string[];
  emails: { subject: string; body: string }[];
  affiliateKit: string;
};

export const EMPTY_OFFER: Offer = { name: "", subtitle: "", positioning: "", valueProp: "", description: "", audience: "", benefits: [], priceNote: "", bonuses: [], faq: [], salesPage: "", adTexts: [], videoScripts: [], emails: [], affiliateKit: "" };

const s = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const a = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

export function normalizeOffer(raw: unknown): Offer {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    name: s(r.name, 120), subtitle: s(r.subtitle, 200), positioning: s(r.positioning, 600), valueProp: s(r.valueProp, 600),
    description: s(r.description, 4000), audience: s(r.audience, 600),
    benefits: a<Record<string, unknown>>(r.benefits).slice(0, 15).map((b) => ({ text: s(b.text, 300), chapter: typeof b.chapter === "number" ? Math.floor(b.chapter) : null })).filter((b) => b.text),
    priceNote: s(r.priceNote, 600),
    bonuses: a<unknown>(r.bonuses).slice(0, 10).map((x) => s(x, 300)).filter(Boolean),
    faq: a<Record<string, unknown>>(r.faq).slice(0, 20).map((f) => ({ q: s(f.q, 300), a: s(f.a, 1500) })).filter((f) => f.q && f.a),
    salesPage: s(r.salesPage, 20000),
    adTexts: a<unknown>(r.adTexts).slice(0, 10).map((x) => s(x, 600)).filter(Boolean),
    videoScripts: a<unknown>(r.videoScripts).slice(0, 5).map((x) => s(x, 4000)).filter(Boolean),
    emails: a<Record<string, unknown>>(r.emails).slice(0, 7).map((e) => ({ subject: s(e.subject, 150), body: s(e.body, 4000) })).filter((e) => e.subject && e.body),
    affiliateKit: s(r.affiliateKit, 6000),
  };
}

/** Pressure tactics and fabricated proof the offer must never contain. */
export const MANIPULATION_RE = /(?<!\p{L})(últimas? (?:vagas|unidades|horas)|vagas limitadas|só hoje|oferta acaba|depoimentos?|clientes satisfeitos|milhares de (?:alunos|clientes|pessoas)|mais vendido|best[- ]?seller|aprovado por especialistas)(?!\p{L})/iu;

/** An instruction that forbids the tactic ("não use depoimentos", "evite urgência") is not a claim. */
const FORBIDDING_RE = /(?:(?:não|nunca|jamais)\s+(?:use|usar|utilize|utilizar|invente|inventar|prometa|prometer|cite|citar|crie|criar|publique|publicar|divulgue|divulgar|mencione|mencionar|afirme|afirmar|fale|falar)|evite|evitar|proibid[oa]s?|sem\s+(?:usar|inventar|prometer))\b[^.!?\n]*$/iu;
function claimMatches(text: string, re: RegExp): string[] {
  const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : `${re.flags}g`);
  const out: string[] = [];
  for (const m of text.matchAll(g)) {
    const before = text.slice(Math.max(0, (m.index ?? 0) - 80), m.index ?? 0);
    if (!FORBIDDING_RE.test(before)) out.push(m[0]);
  }
  return out;
}

export type ClaimIssue = { where: string; text: string; reason: string };

export function checkOfferClaims(offer: Offer, doc: ProductDoc): ClaimIssue[] {
  const issues: ClaimIssue[] = [];
  const fields: [string, string][] = [
    ["Nome", offer.name], ["Subtítulo", offer.subtitle], ["Posicionamento", offer.positioning], ["Proposta de valor", offer.valueProp],
    ["Descrição", offer.description], ["Página de vendas", offer.salesPage], ["Kit de afiliados", offer.affiliateKit],
    ...offer.bonuses.map((b, i) => [`Bônus ${i + 1}`, b] as [string, string]),
    ...offer.faq.map((f, i) => [`Pergunta ${i + 1}`, `${f.q} ${f.a}`] as [string, string]),
    ...offer.adTexts.map((t, i) => [`Anúncio ${i + 1}`, t] as [string, string]),
    ...offer.videoScripts.map((t, i) => [`Roteiro ${i + 1}`, t] as [string, string]),
    ...offer.emails.map((e, i) => [`E-mail ${i + 1}`, `${e.subject} ${e.body}`] as [string, string]),
    ...offer.benefits.map((b, i) => [`Benefício ${i + 1}`, b.text] as [string, string]),
  ];
  const docText = [doc.intro, doc.conclusion, ...doc.chapters.flatMap((c) => [c.title, ...c.sections.map((x) => x.body)])].join(" ");
  for (const [where, text] of fields) {
    if (!text) continue;
    const m1 = claimMatches(text, OVERPROMISE_RE)[0];
    if (m1) issues.push({ where, text: m1, reason: "Promessa de resultado que o produto não pode garantir." });
    const m2 = claimMatches(text, MANIPULATION_RE)[0];
    if (m2) issues.push({ where, text: m2, reason: "Escassez, urgência ou prova social sem comprovação." });
    for (const n of text.match(/\b\d+(?:[.,]\d+)?\s?%/g) ?? []) if (!docText.includes(n)) issues.push({ where, text: n, reason: "Número que não aparece no conteúdo do produto." });
  }
  offer.benefits.forEach((b, i) => {
    if (b.chapter == null || b.chapter < 1 || b.chapter > doc.chapters.length) issues.push({ where: `Benefício ${i + 1}`, text: b.text, reason: "Benefício precisa apontar o capítulo que o entrega." });
  });
  return issues;
}

export type LaunchCheck = { key: string; label: string; ok: boolean; detail: string };

export type LaunchGateInput = {
  rightsBasis: "own_content" | "licensed_candidate";
  ownContentConfirmed: boolean;
  candidateRights: RightsEvidence | null;
  qualityOk: boolean;
  qualityStale: boolean;
  exportedVersions: number;
  plannedPriceCents: number | null;
  unitCostCents: number | null;
  paymentFeePct: number | null;
  taxPct: number | null;
  currency: string;
  offer: Offer;
  doc: ProductDoc;
  salesProduct: { id: string; price_cents: number; currency: string } | null;
  activeCheckoutOffers: number;
  explicitApproval: boolean;
};

export function launchGate(i: LaunchGateInput, today: Date = new Date()): { ok: boolean; checks: LaunchCheck[]; marginCents: number | null } {
  const checks: LaunchCheck[] = [];
  const add = (key: string, label: string, ok: boolean, detail: string) => checks.push({ key, label, ok, detail });

  if (i.rightsBasis === "own_content") add("direitos", "Direitos comerciais", i.ownContentConfirmed, i.ownContentConfirmed ? "Conteúdo próprio confirmado por você." : "Confirme que o conteúdo é original e seu.");
  else { const v = evaluateRights(i.candidateRights, today); add("direitos", "Direitos comerciais", v.canSell, v.canSell ? "Licença registrada permite vender." : v.reasons.join(" ")); }

  add("qualidade", "Revisão de qualidade", i.qualityOk && !i.qualityStale, !i.qualityOk ? "Rode a revisão de qualidade e resolva as pendências." : i.qualityStale ? "O conteúdo mudou depois da revisão. Revise de novo." : "Aprovada.");
  add("arquivos", "Arquivo final exportado", i.exportedVersions > 0, i.exportedVersions > 0 ? `${i.exportedVersions} versão(ões) em PDF salvas.` : "Exporte o PDF final (fica salvo como versão).");

  const priceOk = (i.plannedPriceCents ?? 0) > 0;
  add("preco", "Preço definido", priceOk, priceOk ? "ok" : "Defina o preço planejado.");
  const m = calculateMargin({ mode: "own", currency: i.currency, priceCents: i.plannedPriceCents, productCostCents: i.unitCostCents, commissionPct: null, shippingCents: null, paymentFeePct: i.paymentFeePct, paymentFeeFixedCents: null, taxPct: i.taxPct, refundRatePct: null, otherCostsCents: null, cpaCents: null, conversionRatePct: null, testBudgetCents: null, evidence: "estimada" });
  const marginCents = m.contributionBeforeAdsCents;
  add("margem", "Margem positiva", m.ready && (marginCents ?? 0) > 0, !m.ready ? `Faltam: ${m.missingRequired.join(", ")}.` : (marginCents ?? 0) > 0 ? "ok" : "Cada venda dá prejuízo com esses valores.");

  const issues = checkOfferClaims(i.offer, i.doc);
  const pageOk = Boolean(i.offer.name.trim() && i.offer.description.trim() && i.offer.benefits.length > 0);
  add("pagina", "Página da oferta", pageOk && issues.length === 0, !pageOk ? "Preencha nome, descrição e ao menos um benefício." : issues.length ? `${issues.length} afirmação(ões) a corrigir: ${issues.slice(0, 2).map((x) => `${x.where} (“${x.text}”)`).join(", ")}` : "ok");

  const sp = i.salesProduct;
  const spOk = Boolean(sp && sp.price_cents === i.plannedPriceCents && sp.currency === i.currency);
  add("vendas", "Produto cadastrado em Vendas com o mesmo preço", spOk, !sp ? "Cadastre o produto no módulo de Vendas." : spOk ? "ok" : "O preço ou a moeda em Vendas está diferente do planejado.");
  add("checkout", "Checkout ativo em Vendas", i.activeCheckoutOffers > 0, i.activeCheckoutOffers > 0 ? `${i.activeCheckoutOffers} oferta(s) de checkout ativa(s).` : "Crie e ative a oferta de checkout em Vendas › Commerce.");
  add("aprovacao", "Sua aprovação explícita", i.explicitApproval, i.explicitApproval ? "Confirmado." : "Marque a confirmação final.");

  return { ok: checks.every((c) => c.ok), checks, marginCents };
}
