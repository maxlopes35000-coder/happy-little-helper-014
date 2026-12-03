/**
 * Engenharia Inteligente de Páginas de Vendas (Partes 7 a 13).
 * - Roteador de 8 arquiteturas conforme modelo comercial, tipo de produto e ticket.
 * - Preset LOW_TICKET baseado no Raio-X de página low ticket (13 seções visuais + Checkout separado).
 * - Modo A: conversão direta para SalesPageDocument interno (passando pelo gatekeeper).
 * - Modo B: prompt técnico autocontido (24 itens) para Claude e outras IAs.
 *
 * Nunca inventa depoimentos, avaliações, descontos, preços anteriores, cronômetros falsos ou garantias.
 */
import { formatMoney, type DataSeal, type ProductContext } from "./creative-offer-engine";
import { SalesDocument, safeSalesUrl, type SalesPageDocument } from "./sales-page-agent";
import { gatekeeper } from "./offer-to-page";

export type SalesPageModel =
  | "LOW_TICKET"
  | "MEDIUM_TICKET"
  | "HIGH_TICKET"
  | "ECOMMERCE"
  | "SERVICES"
  | "SOFTWARE_SUBSCRIPTION"
  | "PHYSICAL_PRODUCTS"
  | "VALIDATION";

export type HighTicketDeliveryStyle =
  | "pagina_longa"
  | "vsl"
  | "webinar"
  | "demonstracao"
  | "aplicacao"
  | "diagnostico"
  | "agendamento"
  | "conversa_comercial";

export interface SalesPageSectionBlueprint {
  order: number;
  id: string;
  title: string;
  purpose: string;
  content: string;
  placeholder: boolean;
  optionalRule?: string;
  ctaLabel?: string;
}

export interface SalesPageCheckoutSpec {
  separateStage: true;
  plans: {
    planName: string;
    priceLabel: string;
    checkoutUrl: string | null;
    status: "conectado" | "placeholder_pendente";
  }[];
  paymentMethodsNote: string;
  fieldsRecommendation: string[];
  securityAndPolicies: string[];
  warnings: string[];
}

export interface SalesPageBlueprint {
  model: SalesPageModel;
  modelLabel: string;
  routingJustification: string;
  recommendedFormat?: HighTicketDeliveryStyle;
  upsellPopupOption?: {
    enabled: boolean;
    mode: "upsell_direto" | "roleta_opcional_etica" | "desligado";
    ethicalRules: string[];
  };
  sections: SalesPageSectionBlueprint[];
  checkout: SalesPageCheckoutSpec;
  missingData: string[];
  warnings: string[];
  originSeal: DataSeal;
}

export const SALES_PAGE_MODELS: Record<SalesPageModel, { label: string; summary: string }> = {
  LOW_TICKET: {
    label: "Low Ticket (Estrutura Raio-X · 13 seções + Checkout)",
    summary: "Página direta, mobile-first, 13 seções de conversão imediata e checkout como etapa própria.",
  },
  MEDIUM_TICKET: {
    label: "Ticket Médio (Profundidade e confiança)",
    summary: "Página completa com mecanismo, demonstração, módulos, comparação, objeções e FAQ aprofundado.",
  },
  HIGH_TICKET: {
    label: "Ticket Alto (Consultivo / Aplicação)",
    summary: "Estrutura de alta confiança com autoridade, estudos de caso reais e CTA de compra, aplicação ou agendamento.",
  },
  ECOMMERCE: {
    label: "E-commerce (Catálogo e variantes)",
    summary: "Galeria, variantes, especificações, frete/prazo reais, troca e checkout direto.",
  },
  PHYSICAL_PRODUCTS: {
    label: "Produtos Físicos / Vitrine de Afiliado",
    summary: "Especificações, materiais, medidas, compatibilidade, transparência de entrega e link oficial.",
  },
  SERVICES: {
    label: "Serviços (Escopo e diagnóstico)",
    summary: "Problema, escopo real, processo, entregáveis, prazos, termos e agendamento/proposta.",
  },
  SOFTWARE_SUBSCRIPTION: {
    label: "Software e Assinaturas (Recorrência clara)",
    summary: "Demonstração, recursos, integrações, planos, limites, segurança, onboarding e cancelamento claro.",
  },
  VALIDATION: {
    label: "Produto em Validação (Enxuta e transparente)",
    summary: "Estrutura direta para validar interesse real com transparência sobre a fase inicial do produto.",
  },
};

export function routeSalesPageModel(ctx: ProductContext): {
  model: SalesPageModel;
  justification: string;
  recommendedFormat?: HighTicketDeliveryStyle;
} {
  if (ctx.productKind === "software" || ctx.productKind === "assinatura") {
    return {
      model: "SOFTWARE_SUBSCRIPTION",
      justification: "Produto classificado como software/assinatura: exige demonstração, limites e transparência de cobrança recorrente.",
      recommendedFormat: "demonstracao",
    };
  }
  if (ctx.productKind === "servico") {
    return {
      model: "SERVICES",
      justification: "Serviço exige escopo, processo, prazos e CTA de diagnóstico ou proposta.",
      recommendedFormat: "diagnostico",
    };
  }
  if (ctx.productKind === "produto_fisico" || ctx.productKind === "afiliado") {
    return {
      model: ctx.salesChannel.toLowerCase().includes("loja") || ctx.salesChannel.toLowerCase().includes("e-commerce")
        ? "ECOMMERCE"
        : "PHYSICAL_PRODUCTS",
      justification: "Produto físico/vitrine pede galeria real, especificações, compatibilidade, frete e política de troca.",
    };
  }
  if (ctx.stage === "validacao" && ctx.offer.priceCents === null) {
    return {
      model: "VALIDATION",
      justification: "Produto em fase de validação sem preço final definido: usa arquitetura enxuta sem inventar oferta.",
    };
  }

  const price = ctx.offer.priceCents;
  if (price !== null && price >= 99700) {
    return {
      model: "HIGH_TICKET",
      justification: `Ticket alto (${formatMoney(price, ctx.currency)}) exige explicação aprofundada, autoridade real e filtro de qualificação.`,
      recommendedFormat: ctx.productKind === "mentoria" ? "aplicacao" : "agendamento",
    };
  }
  if (price !== null && price >= 19700) {
    return {
      model: "MEDIUM_TICKET",
      justification: `Ticket médio (${formatMoney(price, ctx.currency)}) pede detalhamento de mecanismo, módulos, comparação e FAQ completo.`,
      recommendedFormat: "pagina_longa",
    };
  }
  return {
    model: "LOW_TICKET",
    justification:
      price !== null
        ? `Ticket de entrada (${formatMoney(price, ctx.currency)}) combina com a arquitetura Low Ticket (Raio-X em 13 seções + checkout direto).`
        : "Produto digital de entrada: arquitetura Low Ticket (Raio-X) com placeholders até o preço ser definido.",
  };
}

export function buildSalesPageBlueprint(
  ctx: ProductContext,
  opts: {
    overrideModel?: SalesPageModel;
    upsellMode?: "upsell_direto" | "roleta_opcional_etica" | "desligado";
  } = {},
): SalesPageBlueprint {
  const routed = routeSalesPageModel(ctx);
  const model = opts.overrideModel ?? routed.model;
  const justification = opts.overrideModel
    ? `Modelo selecionado manualmente: ${SALES_PAGE_MODELS[model].label}. (Sugestão automática: ${SALES_PAGE_MODELS[routed.model].label}.)`
    : routed.justification;

  const authorizedProofs = ctx.evidences.filter((e) => e.authorized);
  const checkoutUrl = safeSalesUrl(ctx.offer.checkoutUrl);
  const warnings: string[] = [];
  const missingData: string[] = [];

  if (ctx.offer.checkoutUrl && !checkoutUrl) {
    warnings.push("Link de checkout informado é inválido ou inseguro: apenas URLs HTTPS públicas são aceitas.");
  }
  if (!checkoutUrl) missingData.push("Link HTTPS do checkout");
  if (ctx.offer.priceCents === null) missingData.push("Preço da oferta");
  if (ctx.offer.deliverables.length === 0) missingData.push("Entregáveis reais");
  if (authorizedProofs.length === 0) missingData.push("Provas sociais reais e autorizadas");
  if (!ctx.offer.guaranteeDays) missingData.push("Prazo e regras reais de garantia");
  if (ctx.offer.regulatedSegment !== "nenhum") {
    warnings.push(`Segmento regulado (${ctx.offer.regulatedSegment}): revisar promessas e políticas antes de publicar.`);
  }

  const sections =
    model === "LOW_TICKET"
      ? buildLowTicket13Sections(ctx, authorizedProofs.length > 0, opts.upsellMode ?? "upsell_direto")
      : model === "MEDIUM_TICKET" || model === "HIGH_TICKET"
        ? buildMediumHighSections(ctx, model, authorizedProofs.length > 0)
        : model === "ECOMMERCE" || model === "PHYSICAL_PRODUCTS"
          ? buildEcommerceSections(ctx, authorizedProofs.length > 0)
          : model === "SOFTWARE_SUBSCRIPTION" || model === "SERVICES"
            ? buildServiceSoftwareSections(ctx, model)
            : buildValidationSections(ctx);

  const plansForCheckout =
    ctx.offer.plans.length > 0
      ? ctx.offer.plans.map((p) => {
          const valid = safeSalesUrl(p.checkoutUrl ?? null);
          return {
            planName: p.name,
            priceLabel: p.priceCents ? formatMoney(p.priceCents, ctx.currency) : "[PREÇO A DEFINIR]",
            checkoutUrl: valid,
            status: (valid ? "conectado" : "placeholder_pendente") as "conectado" | "placeholder_pendente",
          };
        })
      : [
          {
            planName: ctx.name,
            priceLabel: ctx.offer.priceCents ? formatMoney(ctx.offer.priceCents, ctx.currency) : "[PREÇO A DEFINIR]",
            checkoutUrl,
            status: (checkoutUrl ? "conectado" : "placeholder_pendente") as "conectado" | "placeholder_pendente",
          },
        ];

  const checkout: SalesPageCheckoutSpec = {
    separateStage: true,
    plans: plansForCheckout,
    paymentMethodsNote: "Meios de pagamento conforme provedor conectado (PIX quando suportado pelo provedor externo).",
    fieldsRecommendation: ["E-mail", "Nome completo", "Telefone/WhatsApp (se necessário para entrega)", "Nunca coletar cartão fora do provedor certificado"],
    securityAndPolicies: [
      "Identificação clara da oferta, preço final e resumo dos entregáveis",
      "Link para Política de Privacidade e Política de Reembolso",
      "Venda só é considerada concluída após confirmação oficial do provedor",
    ],
    warnings: checkoutUrl
      ? []
      : ["Checkout ainda sem link HTTPS conectado: os botões de compra usam placeholder identificado até você informar o link real."],
  };

  const out: SalesPageBlueprint = {
    model,
    modelLabel: SALES_PAGE_MODELS[model].label,
    routingJustification: justification,
    sections,
    checkout,
    missingData,
    warnings,
    originSeal: missingData.length > 3 ? "HIPÓTESE" : "ESTIMADO",
  };

  if (routed.recommendedFormat) out.recommendedFormat = routed.recommendedFormat;
  if (model === "LOW_TICKET") {
    out.upsellPopupOption = {
      enabled: (opts.upsellMode ?? "upsell_direto") !== "desligado",
      mode: opts.upsellMode ?? "upsell_direto",
      ethicalRules: [
        "Não simular sorteio inexistente nem inventar prêmio ou desconto falso.",
        "Manter botão de recusa ('Não, obrigado') sempre visível e sem bloquear saída.",
        "Exibir preço e condições reais antes de aceitar o upgrade.",
      ],
    };
  }
  return out;
}

function buildLowTicket13Sections(
  ctx: ProductContext,
  hasProof: boolean,
  upsellMode: "upsell_direto" | "roleta_opcional_etica" | "desligado",
): SalesPageSectionBlueprint[] {
  const priceLabel = ctx.offer.priceCents ? formatMoney(ctx.offer.priceCents, ctx.currency) : "[INSERIR PREÇO REAL]";
  const promise = ctx.offer.mainBenefit || ctx.offer.solutionPresented || `[INSERIR PROMESSA PRINCIPAL DE ${ctx.name}]`;
  const pains = ctx.audience.pains.length
    ? ctx.audience.pains.map((p) => `✖ ${p}`).join("\n")
    : "[PLACEHOLDER: listar dores reais na linguagem do cliente]";
  const deliverables = ctx.offer.deliverables.length
    ? ctx.offer.deliverables.map((d) => `✓ ${d}`).join("\n")
    : "[PLACEHOLDER: listar cada entregável real + benefício]";
  const deadlineNote = ctx.offer.realDeadlineIso
    ? `Oferta com prazo real configurado até ${ctx.offer.realDeadlineIso}.`
    : "Sem prazo real configurado — cronômetro DESATIVADO (nunca criar urgência falsa).";

  return [
    {
      order: 1,
      id: "topo-3-segundos",
      title: "1. Topo: prender em 3 segundos",
      purpose: "Barra superior honesta + prova social real (se existir) + headline de resultado e facilidade + imagem do produto.",
      content: `${deadlineNote}\nHeadline: ${ctx.name} — ${promise}\n${
        hasProof ? "Bloco de avaliações reais autorizadas habilitado." : "Sem provas sociais cadastradas: bloco de estrelas/avaliações oculto até existir prova real."
      }`,
      placeholder: !ctx.offer.mainBenefit,
      optionalRule: "Cronômetro permitido somente com prazo real configurado no servidor.",
    },
    {
      order: 2,
      id: "botao-comeco",
      title: "2. Botão logo no começo",
      purpose: "Primeiro CTA logo após a imagem principal, explicando o produto em 1 frase simples.",
      content: `${ctx.name} (${ctx.deliveryFormat}) — acesso direto após confirmação no checkout.`,
      placeholder: false,
      ctaLabel: `Quero acessar ${ctx.name}`,
    },
    {
      order: 3,
      id: "dores-isso-sou-eu",
      title: "3. Dores: “isso sou eu”",
      purpose: "Lista escaneável de problemas reais descritos com as palavras do público.",
      content: pains,
      placeholder: ctx.audience.pains.length === 0,
    },
    {
      order: 4,
      id: "apresentacao-solucao",
      title: "4. Apresentação da solução",
      purpose: "Explicar claramente o que é, para quem é, como funciona e o diferencial real.",
      content: `O que é: ${ctx.offer.solutionPresented || "[descrever produto]"}\nPara quem é: ${
        ctx.audience.primaryAudience || "[descrever público]"
      }\nMecanismo: ${ctx.offer.mechanism || "Passo a passo prático sem complexidade."}`,
      placeholder: !ctx.offer.solutionPresented || !ctx.audience.primaryAudience,
    },
    {
      order: 5,
      id: "produto-em-uso",
      title: "5. Produto em uso",
      purpose: "Mostrar foto real, captura autorizada ou mockup fiel do resultado em uso.",
      content: `[INSERIR FOTO REAL OU MOCKUP FIEL DE ${ctx.name} EM USO — evitar ilustrações abstratas genéricas.]`,
      placeholder: true,
    },
    {
      order: 6,
      id: "o-que-vem-dentro",
      title: "6. O que vem dentro",
      purpose: "Detalhar todos os entregáveis reais e bônus verdadeiros.",
      content: `${deliverables}${
        ctx.offer.realBonuses.length ? `\n\nBônus reais:\n${ctx.offer.realBonuses.map((b) => `+ ${b}`).join("\n")}` : ""
      }`,
      placeholder: ctx.offer.deliverables.length === 0,
    },
    {
      order: 7,
      id: "como-funciona-3-passos",
      title: "7. Como funciona em 3 passos",
      purpose: "Sequência simples que transmite clareza prática (“eu consigo”).",
      content: `1. Acesse o material (${ctx.deliveryFormat})\n2. Personalize ou aplique no seu ritmo\n3. Coloque em prática no dia a dia`,
      placeholder: false,
    },
    {
      order: 8,
      id: "prova-social",
      title: "8. Prova social",
      purpose: "Prints reais, avaliações verificadas ou comentários autorizados.",
      content: hasProof
        ? ctx.evidences
            .filter((e) => e.authorized)
            .map((e) => `• ${e.summary} (fonte: ${e.source})`)
            .join("\n")
        : "[ESPAÇO RESERVADO — OCULTAR NA PUBLICAÇÃO ATÉ ANEXAR PROVAS REAIS E AUTORIZADAS]",
      placeholder: !hasProof,
      optionalRule: "Nunca gerar depoimentos ou prints fictícios.",
    },
    {
      order: 9,
      id: "oferta-planos",
      title: "9. Oferta com 2 planos (ou plano único real)",
      purpose: "Comparar Plano Simples e Plano Completo quando existirem dois níveis reais, sem preço riscado fictício.",
      content:
        ctx.offer.plans.length >= 2
          ? ctx.offer.plans
              .map(
                (p) =>
                  `${p.name}: ${p.priceCents ? formatMoney(p.priceCents, ctx.currency) : "[preço a definir]"} — ${p.deliverables.join(", ")}`,
              )
              .join("\n")
          : `Oferta principal: ${ctx.name} por ${priceLabel}. (Você pode ativar 2 planos reais se dividir os entregáveis.)`,
      placeholder: ctx.offer.priceCents === null,
      ctaLabel: "Ir para a oferta",
    },
    {
      order: 10,
      id: "popup-upsell-opcional",
      title: "10. Pop-up de upsell / upgrade (opcional e transparente)",
      purpose: "Oferecer upgrade real para o plano completo ao clicar no plano simples, sem dark patterns.",
      content:
        upsellMode === "desligado"
          ? "Módulo de pop-up desativado para esta página."
          : upsellMode === "roleta_opcional_etica"
            ? "Roleta visual opcional com oferta real e transparente, preço claro e botão 'Não, obrigado' sempre visível (sem sorteio falso)."
            : "Upsell direto e transparente: apresenta o upgrade para o plano completo com diferença de valor real e botão 'Não, obrigado' visível.",
      placeholder: false,
      optionalRule: "Proibido simular sorteio falso ou esconder a recusa.",
    },
    {
      order: 11,
      id: "garantia",
      title: "11. Garantia",
      purpose: "Apresentar prazo e procedimento real de reembolso logo após a oferta.",
      content: ctx.offer.guaranteeDays
        ? `Garantia de ${ctx.offer.guaranteeDays} dias. ${ctx.offer.guaranteeConditions || "Consulte as condições de reembolso no checkout."}`
        : "[PLACEHOLDER: informar prazo de garantia real ou ocultar seção se não houver]",
      placeholder: !ctx.offer.guaranteeDays,
    },
    {
      order: 12,
      id: "faq-sanfona",
      title: "12. Perguntas frequentes (sanfona)",
      purpose: "Responder objeções reais sobre entrega, acesso, garantia e suporte antes da desistência.",
      content: [
        `• Como recebo o produto? Entrega via ${ctx.deliveryFormat} após confirmação do pagamento.`,
        ...ctx.audience.objections.map((o) => `• Dúvida mapeada: ${o}`),
        ...ctx.audience.frequentQuestions.map((q) => `• ${q}`),
      ].join("\n"),
      placeholder: ctx.audience.objections.length === 0 && ctx.audience.frequentQuestions.length === 0,
    },
    {
      order: 13,
      id: "fechamento-cta",
      title: "13. Fechamento com promessa e CTA",
      purpose: "Recapitular o produto, para quem é, benefícios principais e direcionar ao checkout próprio.",
      content: `${ctx.name}: ${promise}. Avance para o checkout seguro para concluir sua compra.`,
      placeholder: false,
      ctaLabel: `Garantir ${ctx.name}`,
    },
  ];
}

function buildMediumHighSections(
  ctx: ProductContext,
  model: "MEDIUM_TICKET" | "HIGH_TICKET",
  hasProof: boolean,
): SalesPageSectionBlueprint[] {
  const isHigh = model === "HIGH_TICKET";
  const list: [string, string, string, boolean][] = [
    ["hero", "1. Hero com promessa específica", ctx.offer.mainBenefit || "[Promessa específica e realista]", !ctx.offer.mainBenefit],
    ["publico", "2. Identificação do público", ctx.audience.primaryAudience || "[Para quem é e para quem não é]", !ctx.audience.primaryAudience],
    ["problema", "3. Contexto do problema", ctx.offer.problemSolved || ctx.audience.pains.join("; ") || "[Contexto real do problema]", !ctx.offer.problemSolved && !ctx.audience.pains.length],
    ["consequencias", "4. Consequências sem alarmismo", "Custo prático de manter o problema sem solução estruturada.", false],
    ["solucao", "5. Apresentação da solução", ctx.offer.solutionPresented || "[O que é a solução]", !ctx.offer.solutionPresented],
    ["mecanismo", "6. Mecanismo ou metodologia", ctx.offer.mechanism || "[Explicar como o método funciona]", !ctx.offer.mechanism],
    ["demonstracao", "7. Demonstração", "[Capturas reais, amostra ou walkthrough do material]", true],
    ["modulos", "8. Conteúdo e módulos", ctx.offer.deliverables.join("\n") || "[Listar módulos reais]", !ctx.offer.deliverables.length],
    ["entregaveis", "9. Entregáveis e bônus reais", [...ctx.offer.deliverables, ...ctx.offer.realBonuses].join(" · ") || "[Entregáveis reais]", !ctx.offer.deliverables.length],
    ["autoridade", "10. Especialista ou autoridade", ctx.offer.hasAuthorityFigure ? `${ctx.offer.authorityName} — ${ctx.offer.authorityCredentials}` : "[Preencher se houver especialista real autorizado]", !ctx.offer.hasAuthorityFigure],
    ["estudos-caso", "11. Estudos de caso", hasProof ? "Casos documentados e autorizados." : "[Ocultar até possuir estudo de caso real]", !hasProof],
    ["depoimentos", "12. Depoimentos e provas", hasProof ? "Depoimentos verificados." : "[Ocultar até possuir depoimentos reais]", !hasProof],
    ["comparacao", "13. Comparação com alternativas", ctx.offer.differentials.join(" · ") || "[Comparação objetiva sem citar marcas]", !ctx.offer.differentials.length],
    ["oferta", "14. Oferta e condições", `${ctx.name} — ${ctx.offer.priceCents ? formatMoney(ctx.offer.priceCents, ctx.currency) : "[Investimento a definir]"}`, !ctx.offer.priceCents],
    ["garantia", "15. Garantia", ctx.offer.guaranteeDays ? `${ctx.offer.guaranteeDays} dias de garantia. ${ctx.offer.guaranteeConditions}` : "[Informar garantia real]", !ctx.offer.guaranteeDays],
    ["faq", "16. FAQ aprofundado", ctx.audience.objections.join("\n") || "[Responder objeções principais]", !ctx.audience.objections.length],
    ["cta-final", isHigh ? "17. CTA de aplicação / agendamento" : "17. CTA final para checkout", isHigh ? "Solicitar avaliação ou avançar para inscrição." : "Revisar condições e avançar ao checkout.", false],
  ];
  return list.map(([id, title, content, placeholder], idx) => ({
    order: idx + 1,
    id,
    title,
    purpose: title,
    content,
    placeholder,
    ...(idx === 0 || idx === list.length - 1 ? { ctaLabel: isHigh ? "Aplicar / Agendar" : "Garantir acesso" } : {}),
  }));
}

function buildEcommerceSections(ctx: ProductContext, hasProof: boolean): SalesPageSectionBlueprint[] {
  const items: [string, string, string, boolean][] = [
    ["galeria", "1. Galeria de fotografias reais", "[Inserir fotos reais do produto sem distorcer embalagem ou medidas]", true],
    ["em-uso", "2. Produto em utilização", "[Foto real do produto em uso cotidiano]", true],
    ["identidade-preco", "3. Nome, preço e variantes", `${ctx.name} — ${ctx.offer.priceCents ? formatMoney(ctx.offer.priceCents, ctx.currency) : "[Preço a definir]"}`, !ctx.offer.priceCents],
    ["beneficios", "4. Benefícios principais", ctx.offer.mainBenefit || "[Benefícios reais]", !ctx.offer.mainBenefit],
    ["especificacoes", "5. Especificações, materiais e medidas", ctx.offer.deliverables.join("\n") || "[Materiais, medidas, peso e compatibilidade reais]", !ctx.offer.deliverables.length],
    ["itens-incluidos", "6. Itens incluídos na caixa", ctx.offer.deliverables.join(", ") || "[Listar exatamente o que vai na embalagem]", !ctx.offer.deliverables.length],
    ["frete-prazo", "7. Frete, prazo e disponibilidade", ctx.offer.shippingCents !== null ? `Frete informado: ${formatMoney(ctx.offer.shippingCents, ctx.currency)}` : "[Informar cálculo real de frete e prazo — nunca inventar estoque]", ctx.offer.shippingCents === null],
    ["avaliacoes", "8. Avaliações verificadas", hasProof ? "Avaliações reais de compradores." : "[Ocultar até existirem avaliações reais]", !hasProof],
    ["troca-garantia", "9. Política de troca e garantia", ctx.offer.guaranteeDays ? `${ctx.offer.guaranteeDays} dias — ${ctx.offer.guaranteeConditions}` : "[Informar política real de troca/devolução]", !ctx.offer.guaranteeDays],
    ["faq", "10. Perguntas frequentes", ctx.audience.objections.join("\n") || "[Dúvidas sobre envio, medidas e compatibilidade]", !ctx.audience.objections.length],
  ];
  return items.map(([id, title, content, placeholder], idx) => ({
    order: idx + 1,
    id,
    title,
    purpose: title,
    content,
    placeholder,
    ...(idx === 2 ? { ctaLabel: "Comprar produto" } : {}),
  }));
}

function buildServiceSoftwareSections(ctx: ProductContext, model: "SERVICES" | "SOFTWARE_SUBSCRIPTION"): SalesPageSectionBlueprint[] {
  const isSub = model === "SOFTWARE_SUBSCRIPTION";
  const items: [string, string, string, boolean][] = [
    ["problema-solucao", "1. Problema e solução", `${ctx.offer.problemSolved || "[Problema]"} → ${ctx.offer.solutionPresented || "[Solução]"}`, !ctx.offer.solutionPresented],
    ["funcionamento", "2. Funcionamento e demonstração", ctx.offer.mechanism || "[Demonstração real do fluxo]", !ctx.offer.mechanism],
    ["recursos", "3. Recursos, escopo e integrações", ctx.offer.deliverables.join("\n") || "[Listar recursos/entregas reais]", !ctx.offer.deliverables.length],
    ["planos-recorrencia", isSub ? "4. Planos, limites e recorrência explícita" : "4. Planos, escopo e condições", isSub ? `Cobrança recorrente explícita (${ctx.offer.priceCents ? formatMoney(ctx.offer.priceCents, ctx.currency) : "[preço]"}), limites claros e cancelamento transparente.` : `Investimento: ${ctx.offer.priceCents ? formatMoney(ctx.offer.priceCents, ctx.currency) : "[sob proposta]"}`, !ctx.offer.priceCents],
    ["suporte-seguranca", "5. Suporte, onboarding e segurança", "Informar canais reais de suporte, onboarding e política de privacidade.", false],
    ["cancelamento-termos", "6. Cancelamento e termos", "Exibir regras reais de cancelamento e termos de uso antes da contratação.", false],
    ["faq", "7. Perguntas frequentes", ctx.audience.objections.join("\n") || "[Dúvidas frequentes]", !ctx.audience.objections.length],
  ];
  return items.map(([id, title, content, placeholder], idx) => ({
    order: idx + 1,
    id,
    title,
    purpose: title,
    content,
    placeholder,
    ...(idx === 3 ? { ctaLabel: isSub ? "Escolher plano" : "Solicitar proposta" } : {}),
  }));
}

function buildValidationSections(ctx: ProductContext): SalesPageSectionBlueprint[] {
  return [
    { order: 1, id: "proposta", title: "1. Proposta inicial em validação", purpose: "Apresentar com clareza o problema e a ideia do produto.", content: ctx.offer.solutionPresented || ctx.name, placeholder: !ctx.offer.solutionPresented },
    { order: 2, id: "para-quem", title: "2. Para quem está sendo construído", purpose: "Validar aderência com o público real.", content: ctx.audience.primaryAudience || "[Definir público principal]", placeholder: !ctx.audience.primaryAudience },
    { order: 3, id: "o-que-tera", title: "3. O que está previsto entregar", purpose: "Listar entregáveis planejados sem prometer o que não existe.", content: ctx.offer.deliverables.join("\n") || "[Listar entregáveis previstos]", placeholder: !ctx.offer.deliverables.length },
    { order: 4, id: "lista-interesse", title: "4. Próximo passo transparente", purpose: "Captar interesse real ou direcionar para o checkout de pré-venda se autorizado.", content: "Deixe claro que o produto está em fase de validação.", placeholder: false, ctaLabel: "Tenho interesse" },
  ];
}

/** Modo A: converte o blueprint para SalesPageDocument compatível com seo_pages e gatekeeper existente. */
export function blueprintToSalesDocument(
  ctx: ProductContext,
  blueprint: SalesPageBlueprint,
  opts: { contact?: string; appearance?: "original" | "premium" | "impacto" } = {},
): { document: SalesPageDocument; gatekeeperResult: { block: string[]; warn: string[] } } {
  const checkoutUrl = safeSalesUrl(ctx.offer.checkoutUrl);
  const sections = blueprint.sections
    .filter((s) => !s.placeholder)
    .slice(0, 12)
    .map((s) => ({
      id: s.id.toLowerCase().replace(/[^a-z0-9-]+/g, "-").slice(0, 40) || `sec-${s.order}`,
      title: s.title.slice(0, 180),
      body: s.content.slice(0, 2000),
    }));

  const descriptionBase =
    ctx.offer.solutionPresented ||
    ctx.offer.mainBenefit ||
    `${ctx.name} (${ctx.deliveryFormat}) — estrutura gerada pela Inteligência Criativa NINJA PROMAX.`;

  const document = SalesDocument.parse({
    schema: 1,
    name: ctx.name.slice(0, 120),
    headline: (ctx.offer.mainBenefit ? `${ctx.name}: ${ctx.offer.mainBenefit}` : ctx.name).slice(0, 180),
    description: descriptionBase.padEnd(20, ".").slice(0, 2000),
    sections,
    priceCents: ctx.offer.priceCents && ctx.offer.priceCents > 0 ? ctx.offer.priceCents : null,
    currency: ctx.offer.priceCents ? ctx.currency : null,
    checkoutUrl,
    imageUrl: null,
    rightsConfirmed: false,
    conditions: ctx.offer.guaranteeDays
      ? `Pagamento via checkout seguro. ${ctx.offer.guaranteeDays} dias de garantia. ${ctx.offer.guaranteeConditions}`.trim()
      : "",
    contact: (opts.contact ?? "").trim().slice(0, 200),
    source: "MANUAL",
    appearance: opts.appearance ?? "original",
  });

  return { document, gatekeeperResult: gatekeeper(document) };
}

/** Modo B: gera o prompt técnico completo (24 itens, autocontido) para Claude ou outra IA externa. */
export function buildExportableLandingPagePrompt(
  ctx: ProductContext,
  blueprint: SalesPageBlueprint,
  opts: { palette?: string; typography?: string; contactEmail?: string } = {},
): string {
  const palette = opts.palette?.trim() || "Fundo escuro carbono (#050508), superfícies #0D0E12, contraste claro nítido e acento coerente com o produto";
  const typography = opts.typography?.trim() || "Space Grotesk para títulos e fonte limpa altamente legível no corpo";
  const checkoutLines = blueprint.checkout.plans
    .map((p) => `- ${p.planName}: ${p.priceLabel} · Checkout: ${p.checkoutUrl ?? "[PLACEHOLDER_LINK_CHECKOUT]"}`)
    .join("\n");
  const sectionLines = blueprint.sections
    .map(
      (s) =>
        `${s.order}. ${s.title}\n   Objetivo: ${s.purpose}\n   Conteúdo base: ${s.content.replace(/\n/g, " | ")}${
          s.optionalRule ? `\n   Regra obrigatória: ${s.optionalRule}` : ""
        }`,
    )
    .join("\n");

  const authorizedProofs = ctx.evidences.filter((e) => e.authorized);

  return [
    "Crie uma landing page de vendas completa, mobile-first, em HTML/CSS/JS limpo (ou componente responsivo), para o produto informado abaixo.",
    "Este prompt é 100% autocontido. Utilize EXCLUSIVAMENTE os dados reais fornecidos no contexto.",
    "",
    "=== CONTEXTO REAL DO PRODUTO (24 ITENS) ===",
    `1. Nome: ${ctx.name}`,
    `2. Categoria / Tipo: ${ctx.category} · ${ctx.productKind.replace("_", " ")} · Entrega: ${ctx.deliveryFormat}`,
    `3. Público: ${ctx.audience.primaryAudience || "[PLACEHOLDER: definir público principal]"}`,
    `4. Resultado pretendido (promessa): ${ctx.offer.mainBenefit || "[PLACEHOLDER: definir promessa principal]"}`,
    `5. Oferta / Solução: ${ctx.offer.solutionPresented || "[PLACEHOLDER: descrever oferta]"}`,
    `6. Preços: ${ctx.offer.priceCents ? formatMoney(ctx.offer.priceCents, ctx.currency) : "[PLACEHOLDER: informar preço real]"}`,
    `7. Planos:\n${checkoutLines}`,
    `8. Entregáveis reais: ${ctx.offer.deliverables.length ? ctx.offer.deliverables.join(" | ") : "[PLACEHOLDER: listar entregáveis reais]"}`,
    `9. Bônus reais: ${ctx.offer.realBonuses.length ? ctx.offer.realBonuses.join(" | ") : "Nenhum bônus informado (não inventar)"}`,
    `10. Garantia: ${ctx.offer.guaranteeDays ? `${ctx.offer.guaranteeDays} dias. ${ctx.offer.guaranteeConditions}` : "[PLACEHOLDER: informar garantia real ou omitir seção]"}`,
    `11. Provas disponíveis: ${
      authorizedProofs.length
        ? authorizedProofs.map((e) => `${e.summary} (fonte: ${e.source})`).join(" | ")
        : "NENHUMA PROVA CADASTRADA — criar espaço reservado claramente marcado ou ocultar seção."
    }`,
    `12. Arquitetura escolhida pelo NINJA PROMAX: ${blueprint.modelLabel} (${blueprint.routingJustification})`,
    `13. Copy e estrutura seção por seção:\n${sectionLines}`,
    "14. Direção visual: Interface profissional, moderna, alta legibilidade mobile-first, hierarquia clara e CTAs distribuídos estrategicamente.",
    `15. Paleta de cores: ${palette}`,
    `16. Tipografia: ${typography}`,
    "17. Imagens necessárias: mockup fiel do produto, demonstração em uso real e ícones limpos (nunca simular software inexistente).",
    "18. CTA: Botões claros levando para a seção de oferta ou para os links de checkout fornecidos.",
    `19. Links de checkout fornecidos:\n${checkoutLines}`,
    "20. Requisitos técnicos: código limpo, sem dependências quebradas, carregamento rápido e sem scripts suspeitos.",
    "21. Responsividade: validar layout em celular (390px), tablet (768px) e desktop (1280px) sem rolagem horizontal.",
    "22. SEO: título único, meta description, hierarquia semântica (um único H1, H2 por seção) e alt em todas as imagens.",
    "23. Acessibilidade: contraste mínimo AA, botões com altura mínima de 44px, navegação por teclado e FAQ em sanfona acessível.",
    "24. Critérios de validação: checar se todos os placeholders estão visíveis, se nenhum dado foi inventado e se os links apontam para os destinos fornecidos.",
    "",
    "=== REGRAS INEGOCIÁVEIS DE INTEGRIDADE COMERCIAL ===",
    "NÃO INVENTE em nenhuma hipótese:",
    "- Resultados, depoimentos, avaliações, estrelas ou número de clientes;",
    "- Descontos, preços anteriores riscados ('de/por'), prazos ou escassez/cronômetro falso;",
    "- Bônus, garantias, autoridade, credenciais ou funcionalidades inexistentes;",
    "- Roleta enganosa ou bloqueio de saída (se houver upsell, botão 'Não, obrigado' sempre visível).",
    "Quando faltar alguma informação, crie um placeholder claramente identificado.",
    `Contato público no rodapé: ${opts.contactEmail?.trim() || "[PLACEHOLDER_CONTATO_PUBLICO]"}`,
    "Não publicar a página nem processar pagamentos sem autorização explícita do dono.",
  ].join("\n");
}