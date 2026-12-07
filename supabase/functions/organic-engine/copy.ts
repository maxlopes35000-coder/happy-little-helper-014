export type Offer = {
  product: string;
  audience: string;
  pain: string;
  outcome: string;
  price?: string | null;
  link: string;
  proof?: string | null;
  niche?: string | null;
};

export type PageSpec = {
  page_type: "oferta" | "guia" | "comparacao" | "erros" | "faq" | "isca";
  slug: string;
  title: string;
  meta_description: string;
  h1: string;
  body_md: string;
  faq: Array<{ q: string; a: string }>;
  keywords: string[];
  schema: Record<string, unknown>;
};

export type ContentItem = {
  platform: string;
  angle: string;
  hook: string;
  script: string;
  caption: string;
  hashtags: string[];
  cta: string;
};

const lower = (v: string) => v.trim().toLowerCase();

export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function priceNumber(price?: string | null): string | null {
  if (!price) return null;
  const cleaned = price.replace(/[^\d,.]/g, "").replace(/\.(?=\d{3}\b)/g, "").replace(",", ".");
  const n = Number(cleaned);
  return Number.isFinite(n) && n > 0 ? n.toFixed(2) : null;
}

function faqFor(offer: Offer): Array<{ q: string; a: string }> {
  const base = [
    {
      q: `Funciona para quem está começando em ${offer.niche ?? "negócios digitais"}?`,
      a: `Sim. O ${offer.product} foi pensado para ${lower(offer.audience)} que querem ${lower(offer.outcome)} sem depender de anúncios pagos. Você aplica no seu ritmo.`,
    },
    {
      q: "Preciso investir em tráfego pago?",
      a: "Não. O acesso é imediato e o material foi feito para gerar resultado com conteúdo orgânico, indicação e busca no Google. Tráfego pago é opcional, nunca obrigatório.",
    },
    {
      q: "Quanto tempo leva para ver resultado?",
      a: "Depende da sua constância. Quem publica todos os dias costuma ver os primeiros resultados entre 7 e 30 dias. O plano já entrega o calendário pronto para você não travar.",
    },
    {
      q: `Serve para ${lower(offer.audience)}?`,
      a: `Foi desenhado exatamente para esse público: ${lower(offer.audience)} que sofrem com ${lower(offer.pain)} e querem ${lower(offer.outcome)}.`,
    },
    {
      q: "Como recebo o acesso?",
      a: `O acesso é digital e liberado logo após a confirmação. Você recebe o link por e-mail e pode começar em minutos.`,
    },
  ];
  return base;
}

function productSchema(offer: Offer, faq: Array<{ q: string; a: string }>): Record<string, unknown> {
  const price = priceNumber(offer.price);
  const product: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: offer.product,
    description: `${offer.product} para ${lower(offer.audience)} que querem ${lower(offer.outcome)}.`,
    brand: { "@type": "Brand", name: offer.product },
    offers: price
      ? {
          "@type": "Offer",
          price,
          priceCurrency: "BRL",
          url: offer.link,
          availability: "https://schema.org/InStock",
        }
      : { "@type": "Offer", url: offer.link, availability: "https://schema.org/InStock" },
  };
  return {
    "@context": "https://schema.org",
    "@graph": [
      product,
      {
        "@type": "FAQPage",
        mainEntity: faq.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
    ],
  };
}

function faqBlock(faq: Array<{ q: string; a: string }>): string {
  return faq.map((item) => `### ${item.q}\n\n${item.a}`).join("\n\n");
}

function ctaLine(offer: Offer): string {
  return `**[Quero o ${offer.product} agora →](${offer.link})**`;
}

/* ------------------------------------------------------------------ */
/* Páginas SEO                                                         */
/* ------------------------------------------------------------------ */

export function buildPages(offer: Offer): PageSpec[] {
  const faq = faqFor(offer);
  const schema = productSchema(offer, faq);
  const price = offer.price ? ` por ${offer.price}` : "";
  const proof = offer.proof ? `\n\n> ${offer.proof}\n` : "";

  const pages: PageSpec[] = [];

  pages.push({
    page_type: "oferta",
    slug: slugify(`${offer.product} para ${offer.audience}`),
    title: `${offer.product}${price} — ${offer.outcome}`.slice(0, 60),
    meta_description: `Conheça o ${offer.product}: feito para ${lower(offer.audience)} que querem ${lower(offer.outcome)} sem depender de anúncios.`.slice(0, 155),
    h1: `${offer.product}: ${offer.outcome} sem pagar tráfego`,
    keywords: [lower(offer.product), lower(offer.outcome), lower(offer.pain)],
    faq,
    schema,
    body_md: [
      `## ${offer.pain} não precisa ser o seu normal`,
      `Se você é ${lower(offer.audience)}, sabe como é: ${lower(offer.pain)}. O problema quase nunca é esforço — é falta de um caminho pronto.`,
      `## O que muda com o ${offer.product}`,
      `O ${offer.product} entrega um passo a passo para ${lower(offer.outcome)}, com material de aplicação direta e calendário de conteúdo.`,
      proof,
      `## Para quem é`,
      `- ${lower(offer.audience)} que querem resultado sem queimar dinheiro em anúncio`,
      `- Quem já tentou sozinho e travou na parte de divulgação`,
      `- Quem precisa de um plano simples de seguir todos os dias`,
      `## O que você recebe`,
      `- Acesso imediato ao ${offer.product}`,
      `- Plano de conteúdo orgânico pronto para copiar`,
      `- Modelos de página, mensagem e oferta`,
      `- Atualizações incluídas`,
      `## Perguntas frequentes`,
      faqBlock(faq),
      ctaLine(offer),
    ].join("\n\n"),
  });

  const guides: Array<[string, string]> = [
    ["como", `Como ${lower(offer.outcome)} sem gastar com anúncios`],
    ["passo-a-passo", `Passo a passo para ${lower(offer.outcome)} usando o ${offer.product}`],
    ["7-dias", `Plano de 7 dias para ${lower(offer.outcome)}`],
  ];

  for (const [key, h1] of guides) {
    pages.push({
      page_type: "guia",
      slug: slugify(`${key}-${offer.outcome}`),
      title: h1.slice(0, 60),
      meta_description: `${h1}. Guia direto para ${lower(offer.audience)}, com o ${offer.product}.`.slice(0, 155),
      h1,
      keywords: [lower(`como ${offer.outcome}`), lower(offer.product), lower(offer.pain)],
      faq,
      schema,
      body_md: [
        `## Por que a maioria trava`,
        `Quem é ${lower(offer.audience)} costuma começar pelo lugar errado: anúncio antes de oferta, oferta antes de público. O resultado é gasto sem retorno.`,
        `## O caminho que funciona`,
        `1. Defina o problema que você resolve (${lower(offer.pain)}).`,
        `2. Escolha um canal orgânico e publique todos os dias.`,
        `3. Use uma oferta clara e um link rastreável.`,
        `4. Só depois pense em acelerar com mídia.`,
        `## O atalho`,
        `O ${offer.product} já entrega esse caminho montado: páginas, conteúdo e calendário. Você executa, não improvisa.`,
        proof,
        `## Perguntas frequentes`,
        faqBlock(faq),
        ctaLine(offer),
      ].join("\n\n"),
    });
  }

  const comparisons: Array<[string, string]> = [
    ["fazer-sozinho", `Vale mais a pena fazer sozinho ou usar o ${offer.product}?`],
    ["planilha", `${offer.product} ou planilha grátis: o que rende mais?`],
    ["agencia", `${offer.product} ou contratar agência?`],
  ];

  for (const [key, h1] of comparisons) {
    pages.push({
      page_type: "comparacao",
      slug: slugify(`${key}-${offer.product}`),
      title: h1.slice(0, 60),
      meta_description: `Comparação honesta: ${h1}`.slice(0, 155),
      h1,
      keywords: [lower(`${offer.product} vale a pena`), lower(`${offer.product} ou agencia`)],
      faq,
      schema,
      body_md: [
        `## O critério certo`,
        `A pergunta não é "qual é mais barato", é "qual me leva a ${lower(offer.outcome)} com menos tentativa e erro".`,
        `## Fazer sozinho`,
        `Custa tempo e algumas semanas de teste. Funciona, desde que você tenha método.`,
        `## Contratar agência`,
        `Resolve execução, mas exige orçamento recorrente e às vezes trava em contrato.`,
        `## Usar o ${offer.product}`,
        `Você paga uma vez${price ? ` (${offer.price})` : ""} e fica com o processo na mão. É o meio-termo entre improvisar e terceirizar tudo.`,
        proof,
        `## Perguntas frequentes`,
        faqBlock(faq),
        ctaLine(offer),
      ].join("\n\n"),
    });
  }

  pages.push({
    page_type: "erros",
    slug: slugify(`erros-que-impedem-${offer.outcome}`),
    title: `3 erros que impedem ${lower(offer.outcome)}`.slice(0, 60),
    meta_description: `Os erros mais comuns de ${lower(offer.audience)} e como o ${offer.product} resolve.`.slice(0, 155),
    h1: `3 erros que impedem você de ${lower(offer.outcome)}`,
    keywords: [lower(`erros ${offer.outcome}`), lower(offer.pain)],
    faq,
    schema,
    body_md: [
      `## Erro 1 — divulgar sem oferta clara`,
      `Se a pessoa não entende em 5 segundos o que ela ganha, ela passa.`,
      `## Erro 2 — depender só de indicação`,
      `Indicação é ótima, mas imprevisível. Você precisa de um canal que funcione todos os dias.`,
      `## Erro 3 — começar pelo anúncio`,
      `Anúncio amplifica o que já funciona. Se a oferta não converte, ele só acelera o prejuízo.`,
      `## A correção`,
      `O ${offer.product} resolve os três: oferta pronta, plano de conteúdo e link rastreável.`,
      proof,
      `## Perguntas frequentes`,
      faqBlock(faq),
      ctaLine(offer),
    ].join("\n\n"),
  });

  pages.push({
    page_type: "faq",
    slug: slugify(`${offer.product}-perguntas-frequentes`),
    title: `${offer.product}: perguntas frequentes`.slice(0, 60),
    meta_description: `Tire as dúvidas sobre o ${offer.product} antes de começar.`.slice(0, 155),
    h1: `Perguntas frequentes sobre o ${offer.product}`,
    keywords: [lower(`${offer.product} funciona`), lower(`${offer.product} é bom`)],
    faq,
    schema,
    body_md: [`## Tudo o que você precisa saber`, faqBlock(faq), ctaLine(offer)].join("\n\n"),
  });

  pages.push({
    page_type: "isca",
    slug: slugify(`checklist-${offer.outcome}`),
    title: `Checklist grátis: ${offer.outcome}`.slice(0, 60),
    meta_description: `Baixe o checklist gratuito para ${lower(offer.outcome)} e receba o próximo passo.`.slice(0, 155),
    h1: `Checklist gratuito para ${lower(offer.outcome)}`,
    keywords: [lower(`checklist ${offer.outcome}`), lower(`como ${offer.outcome}`)],
    faq,
    schema,
    body_md: [
      `## O que tem no checklist`,
      `- O erro que mais custa caro para ${lower(offer.audience)}`,
      `- O checklist de 7 passos para ${lower(offer.outcome)}`,
      `- O modelo de mensagem que abre conversa`,
      `- O próximo passo para vender sem anúncio`,
      `Preencha seu e-mail e receba o material na hora.`,
      ctaLine(offer),
    ].join("\n\n"),
  });

  return pages;
}

/* ------------------------------------------------------------------ */
/* Conteúdo curto                                                      */
/* ------------------------------------------------------------------ */

const VIDEO_PLATFORMS = ["tiktok", "reels", "shorts"];
const TEXT_PLATFORMS = ["linkedin", "x", "telegram", "whatsapp"];

type Angle = {
  id: string;
  build: (offer: Offer) => Omit<ContentItem, "platform" | "angle">;
};

const angles: Angle[] = [
  {
    id: "dor",
    build: (o) => ({
      hook: `Se você é ${lower(o.audience)} e ainda sofre com ${lower(o.pain)}, para tudo.`,
      script: `[0-3s] ${`Se você é ${lower(o.audience)} e ainda sofre com ${lower(o.pain)}, para tudo.`}\n[3-12s] O problema não é você. É que ninguém te mostrou o caminho certo.\n[12-20s] O ${o.product} faz exatamente isso: transforma ${lower(o.pain)} em ${lower(o.outcome)}.\n[20-25s] Link na bio. Começa hoje.`,
      caption: `Cansado de ${lower(o.pain)}? O ${o.product} foi feito para ${lower(o.audience)} que querem ${lower(o.outcome)}.`,
      hashtags: hashtags(o),
      cta: "Link na bio",
    }),
  },
  {
    id: "mito",
    build: (o) => ({
      hook: `Mentira que contam para ${lower(o.audience)}: "precisa pagar tráfego para vender".`,
      script: `[0-3s] Mentira que contam para ${lower(o.audience)}.\n[3-12s] Dá para vender com conteúdo orgânico. O que não dá é improvisar.\n[12-20s] O ${o.product} entrega o plano pronto para ${lower(o.outcome)}.\n[20-25s] Comenta "quero" que eu te mostro.`,
      caption: `Tráfego pago é acelerador, não pré-requisito. O ${o.product} te dá o plano orgânico.`,
      hashtags: hashtags(o),
      cta: "Comenta QUERO",
    }),
  },
  {
    id: "erro",
    build: (o) => ({
      hook: `O erro que trava ${lower(o.audience)}: começar pelo anúncio.`,
      script: `[0-3s] O erro que mais trava ${lower(o.audience)}.\n[3-12s] Começar pelo anúncio antes de ter oferta e conteúdo.\n[12-20s] O ${o.product} corrige isso na ordem certa: oferta, conteúdo, depois escala.\n[20-25s] Link na bio.`,
      caption: `Antes de gastar 1 real em anúncio, arruma a oferta. O ${o.product} já te dá ela pronta.`,
      hashtags: hashtags(o),
      cta: "Link na bio",
    }),
  },
  {
    id: "tutorial",
    build: (o) => ({
      hook: `Como ${lower(o.outcome)} em 3 passos.`,
      script: `[0-3s] Como ${lower(o.outcome)} em 3 passos.\n[3-12s] Um: fala da dor real. Dois: mostra o resultado. Três: dá um próximo passo claro.\n[12-20s] Se quiser o passo a passo completo, o ${o.product} entrega de graça no material.\n[20-25s] Link na bio.`,
      caption: `3 passos para ${lower(o.outcome)}. O passo a passo completo está no ${o.product}.`,
      hashtags: hashtags(o),
      cta: "Link na bio",
    }),
  },
  {
    id: "bastidor",
    build: (o) => ({
      hook: `O que ninguém mostra sobre ${lower(o.outcome)}.`,
      script: `[0-3s] O que ninguém mostra sobre ${lower(o.outcome)}.\n[3-12s] Não é talento. É repetição com método.\n[12-20s] O ${o.product} é o método. Você só executa.\n[20-25s] Link na bio.`,
      caption: `Resultado não vem de sorte. Vem de método. O ${o.product} é o atalho.`,
      hashtags: hashtags(o),
      cta: "Link na bio",
    }),
  },
  {
    id: "oferta",
    build: (o) => ({
      hook: `O ${o.product} custa ${o.price ?? "menos que um jantar"} e resolve ${lower(o.pain)}.`,
      script: `[0-3s] O ${o.product} custa ${o.price ?? "menos que um jantar"}.\n[3-12s] E resolve ${lower(o.pain)} para ${lower(o.audience)}.\n[12-20s] Acesso imediato, aplicação no mesmo dia.\n[20-25s] Link na bio.`,
      caption: `${o.product}${o.price ? ` por ${o.price}` : ""}. Para ${lower(o.audience)} que querem ${lower(o.outcome)}.`,
      hashtags: hashtags(o),
      cta: "Link na bio",
    }),
  },
  {
    id: "prova",
    build: (o) => ({
      hook: o.proof ? o.proof : `O que muda quando você aplica o ${o.product}.`,
      script: `[0-3s] ${o.proof ?? `O que muda quando você aplica o ${o.product}`}.\n[3-12s] O caminho é o mesmo: oferta clara, conteúdo diário, link rastreável.\n[12-20s] O ${o.product} entrega tudo montado.\n[20-25s] Link na bio.`,
      caption: o.proof ?? `O ${o.product} organiza o caminho para ${lower(o.outcome)}.`,
      hashtags: hashtags(o),
      cta: "Link na bio",
    }),
  },
  {
    id: "urgencia",
    build: (o) => ({
      hook: `Enquanto o ${o.product} estiver com ${o.price ?? "essa condição"}, aproveita.`,
      script: `[0-3s] A condição do ${o.product} não vai ficar para sempre.\n[3-12s] ${o.price ? `Hoje está ${o.price}.` : "Hoje está no valor de entrada."}\n[12-20s] Se ${lower(o.pain)} ainda é seu problema, esse é o atalho.\n[20-25s] Link na bio.`,
      caption: `Última chamada para o ${o.product}${o.price ? ` por ${o.price}` : ""}.`,
      hashtags: hashtags(o),
      cta: "Link na bio",
    }),
  },
];

function hashtags(offer: Offer): string[] {
  const base = [offer.niche ?? "", offer.product, offer.outcome, offer.pain, "rendaextra", "negociosdigitais"]
    .filter(Boolean)
    .map((v) => slugify(v).replace(/-/g, ""))
    .filter((v) => v.length > 2);
  return [...new Set(base)].slice(0, 8);
}

export function buildContent(offer: Offer): ContentItem[] {
  const items: ContentItem[] = [];

  for (const angle of angles) {
    if (angle.id === "prova" && !offer.proof) continue;
    const body = angle.build(offer);
    for (const platform of VIDEO_PLATFORMS) {
      items.push({ ...body, platform, angle: angle.id });
    }
  }

  const textAngles = angles.filter((a) => ["dor", "mito", "oferta", "tutorial"].includes(a.id));
  for (const angle of textAngles) {
    const body = angle.build(offer);
    for (const platform of TEXT_PLATFORMS) {
      items.push({
        ...body,
        platform,
        angle: angle.id,
        script: `${body.hook}\n\n${body.caption}\n\n${body.cta}: ${offer.link}`,
      });
    }
  }

  return items;
}

export function scheduleItems(
  items: ContentItem[],
  startISO: string,
  perDay = 2,
): Array<ContentItem & { scheduled_for: string }> {
  const start = new Date(startISO);
  const times = ["09:00", "12:30", "19:00"];
  return items.map((item, index) => {
    const day = Math.floor(index / perDay);
    const slot = index % perDay;
    const date = new Date(start);
    date.setUTCDate(date.getUTCDate() + day);
    const [hh, mm] = times[slot % times.length].split(":").map(Number);
    date.setUTCHours(hh - 3, mm, 0, 0);
    return { ...item, scheduled_for: date.toISOString() };
  });
}

export function sitemapXml(host: string, slugs: string[]): string {
  const base = host.startsWith("http") ? host.replace(/\/$/, "") : `https://${host.replace(/\/$/, "")}`;
  const urls = slugs
    .map((slug) => `  <url><loc>${base}/${slug}</loc><changefreq>weekly</changefreq></url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;
}
