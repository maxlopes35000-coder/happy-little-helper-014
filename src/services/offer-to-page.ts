// A21 · Página a partir da oferta (pure). Uses only what the offer contains; missing data stays out, never invented.
import { SalesDocument, safeSalesUrl, type SalesPageDocument } from "./sales-page-agent";
import { hasFakeClaim, type Blocks } from "./offer-plan";

export type OfferForPage = { name: string; blocks: Blocks; calc: { frontCents?: number | null } | null };
const clean = (t: string | undefined | null) => (t ?? "").trim();
const sec = (id: string, title: string, body: string) => (clean(body) ? [{ id, title: title.slice(0, 180), body: clean(body).slice(0, 2000) }] : []);

export function buildPageFromOffer(o: OfferForPage, opts: { checkoutUrl?: string | null | undefined; contact?: string | undefined } = {}): { document: SalesPageDocument; missing: string[] } {
  const b = o.blocks, av = b.avatar?.data, mec = b.mecanismo?.data, pr = b.preco?.data;
  const pains = (b.dores?.data.itens ?? []).filter(Boolean);
  const proof = (b.prova?.data.itens ?? []).filter(Boolean);
  const words = (b.linguagem?.data.itens ?? []).filter((i) => i.tipo !== "objecao").slice(0, 3).map((i) => `“${i.frase}”`);
  const guarantee = pr && pr.garantia_dias > 0 ? `${pr.garantia_dias} dias de garantia. ${clean(pr.garantia_texto)} ${clean(pr.reembolso)}`.trim() : "";
  const faq = [
    mec?.explicacao ? `O que é? ${clean(mec.explicacao)}` : "",
    "Como recebo? Acesso digital pelo link enviado após a compra (confirme no seu checkout).",
    av?.objecao ? `"${clean(av.objecao)}" — ${clean(mec?.nome) || "o material"} foi pensado para isso.` : "",
    guarantee ? `Como funciona a garantia? ${guarantee}` : "",
  ].filter(Boolean).join("\n\n");
  const sections = [
    ...sec("identificacao", "Isso parece com você?", [av?.dor, ...words].filter(Boolean).join("\n")),
    ...sec("dores", "O que fica no caminho", pains.map((p) => `• ${p}`).join("\n")),
    ...sec("mecanismo", clean(mec?.nome) || "Como funciona", clean(mec?.explicacao)),
    ...sec("crenca", "Você não precisa começar do zero", clean(b.crenca?.data.texto)),
    ...sec("prova", "Veja antes de comprar", proof.map((p) => `• ${p}`).join("\n")),
    ...sec("garantia", "Garantia", guarantee),
    ...sec("faq", "Perguntas frequentes", faq),
  ].filter((s) => !hasFakeClaim(`${s.title} ${s.body}`)).slice(0, 12);
  const headline = clean(mec?.nome) && clean(av?.desejo) ? `${clean(mec?.nome)}: ${clean(av?.desejo)}` : o.name;
  const checkout = safeSalesUrl(opts.checkoutUrl ?? null);
  const front = o.calc?.frontCents ?? null;
  const document = SalesDocument.parse({ schema: 1, name: o.name.slice(0, 120), headline: headline.slice(0, 180), description: (clean(av?.desejo) || clean(mec?.explicacao) || `${o.name} — material digital.`).padEnd(20, ".").slice(0, 2000),
    sections, priceCents: front && front > 0 ? front : null, currency: front ? "BRL" : null, checkoutUrl: checkout, imageUrl: null, rightsConfirmed: false,
    conditions: guarantee ? `Pagamento pelo checkout. ${guarantee}` : "", contact: clean(opts.contact).slice(0, 200), source: "MANUAL", appearance: "original" });
  const missing = [...(front ? [] : ["preço do front-end (calculadora da oferta)"]), ...(checkout ? [] : ["link HTTPS do checkout"]), ...(proof.length ? [] : ["prova real (a seção some até você anexar)"]), ...(document.contact ? [] : ["contato público no rodapé"])];
  return { document, missing };
}

/** A21 · Porteiro (document rules). block = never publish; warn = publish only after confirmation. */
const INCOME = /(renda (extra )?garantida|ganhe (r\$|dinheiro)|fique rico|cura|curar|emagre[cç]|resultado garantido|100% garantido)/i;
const BRANDS = /(disney|marvel|barbie|pok[eé]mon|harry potter|nike|coca-?cola|netflix|minecraft|frozen|patrulha canina)/i;
const URGENCY = /(últimas? (vagas|unidades)|restam \d|só hoje|acaba (hoje|em)|contador|tempo esgotando)/i;
const ANCHOR = /\bde\s*r\$\s*[\d.,]+\s*por\b/i;
export function gatekeeper(d: SalesPageDocument): { block: string[]; warn: string[] } {
  const all = [d.headline, d.description, d.conditions, ...d.sections.flatMap((s) => [s.title, s.body])].join("\n");
  const block: string[] = [], warn: string[] = [];
  if (/depoimento|testemunh/i.test(all) && !/pedir depoimento/i.test(all)) block.push("Depoimento sem prova anexada.");
  if (URGENCY.test(all)) block.push("Urgência/escassez sem prazo real no servidor.");
  if (INCOME.test(all)) block.push("Promessa de renda, cura, emagrecimento ou resultado garantido.");
  if (BRANDS.test(all)) block.push("Marca registrada ou personagem conhecido.");
  if (ANCHOR.test(all)) block.push("Preço de/por sem histórico real.");
  if (/garantia/i.test(all) && !/\d+ dias de garantia/i.test(all)) block.push("Garantia citada sem prazo definido na oferta.");
  if (!safeSalesUrl(d.checkoutUrl)) block.push("Falta link HTTPS do checkout (sem botão de compra).");
  if (!d.contact.trim()) block.push("Falta contato público no rodapé.");
  if (d.headline.length > 110) warn.push("Headline longa: deixe claro em uma linha o que é vendido.");
  if (!d.sections.some((s) => s.id === "faq")) warn.push("Sem perguntas frequentes.");
  if (!d.sections.some((s) => s.id === "prova")) warn.push("Sem prova/demonstração: anexe páginas de amostra.");
  return { block, warn };
}
