export type PageEvidence = "OBSERVED" | "ESTIMATED" | "DEMO";

export type PageEngineInput = {
  productName: string;
  productType?: string;
  priceCents?: number;
  currency?: string;
  description?: string | null;
  audience?: string;
  problem?: string;
  mechanism?: string;
  benefits?: string[];
  objections?: string[];
  guarantee?: string;
  checkoutUrl?: string | null;
  evidence?: PageEvidence;
};

export type PageSection = {
  id: string;
  type: "hero" | "problem" | "mechanism" | "benefits" | "offer" | "objections" | "guarantee" | "proof" | "cta" | "checkout";
  title: string;
  body: string;
  ctaLabel?: string;
  ctaHref?: string;
};

export type NinjaPageBlueprint = {
  version: "1.0";
  evidence: PageEvidence;
  conversionPath: string[];
  sections: PageSection[];
  warnings: string[];
};

const clean = (value: string | null | undefined, fallback: string) => value?.trim() || fallback;
const unique = (items: string[]) => [...new Set(items.map((item) => item.trim()).filter(Boolean))];

/** Deterministic Page Engine foundation: never invents proof, scarcity, guarantees or performance claims. */
export function buildNinjaPageBlueprint(input: PageEngineInput): NinjaPageBlueprint {
  const productName = clean(input.productName, "Produto sem nome");
  const audience = clean(input.audience, "Seu público-alvo");
  const problem = clean(input.problem, "O problema que seu produto foi criado para resolver");
  const mechanism = clean(input.mechanism, "Um método estruturado para aplicar a solução");
  const description = clean(input.description, "Apresente aqui o que o produto entrega e como ele funciona.");
  const benefits = unique(input.benefits ?? []);
  const objections = unique(input.objections ?? []);
  const evidence = input.evidence ?? "ESTIMATED";
  const ctaHref = input.checkoutUrl ?? "#checkout";
  const ctaLabel = input.checkoutUrl ? "Quero acessar agora" : "Continuar para o checkout";
  const warnings: string[] = [];

  if (!input.checkoutUrl) warnings.push("Checkout ainda não conectado: o CTA usa um destino interno de preparação.");
  if (input.priceCents === undefined) warnings.push("Preço não informado: nenhuma promessa de preço foi inventada.");
  if (benefits.length === 0) warnings.push("Benefícios não informados: preencha benefícios reais antes de publicar.");
  if (objections.length === 0) warnings.push("Objeções não informadas: a seção precisa de dados reais.");
  if (!input.guarantee?.trim()) warnings.push("Garantia não informada: nenhuma garantia foi criada automaticamente.");
  warnings.push("Prova social permanece bloqueada até existir evidência real de pedidos/clientes.");

  const sections: PageSection[] = [
    { id: "hero", type: "hero", title: productName, body: description, ctaLabel, ctaHref },
    { id: "problem", type: "problem", title: `Feito para ${audience}`, body: problem },
    { id: "mechanism", type: "mechanism", title: "Como funciona", body: mechanism },
    { id: "benefits", type: "benefits", title: "O que você recebe", body: benefits.length ? benefits.join(" • ") : "Benefícios reais ainda não cadastrados." },
    { id: "offer", type: "offer", title: "A oferta", body: input.priceCents !== undefined ? `Oferta vinculada ao produto ${productName}.` : "Oferta aguardando configuração do preço.", ctaLabel, ctaHref },
    { id: "objections", type: "objections", title: "Antes de decidir", body: objections.length ? objections.join(" • ") : "Nenhuma objeção real cadastrada ainda." },
    { id: "guarantee", type: "guarantee", title: "Garantia e condições", body: input.guarantee?.trim() || "Nenhuma garantia foi declarada pelo operador." },
    { id: "proof", type: "proof", title: "Prova real", body: "Depoimentos e números de clientes só serão exibidos quando existirem dados observados e autorizados." },
    { id: "cta", type: "cta", title: "Próximo passo", body: "Revise a oferta e avance para o checkout quando a conexão estiver pronta.", ctaLabel, ctaHref },
    { id: "checkout", type: "checkout", title: "Checkout", body: input.checkoutUrl ? "Checkout conectado." : "Checkout não conectado.", ctaLabel: input.checkoutUrl ? "Ir para checkout" : "Conectar checkout", ctaHref },
  ];

  return {
    version: "1.0",
    evidence,
    conversionPath: ["Produto", "Público", "Problema", "Mecanismo", "Benefícios", "Oferta", "Objeções", "Garantia", "Prova real", "CTA", "Checkout"],
    sections,
    warnings,
  };
}
