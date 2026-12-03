import { normalizeSourceUrl } from "./opportunity-freshness";
export type OpportunityOrigin = "OBSERVADO" | "HIPÓTESE" | "SUGESTÃO DE CRIAÇÃO";
export type ProductKind = "digital" | "fisico_afiliado";
export type ComplexityLevel = "baixa" | "media" | "alta";
export type CompetitionLevel = "baixa" | "media" | "alta" | "sem_evidencia";
export type PriceBand = "ate_47" | "48_97" | "98_197" | "acima_197" | "nao_observado";

export const CATALOG_CATEGORIES = [
  "Infoprodutos", "E-books", "Guias práticos", "Cursos", "Mini cursos",
  "Planilhas", "Templates", "Checklists", "Kits digitais", "Materiais educativos",
  "Transformação pessoal", "Produtividade", "Negócios", "Organização",
  "Desenvolvimento profissional", "Hobbies", "Produtos físicos de baixo ticket",
  "Complementares e acessórios", "Sazonais", "Evergreen",
] as const;
export type CatalogCategory = (typeof CATALOG_CATEGORIES)[number];

export const PAIN_OPTIONS = [
  "Falta de tempo", "Falta de dinheiro", "Falta de organização", "Dificuldade de aprendizagem",
  "Dificuldade profissional", "Baixa produtividade", "Dificuldade de vender",
  "Dificuldade de emagrecimento", "Falta de conhecimento técnico",
  "Dificuldade de iniciar um projeto", "Dificuldade de manter consistência",
] as const;

export const DESIRE_OPTIONS = [
  "Ganhar produtividade", "Aprender uma habilidade", "Economizar tempo",
  "Organizar a rotina", "Melhorar resultados profissionais", "Desenvolver um negócio",
  "Aprender a utilizar ferramentas", "Melhorar conhecimentos", "Resolver problemas específicos",
] as const;

export const STRATEGY_OPTIONS = [
  "Low ticket", "Oferta principal", "Order bump", "Upsell", "Downsell",
  "Produto complementar", "Produto recorrente", "Produto de entrada", "Produto sazonal", "Evergreen",
] as const;

export const QUICK_FILTERS = [
  { id: "mais_promissoras", label: "Mais promissoras" },
  { id: "menor_complexidade", label: "Menor complexidade" },
  { id: "baixa_concorrencia", label: "Baixa concorrência observada" },
  { id: "mais_sinais", label: "Mais sinais independentes" },
  { id: "sazonais", label: "Ofertas sazonais" },
  { id: "evergreen", label: "Evergreen" },
  { id: "digitais", label: "Produtos digitais" },
  { id: "fisicos", label: "Produtos físicos (afiliado)" },
  { id: "pouco_exploradas", label: "Pouco exploradas" },
] as const;
export type QuickFilterId = (typeof QUICK_FILTERS)[number]["id"];

export interface CatalogOpportunity {
  id: string;
  dedupeKey: string;
  title: string;
  origin: OpportunityOrigin;
  sourceLabel: string;
  sourceUrl?: string;
  observedAt?: string;
  /** Other sources that observed the same product (merged, never counted as separate opportunities). */
  alsoSeenIn?: string[];
  evidenceNote: string;
  category: CatalogCategory;
  productKind: ProductKind;
  format: string;
  audience: string;
  ageRange: string;
  profession: string;
  knowledgeLevel: "iniciante" | "intermediario" | "avancado";
  country: string;
  language: string;
  pain: string;
  desire: string;
  strategy: string;
  isSeasonal: boolean;
  isEvergreen: boolean;
  complexity: ComplexityLevel;
  creationTime: string;
  priceBand: PriceBand;
  observedPriceLabel?: string;
  competition: CompetitionLevel;
  independentSignals: number;
  differentiationPotential: "alto" | "medio" | "baixo";
  promiseDraft: string;
  risks: string[];
}

export interface CatalogFilters {
  query: string;
  origin: "" | OpportunityOrigin;
  category: string;
  productKind: "" | ProductKind;
  ageRange: string;
  knowledgeLevel: string;
  country: string;
  language: string;
  pain: string;
  desire: string;
  strategy: string;
  complexity: "" | ComplexityLevel;
  priceBand: "" | PriceBand;
  quick: QuickFilterId | "";
}

export const EMPTY_CATALOG_FILTERS: CatalogFilters = {
  query: "", origin: "", category: "", productKind: "", ageRange: "",
  knowledgeLevel: "", country: "", language: "", pain: "", desire: "",
  strategy: "", complexity: "", priceBand: "", quick: "",
};

const norm = (v: string) =>
  v.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();

type CategoryBlueprint = {
  category: CatalogCategory;
  kind: ProductKind;
  format: string;
  complexity: ComplexityLevel;
  creationTime: string;
  priceBand: PriceBand;
  seasonal: boolean;
  evergreen: boolean;
  strategy: string;
  differentiation: "alto" | "medio" | "baixo";
};

const CATEGORY_BLUEPRINTS: readonly CategoryBlueprint[] = [
  { category: "Infoprodutos", kind: "digital", format: "Infoproduto modular PDF + guia", complexity: "media", creationTime: "5 a 10 dias", priceBand: "48_97", seasonal: false, evergreen: true, strategy: "Oferta principal", differentiation: "alto" },
  { category: "E-books", kind: "digital", format: "E-book ilustrado em PDF", complexity: "baixa", creationTime: "3 a 5 dias", priceBand: "ate_47", seasonal: false, evergreen: true, strategy: "Low ticket", differentiation: "medio" },
  { category: "Guias práticos", kind: "digital", format: "Guia passo a passo em PDF", complexity: "baixa", creationTime: "2 a 4 dias", priceBand: "ate_47", seasonal: false, evergreen: true, strategy: "Produto de entrada", differentiation: "alto" },
  { category: "Cursos", kind: "digital", format: "Curso gravado + apostila", complexity: "alta", creationTime: "15 a 30 dias", priceBand: "acima_197", seasonal: false, evergreen: true, strategy: "Upsell", differentiation: "alto" },
  { category: "Mini cursos", kind: "digital", format: "Mini curso objetivo em 5 aulas", complexity: "media", creationTime: "5 a 8 dias", priceBand: "48_97", seasonal: false, evergreen: true, strategy: "Low ticket", differentiation: "alto" },
  { category: "Planilhas", kind: "digital", format: "Planilha editável + manual", complexity: "baixa", creationTime: "2 a 4 dias", priceBand: "ate_47", seasonal: false, evergreen: true, strategy: "Order bump", differentiation: "alto" },
  { category: "Templates", kind: "digital", format: "Pacote de templates editáveis", complexity: "baixa", creationTime: "2 a 3 dias", priceBand: "ate_47", seasonal: false, evergreen: true, strategy: "Order bump", differentiation: "alto" },
  { category: "Checklists", kind: "digital", format: "Checklist imprimível + roteiro", complexity: "baixa", creationTime: "1 a 2 dias", priceBand: "ate_47", seasonal: false, evergreen: true, strategy: "Downsell", differentiation: "medio" },
  { category: "Kits digitais", kind: "digital", format: "Kit digital com múltiplas peças", complexity: "media", creationTime: "4 a 7 dias", priceBand: "48_97", seasonal: false, evergreen: true, strategy: "Oferta principal", differentiation: "alto" },
  { category: "Materiais educativos", kind: "digital", format: "Caderno educativo imprimível", complexity: "media", creationTime: "4 a 7 dias", priceBand: "ate_47", seasonal: false, evergreen: true, strategy: "Low ticket", differentiation: "alto" },
  { category: "Transformação pessoal", kind: "digital", format: "Caderno de rotina e hábitos", complexity: "baixa", creationTime: "3 a 5 dias", priceBand: "ate_47", seasonal: false, evergreen: true, strategy: "Low ticket", differentiation: "medio" },
  { category: "Produtividade", kind: "digital", format: "Sistema prático de execução", complexity: "baixa", creationTime: "3 a 5 dias", priceBand: "48_97", seasonal: false, evergreen: true, strategy: "Oferta principal", differentiation: "alto" },
  { category: "Negócios", kind: "digital", format: "Playbook comercial + modelos", complexity: "media", creationTime: "5 a 10 dias", priceBand: "98_197", seasonal: false, evergreen: true, strategy: "Oferta principal", differentiation: "alto" },
  { category: "Organização", kind: "digital", format: "Planner estruturado + checklist", complexity: "baixa", creationTime: "2 a 4 dias", priceBand: "ate_47", seasonal: false, evergreen: true, strategy: "Produto complementar", differentiation: "medio" },
  { category: "Desenvolvimento profissional", kind: "digital", format: "Guia de carreira + modelos práticos", complexity: "media", creationTime: "4 a 7 dias", priceBand: "48_97", seasonal: false, evergreen: true, strategy: "Produto de entrada", differentiation: "alto" },
  { category: "Hobbies", kind: "digital", format: "Guia iniciante + projetos práticos", complexity: "baixa", creationTime: "3 a 6 dias", priceBand: "ate_47", seasonal: false, evergreen: true, strategy: "Low ticket", differentiation: "medio" },
  { category: "Produtos físicos de baixo ticket", kind: "fisico_afiliado", format: "Vitrine de afiliado (sem estoque próprio)", complexity: "baixa", creationTime: "1 a 2 dias", priceBand: "ate_47", seasonal: false, evergreen: true, strategy: "Produto de entrada", differentiation: "medio" },
  { category: "Complementares e acessórios", kind: "fisico_afiliado", format: "Kit complementar de afiliado", complexity: "baixa", creationTime: "1 a 2 dias", priceBand: "48_97", seasonal: false, evergreen: true, strategy: "Produto complementar", differentiation: "medio" },
  { category: "Sazonais", kind: "digital", format: "Kit temático sazonal em PDF", complexity: "baixa", creationTime: "2 a 4 dias", priceBand: "ate_47", seasonal: true, evergreen: false, strategy: "Produto sazonal", differentiation: "alto" },
  { category: "Evergreen", kind: "digital", format: "Clube ou pacote contínuo evergreen", complexity: "media", creationTime: "5 a 9 dias", priceBand: "48_97", seasonal: false, evergreen: true, strategy: "Produto recorrente", differentiation: "alto" },
];

type NicheAxis = {
  slug: string;
  label: string;
  audience: string;
  ageRange: string;
  profession: string;
  level: "iniciante" | "intermediario" | "avancado";
  country: string;
  language: string;
  pain: (typeof PAIN_OPTIONS)[number];
  desire: (typeof DESIRE_OPTIONS)[number];
  promise: string;
};

const NICHE_AXES: readonly NicheAxis[] = [
  { slug: "rotina-solo", label: "Rotina de Empreendedor Solo", audience: "Autônomos e MEIs", ageRange: "25–44", profession: "Autônomo / MEI", level: "iniciante", country: "BR", language: "pt-BR", pain: "Falta de tempo", desire: "Organizar a rotina", promise: "Estruturar a semana comercial em blocos curtos sem sobrecarga." },
  { slug: "financas-simples", label: "Controle Financeiro Pessoal", audience: "Trabalhadores CLT e famílias", ageRange: "25–44", profession: "CLT / Serviços", level: "iniciante", country: "BR", language: "pt-BR", pain: "Falta de dinheiro", desire: "Organizar a rotina", promise: "Enxergar entradas, contas fixas e metas mensais com clareza." },
  { slug: "estudos-concurso", label: "Planejamento de Estudos", audience: "Estudantes e concurseiros", ageRange: "18–34", profession: "Estudante", level: "intermediario", country: "BR", language: "pt-BR", pain: "Dificuldade de manter consistência", desire: "Aprender uma habilidade", promise: "Criar ciclos de revisão espaçada com metas diárias viáveis." },
  { slug: "vendas-whatsapp", label: "Atendimento e Vendas pelo WhatsApp", audience: "Pequenos lojistas e prestadores", ageRange: "25–54", profession: "Comerciante", level: "iniciante", country: "BR", language: "pt-BR", pain: "Dificuldade de vender", desire: "Desenvolver um negócio", promise: "Responder dúvidas com roteiros claros e acompanhamento organizado." },
  { slug: "casa-organizada", label: "Organização Doméstica Prática", audience: "Pais e responsáveis com rotina corrida", ageRange: "25–54", profession: "Família / Casa", level: "iniciante", country: "BR", language: "pt-BR", pain: "Falta de organização", desire: "Economizar tempo", promise: "Reduzir retrabalho diário com checklists semanais simples." },
  { slug: "excel-trabalho", label: "Planilhas Práticas para Escritório", audience: "Assistentes e analistas", ageRange: "18–44", profession: "Administrativo", level: "iniciante", country: "BR", language: "pt-BR", pain: "Falta de conhecimento técnico", desire: "Aprender a utilizar ferramentas", promise: "Dominar fórmulas e painéis úteis no dia a dia de trabalho." },
  { slug: "ingles-viagem", label: "Inglês Prático para Situações Reais", audience: "Adultos em transição profissional", ageRange: "25–44", profession: "Profissional corporativo", level: "iniciante", country: "BR", language: "pt-BR", pain: "Dificuldade de aprendizagem", desire: "Aprender uma habilidade", promise: "Praticar diálogos frequentes em blocos de 15 minutos por dia." },
  { slug: "alimentacao-semana", label: "Planejamento de Refeições da Semana", audience: "Pessoas buscando rotina alimentar estável", ageRange: "25–54", profession: "Geral", level: "iniciante", country: "BR", language: "pt-BR", pain: "Dificuldade de emagrecimento", desire: "Organizar a rotina", promise: "Montar lista de compras e cardápio semanal sem improviso." },
  { slug: "primeiro-negocio", label: "Validação do Primeiro Projeto Digital", audience: "Iniciantes em projetos online", ageRange: "18–44", profession: "Criador iniciante", level: "iniciante", country: "BR", language: "pt-BR", pain: "Dificuldade de iniciar um projeto", desire: "Desenvolver um negócio", promise: "Tirar uma ideia do papel com etapas pequenas e verificáveis." },
  { slug: "curriculo-entrevista", label: "Currículo e Preparação para Entrevistas", audience: "Profissionais em busca de recolocação", ageRange: "18–44", profession: "Candidato a vaga", level: "iniciante", country: "BR", language: "pt-BR", pain: "Dificuldade profissional", desire: "Melhorar resultados profissionais", promise: "Apresentar experiências com clareza e responder perguntas difíceis." },
  { slug: "foco-profundo", label: "Gestão de Foco sem Distrações", audience: "Profissionais remotos", ageRange: "25–44", profession: "Trabalho remoto", level: "intermediario", country: "BR", language: "pt-BR", pain: "Baixa produtividade", desire: "Ganhar produtividade", promise: "Separar prioridades reais de tarefas urgentes durante o expediente." },
  { slug: "atividades-infantis", label: "Atividades Educativas sem Telas", audience: "Pais e educadores de crianças 4–9 anos", ageRange: "25–44", profession: "Pais / Educadores", level: "iniciante", country: "BR", language: "pt-BR", pain: "Falta de tempo", desire: "Resolver problemas específicos", promise: "Oferecer tarefas imprimíveis educativas prontas para imprimir." },
  { slug: "conteudo-organico", label: "Calendário de Conteúdo Orgânico", audience: "Criadores e pequenos negócios", ageRange: "18–44", profession: "Marketing / Criador", level: "intermediario", country: "BR", language: "pt-BR", pain: "Dificuldade de manter consistência", desire: "Desenvolver um negócio", promise: "Planejar pautas semanais adaptadas a cada canal sem travar." },
  { slug: "freelancer-propostas", label: "Propostas e Precificação para Freelancers", audience: "Designers, redatores e devs autônomos", ageRange: "22–44", profession: "Freelancer", level: "intermediario", country: "BR", language: "pt-BR", pain: "Dificuldade de vender", desire: "Melhorar resultados profissionais", promise: "Apresentar escopo, prazos e valor com clareza para clientes." },
  { slug: "ia-no-trabalho", label: "Prompts Úteis para Rotina de Trabalho", audience: "Profissionais de escritório e gestores", ageRange: "25–54", profession: "Gestor / Analista", level: "iniciante", country: "BR", language: "pt-BR", pain: "Falta de conhecimento técnico", desire: "Aprender a utilizar ferramentas", promise: "Usar assistentes de texto para revisar documentos e organizar tarefas." },
  { slug: "fotografia-celular", label: "Fotografia de Produto com Celular", audience: "Pequenos vendedores online", ageRange: "18–44", profession: "Lojista online", level: "iniciante", country: "BR", language: "pt-BR", pain: "Falta de conhecimento técnico", desire: "Melhorar conhecimentos", promise: "Melhorar luz, enquadramento e apresentação usando apenas o celular." },
  { slug: "jardinagem-apartamento", label: "Horta e Plantas em Apartamento", audience: "Moradores urbanos iniciantes em jardinagem", ageRange: "25–54", profession: "Geral", level: "iniciante", country: "BR", language: "pt-BR", pain: "Dificuldade de aprendizagem", desire: "Resolver problemas específicos", promise: "Cuidar de temperos e plantas em espaços pequenos com rotina simples." },
  { slug: "pets-cuidados", label: "Rotina de Cuidados com Cães e Gatos", audience: "Tutores de primeira viagem", ageRange: "18–54", profession: "Geral", level: "iniciante", country: "BR", language: "pt-BR", pain: "Falta de organização", desire: "Resolver problemas específicos", promise: "Acompanhar vacinas, higiene e enriquecimento ambiental em um só lugar." },
  { slug: "viagem-economica", label: "Roteiro e Orçamento de Viagem", audience: "Viajantes independentes", ageRange: "22–54", profession: "Geral", level: "iniciante", country: "BR", language: "pt-BR", pain: "Falta de organização", desire: "Economizar tempo", promise: "Planejar documentos, gastos e roteiros diários sem esquecer itens." },
  { slug: "musica-iniciante", label: "Prática Diária de Instrumento Musical", audience: "Iniciantes em violão ou teclado", ageRange: "18–54", profession: "Estudante / Hobby", level: "iniciante", country: "BR", language: "pt-BR", pain: "Dificuldade de manter consistência", desire: "Aprender uma habilidade", promise: "Organizar treinos curtos de 20 minutos com progressão clara." },
  { slug: "home-office-ergonomia", label: "Setup e Acessórios para Home Office", audience: "Profissionais em trabalho remoto", ageRange: "22–44", profession: "Trabalho remoto", level: "iniciante", country: "BR", language: "pt-BR", pain: "Baixa produtividade", desire: "Ganhar produtividade", promise: "Selecionar organização de mesa e acessórios úteis via vitrine de afiliado." },
  { slug: "volta-as-aulas", label: "Preparação de Volta às Aulas", audience: "Famílias com filhos em idade escolar", ageRange: "25–44", profession: "Pais / Responsáveis", level: "iniciante", country: "BR", language: "pt-BR", pain: "Falta de tempo", desire: "Economizar tempo", promise: "Organizar materiais, etiquetas e rotina de estudos no início do ano." },
  { slug: "black-friday-lojista", label: "Calendário Comercial de Datas Fortes", audience: "Pequenos lojistas digitais", ageRange: "25–54", profession: "Comerciante", level: "intermediario", country: "BR", language: "pt-BR", pain: "Dificuldade de vender", desire: "Desenvolver um negócio", promise: "Preparar vitrine, estoque/afiliados e comunicação antes do pico sazonal." },
  { slug: "remote-productivity-us", label: "Weekly Execution System (EN)", audience: "Remote professionals & solo builders", ageRange: "25–44", profession: "Knowledge worker", level: "intermediario", country: "US", language: "en", pain: "Baixa produtividade", desire: "Ganhar produtividade", promise: "Simple weekly planning templates and review checklists for English markets." },
  { slug: "digital-declutter-us", label: "Digital Workspace Organization (EN)", audience: "Creators & small teams", ageRange: "25–44", profession: "Creator / Ops", level: "iniciante", country: "US", language: "en", pain: "Falta de organização", desire: "Economizar tempo", promise: "Clean folder, document and task naming kit for faster daily execution." },
  { slug: "organizacion-negocio-es", label: "Kit de Organización Comercial (ES)", audience: "Emprendedores independientes LATAM/ES", ageRange: "25–44", profession: "Emprendedor", level: "iniciante", country: "ES", language: "es", pain: "Falta de organização", desire: "Desenvolver um negócio", promise: "Plantillas práticas de clientes, tarefas e acompanhamento em espanhol." },
];

let cachedBaseCatalog: CatalogOpportunity[] | null = null;

/** Generates 520 deterministic, clearly labeled creative models (20 categories x 26 niches). Never claims observed sales. */
export function buildBaseOpportunityCatalog(): CatalogOpportunity[] {
  if (cachedBaseCatalog) return cachedBaseCatalog;
  const items: CatalogOpportunity[] = [];
  for (const cat of CATEGORY_BLUEPRINTS) {
    for (const niche of NICHE_AXES) {
      const id = `modelo-${norm(cat.category).replace(/[^a-z0-9]+/g, "-")}-${niche.slug}`;
      const title = `${cat.category}: ${niche.label}`;
      const isSeasonal = cat.seasonal || niche.slug === "volta-as-aulas" || niche.slug === "black-friday-lojista";
      const isEvergreen = cat.evergreen && !isSeasonal;
      const origin: OpportunityOrigin = cat.kind === "fisico_afiliado" || isSeasonal ? "HIPÓTESE" : "SUGESTÃO DE CRIAÇÃO";
      items.push({
        id,
        dedupeKey: norm(`${title} ${niche.country}`),
        title,
        origin,
        sourceLabel: origin === "HIPÓTESE" ? "Inteligência NINJA (hipótese estrutural)" : "Catálogo criativo NINJA PROMAX",
        evidenceNote: "Modelo de criação — não comprova vendas reais; valide demanda no Radar antes de investir.",
        category: cat.category,
        productKind: cat.kind,
        format: cat.format,
        audience: niche.audience,
        ageRange: niche.ageRange,
        profession: niche.profession,
        knowledgeLevel: niche.level,
        country: niche.country,
        language: niche.language,
        pain: niche.pain,
        desire: niche.desire,
        strategy: isSeasonal ? "Produto sazonal" : cat.strategy,
        isSeasonal,
        isEvergreen,
        complexity: cat.complexity,
        creationTime: cat.creationTime,
        priceBand: cat.priceBand,
        competition: "sem_evidencia",
        independentSignals: 0,
        differentiationPotential: cat.differentiation,
        promiseDraft: niche.promise,
        risks: [
          "Sem evidência externa de vendas até cruzar com sinais reais do Radar.",
          ...(cat.kind === "fisico_afiliado" ? ["Operação como vitrine de afiliado (sem estoque próprio); conferir regras do programa."] : []),
        ],
      });
    }
  }
  cachedBaseCatalog = items;
  return items;
}

export interface ObservedRadarOfferRow {
  id: string;
  offer_name: string;
  category: string | null;
  country_code: string | null;
  source: string;
  source_url: string | null;
  last_seen_at: string;
  saturation_label: string | null;
  active_distinct_ads: number | null;
  offer_type: string;
  analysis_summary: string | null;
}

export interface SavedIdeaRow {
  id: string;
  title: string;
  audience: string;
  promise: string;
  delivery_format: string;
  seal: string;
  status: string;
}

function mapSaturationToCompetition(label: string | null): CompetitionLevel {
  const n = norm(label ?? "");
  if (n.includes("baix")) return "baixa";
  if (n.includes("alt") || n.includes("satur")) return "alta";
  if (n.includes("med") || n.includes("moder")) return "media";
  return "sem_evidencia";
}

function mapCategory(raw: string | null): CatalogCategory {
  const n = norm(raw ?? "");
  const found = CATALOG_CATEGORIES.find((c) => norm(c) === n);
  return found ?? "Infoprodutos";
}

/** Merges real observed Radar offers + saved project ideas + base creative catalog with deduplication. */
export function mergeHybridCatalog(
  observedOffers: ObservedRadarOfferRow[],
  savedIdeas: SavedIdeaRow[],
  base: CatalogOpportunity[] = buildBaseOpportunityCatalog(),
): CatalogOpportunity[] {
  const seen = new Set<string>();
  const out: CatalogOpportunity[] = [];

  const byKey = new Map<string, CatalogOpportunity>();
  const byUrl = new Map<string, CatalogOpportunity>();
  for (const row of observedOffers) {
    const country = (row.country_code || "BR").toUpperCase();
    const key = norm(`${row.offer_name} ${country}`);
    const url = normalizeSourceUrl(row.source_url);
    const existing = byKey.get(key) ?? (url ? byUrl.get(url) : undefined);
    if (existing) {
      // Same product seen by another provider/collection: merge instead of listing it again.
      const label = `Radar (${row.source})`;
      if (label !== existing.sourceLabel && !(existing.alsoSeenIn ?? []).includes(label)) existing.alsoSeenIn = [...(existing.alsoSeenIn ?? []), label];
      if (!existing.observedAt || Date.parse(row.last_seen_at) > Date.parse(existing.observedAt)) existing.observedAt = row.last_seen_at;
      continue;
    }
    seen.add(key);
    const kind: ProductKind = norm(row.offer_type).includes("fisic") ? "fisico_afiliado" : "digital";
    const signals = row.active_distinct_ads && row.active_distinct_ads > 0 ? Math.min(10, 1 + Math.floor(row.active_distinct_ads / 3)) : 1;
    out.push({
      id: `obs-${row.id}`,
      dedupeKey: key,
      title: row.offer_name,
      origin: "OBSERVADO",
      sourceLabel: `Radar (${row.source})`,
      ...(row.source_url ? { sourceUrl: row.source_url } : {}),
      observedAt: row.last_seen_at,
      evidenceNote: row.analysis_summary?.trim() || `Registro observado no Radar em ${row.last_seen_at.slice(0, 10)}.`,
      category: mapCategory(row.category),
      productKind: kind,
      format: kind === "fisico_afiliado" ? "Vitrine de afiliado (observado)" : "Oferta digital observada",
      audience: "Público da oferta observada (revisar)",
      ageRange: "25–44",
      profession: "Geral",
      knowledgeLevel: "iniciante",
      country,
      language: country === "US" ? "en" : country === "ES" ? "es" : "pt-BR",
      pain: "Resolver problemas específicos",
      desire: "Resolver problemas específicos",
      strategy: "Low ticket",
      isSeasonal: false,
      isEvergreen: true,
      complexity: "media",
      creationTime: "3 a 7 dias",
      priceBand: "nao_observado",
      competition: mapSaturationToCompetition(row.saturation_label),
      independentSignals: signals,
      differentiationPotential: "alto",
      promiseDraft: row.analysis_summary?.trim() || "Revisar proposta de valor original sem copiar concorrentes.",
      risks: ["Observação de anúncio/referência não equivale a volume comprovado de vendas."],
    });
    const added = out[out.length - 1];
    if (added) { byKey.set(key, added); if (url) byUrl.set(url, added); }
  }

  for (const idea of savedIdeas) {
    const key = norm(`${idea.title} BR`);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      id: `idea-${idea.id}`,
      dedupeKey: key,
      title: idea.title,
      origin: "HIPÓTESE",
      sourceLabel: `Ideia salva (${idea.seal})`,
      evidenceNote: "Ideia cadastrada no projeto atual — hipótese pronta para virar oferta.",
      category: "Infoprodutos",
      productKind: "digital",
      format: idea.delivery_format || "Produto digital",
      audience: idea.audience || "Público definido na ideia",
      ageRange: "25–44",
      profession: "Geral",
      knowledgeLevel: "iniciante",
      country: "BR",
      language: "pt-BR",
      pain: "Falta de organização",
      desire: "Resolver problemas específicos",
      strategy: "Low ticket",
      isSeasonal: false,
      isEvergreen: true,
      complexity: "baixa",
      creationTime: "2 a 5 dias",
      priceBand: "ate_47",
      competition: "sem_evidencia",
      independentSignals: 1,
      differentiationPotential: "alto",
      promiseDraft: idea.promise,
      risks: ["Hipótese salva no projeto; confirmar demanda real antes de escalar."],
    });
  }

  for (const item of base) {
    if (seen.has(item.dedupeKey)) continue;
    seen.add(item.dedupeKey);
    out.push(item);
  }
  return out;
}

export function filterOpportunities(items: CatalogOpportunity[], f: CatalogFilters): CatalogOpportunity[] {
  const q = norm(f.query);
  return items.filter((item) => {
    if (q) {
      const hay = norm(`${item.title} ${item.audience} ${item.pain} ${item.desire} ${item.category} ${item.format} ${item.profession} ${item.promiseDraft}`);
      if (!hay.includes(q)) return false;
    }
    if (f.origin && item.origin !== f.origin) return false;
    if (f.category && item.category !== f.category) return false;
    if (f.productKind && item.productKind !== f.productKind) return false;
    if (f.ageRange && item.ageRange !== f.ageRange) return false;
    if (f.knowledgeLevel && item.knowledgeLevel !== f.knowledgeLevel) return false;
    if (f.country && item.country !== f.country) return false;
    if (f.language && item.language !== f.language) return false;
    if (f.pain && item.pain !== f.pain) return false;
    if (f.desire && item.desire !== f.desire) return false;
    if (f.strategy && item.strategy !== f.strategy) return false;
    if (f.complexity && item.complexity !== f.complexity) return false;
    if (f.priceBand && item.priceBand !== f.priceBand) return false;

    if (f.quick === "menor_complexidade" && item.complexity !== "baixa") return false;
    if (f.quick === "baixa_concorrencia" && item.competition !== "baixa") return false;
    if (f.quick === "mais_sinais" && item.independentSignals < 1) return false;
    if (f.quick === "sazonais" && !item.isSeasonal) return false;
    if (f.quick === "evergreen" && !item.isEvergreen) return false;
    if (f.quick === "digitais" && item.productKind !== "digital") return false;
    if (f.quick === "fisicos" && item.productKind !== "fisico_afiliado") return false;
    if (f.quick === "pouco_exploradas" && !(item.competition === "baixa" || item.differentiationPotential === "alto")) return false;
    if (f.quick === "mais_promissoras" && !(item.origin === "OBSERVADO" || (item.complexity === "baixa" && item.differentiationPotential === "alto"))) return false;
    return true;
  });
}

export function paginateOpportunities(items: CatalogOpportunity[], page: number, pageSize = 24) {
  const safeSize = Math.max(1, Math.min(60, pageSize));
  const totalPages = Math.max(1, Math.ceil(items.length / safeSize));
  const currentPage = Math.max(1, Math.min(totalPages, page));
  const start = (currentPage - 1) * safeSize;
  return {
    items: items.slice(start, start + safeSize),
    page: currentPage,
    pageSize: safeSize,
    totalItems: items.length,
    totalPages,
  };
}

export interface Top5RankedOpportunity {
  rank: 1 | 2 | 3 | 4 | 5;
  opportunity: CatalogOpportunity;
  score: number;
  confidenceLabel: "Alta" | "Média" | "Inicial (hipótese)";
  reason: string;
  sourcesUsed: string[];
  observedEvidence: string;
  estimates: string;
  positives: string[];
  risks: string[];
  competitionLabel: string;
  productionDifficulty: string;
  nextAction: string;
}

export const TOP5_HEADING = "TOP 5 OPORTUNIDADES ANALISADAS PELO NINJA PROMAX";

function scoreOpportunity(item: CatalogOpportunity): number {
  let score = 32;
  if (item.origin === "OBSERVADO") score += 26;
  else if (item.origin === "HIPÓTESE") score += 12;
  score += Math.min(18, item.independentSignals * 5);
  if (item.complexity === "baixa") score += 10;
  else if (item.complexity === "media") score += 5;
  if (item.differentiationPotential === "alto") score += 8;
  else if (item.differentiationPotential === "medio") score += 4;
  if (item.strategy === "Low ticket" || item.priceBand === "ate_47") score += 6;
  if (item.competition === "baixa") score += 8;
  else if (item.competition === "alta") score -= 6;
  return Math.max(10, Math.min(98, score));
}

export function computeTop5Opportunities(items: CatalogOpportunity[]): Top5RankedOpportunity[] {
  const scored = items
    .map((opportunity) => ({ opportunity, score: scoreOpportunity(opportunity) }))
    .sort((a, b) => b.score - a.score || b.opportunity.independentSignals - a.opportunity.independentSignals || a.opportunity.title.localeCompare(b.opportunity.title, "pt-BR"))
    .slice(0, 5);

  return scored.map(({ opportunity, score }, idx) => {
    const confidenceLabel = opportunity.origin === "OBSERVADO" && opportunity.independentSignals >= 2 ? "Alta" : opportunity.origin === "OBSERVADO" ? "Média" : "Inicial (hipótese)";
    const competitionLabel =
      opportunity.competition === "baixa" ? "Baixa (observada)"
        : opportunity.competition === "media" ? "Moderada (observada)"
          : opportunity.competition === "alta" ? "Alta (observada)"
            : "Sem evidência suficiente";
    const positives: string[] = [];
    if (opportunity.origin === "OBSERVADO") positives.push("Baseada em registro observado no Radar do projeto.");
    if (opportunity.complexity === "baixa") positives.push(`Produção enxuta (${opportunity.creationTime}).`);
    if (opportunity.differentiationPotential === "alto") positives.push("Bom espaço para diferencial próprio de formato e abordagem.");
    if (opportunity.priceBand === "ate_47" || opportunity.strategy === "Low ticket") positives.push("Compatível com entrada low ticket para teste controlado.");
    if (!positives.length) positives.push("Estrutura clara para validação inicial controlada.");

    return {
      rank: (idx + 1) as 1 | 2 | 3 | 4 | 5,
      opportunity,
      score,
      confidenceLabel,
      reason: opportunity.origin === "OBSERVADO"
        ? `Pontuação ${score}/100 impulsionada por evidência observada (${opportunity.independentSignals} sinal/is) e viabilidade de produção.`
        : `Pontuação ${score}/100 baseada em viabilidade de produção, potencial de diferenciação e aderência a low ticket (sem vendas externas comprovadas).`,
      sourcesUsed: [opportunity.sourceLabel],
      observedEvidence: opportunity.origin === "OBSERVADO" ? opportunity.evidenceNote : "Nenhuma venda ou demanda externa observada ainda.",
      estimates: `Tempo estimado de criação: ${opportunity.creationTime}. Margem só é calculada com custos reais na etapa de oferta.`,
      positives,
      risks: opportunity.risks,
      competitionLabel,
      productionDifficulty: `${opportunity.complexity.toUpperCase()} (${opportunity.creationTime})`,
      nextAction: opportunity.origin === "OBSERVADO"
        ? "Salvar como ideia do projeto e montar proposta diferenciada na Etapa 02."
        : "Cruzar termo no Radar de Mercados antes de investir em produção.",
    };
  });
}