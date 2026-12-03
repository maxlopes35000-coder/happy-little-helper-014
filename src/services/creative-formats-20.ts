/**
 * Biblioteca estratégica dos 20 Formatos de Criativos de Imagem Validados.
 * Fonte de referência externa: Motion, Admetrics, GetHookd e Demand Curve (bases públicas 2026).
 * Os benchmarks são sempre rotulados como referência externa — nunca como resultado próprio da conta.
 */

export type FunnelStage = "TOPO" | "MEIO" | "FUNDO";
export type CreativeAspectRatio = "4:5" | "9:16" | "1:1";

export type ProductKind =
  | "pdf"
  | "ebook"
  | "guia_digital"
  | "curso"
  | "mentoria"
  | "comunidade"
  | "pack_templates"
  | "planilha"
  | "software"
  | "assinatura"
  | "servico"
  | "produto_fisico"
  | "kit"
  | "combo"
  | "afiliado"
  | "proprio";

export interface CreativeFormat {
  id: string;
  number: number;
  name: string;
  shortName: string;
  description: string;
  funnelStages: FunnelStage[];
  objective: string;
  visualStructure: string[];
  infoHierarchy: string[];
  compatibleProductTypes: ProductKind[];
  recommendedSituations: string[];
  headlineExample: string;
  whyItWorks: string;
  evidenceRequirements: {
    requiresRealProof: boolean;
    requiresAuthority: boolean;
    requiresRealDeadlineOrPrice: boolean;
    note: string;
  };
  basePrompt: string;
  variations: string[];
  recommendedRatios: CreativeAspectRatio[];
  policyAndRightsNotes: string;
  externalBenchmark: {
    label: string;
    source: string;
  };
}

export const CREATIVE_ASPECT_SPECS: Record<
  CreativeAspectRatio,
  { label: string; width: number; height: number; placement: string; safeAreaNote: string }
> = {
  "4:5": {
    label: "4:5 (Feed)",
    width: 1080,
    height: 1350,
    placement: "Feed Instagram e Facebook",
    safeAreaNote: "Gancho e headline no terço superior; evitar bordas inferiores de 120px.",
  },
  "9:16": {
    label: "9:16 (Stories / Reels)",
    width: 1080,
    height: 1920,
    placement: "Stories, Reels e TikTok",
    safeAreaNote: "Margem segura de 250px no topo (perfil) e 320px na base (CTA e legenda).",
  },
  "1:1": {
    label: "1:1 (Quadrado)",
    width: 1080,
    height: 1080,
    placement: "Feed alternativo e carrossel",
    safeAreaNote: "Composição equilibrada com margem externa de 80px em todos os lados.",
  },
};

export const CREATIVE_BEST_PRACTICES = [
  "Proporção prioritária: 4:5 (1080×1350) para feed, 9:16 (1080×1920) para Stories/Reels com margens seguras e 1:1 (1080×1080) como reserva.",
  "Gancho no terço superior: a informação principal precisa aparecer grande e legível no topo.",
  "Uma mensagem principal por peça: se exigir mais de 10 palavras para entender, divida em dois criativos.",
  "Especificidade vence adjetivo: dados concretos e reais convencem mais do que adjetivos genéricos.",
  "Teste o formato, não só a copy: teste a mesma headline em 3 formatos diferentes e o mesmo formato com 3 headlines.",
  "Políticas e direitos: evite promessas garantidas, antes/depois corporal e imitação enganosa de marcas ou interfaces.",
] as const;

export const CREATIVE_FORMATS_20: readonly CreativeFormat[] = [
  {
    id: "banner-de-oferta",
    number: 1,
    name: "Banner de Oferta",
    shortName: "Banner de Oferta",
    description: "Oferta comercial direta no topo com preço, economia real e prazo verdadeiro em alta visibilidade.",
    funnelStages: ["FUNDO"],
    objective: "Converter quem já conhece o produto com um motivo claro e verificável para agir.",
    visualStructure: [
      "Oferta em destaque no terço superior",
      "Preço atual em alta visibilidade",
      "Preço anterior riscado apenas quando verdadeiro",
      "Economia em reais apenas quando comprovada",
      "Prazo final visível apenas quando real",
      "Produto identificado e CTA coerente",
    ],
    infoHierarchy: ["1. Condição comercial / economia real", "2. Preço e produto", "3. Prazo real (se houver)", "4. CTA"],
    compatibleProductTypes: ["pdf", "ebook", "guia_digital", "curso", "pack_templates", "planilha", "kit", "combo", "produto_fisico", "afiliado", "proprio"],
    recommendedSituations: ["Remarketing", "Datas comerciais", "Lançamentos com prazo real"],
    headlineExample: "De R$ 97 por R$ 27 — oferta válida até domingo (somente com histórico real)",
    whyItWorks: "Quem já conhece o produto precisa de clareza comercial direta; economia absoluta costuma ser mais tangível que percentual.",
    evidenceRequirements: {
      requiresRealProof: false,
      requiresAuthority: false,
      requiresRealDeadlineOrPrice: true,
      note: "Usar preço anterior, economia ou prazo somente quando forem reais e documentados.",
    },
    basePrompt: "High-contrast dark commercial offer banner, clean studio product presentation below bold top offer zone, clear hierarchy, sharp readability, no fake badges.",
    variations: ["Destaque no valor economizado", "Destaque no preço de entrada", "Versão limpa sem texto para composição no editor"],
    recommendedRatios: ["4:5", "9:16", "1:1"],
    policyAndRightsNotes: "Nunca inventar preço anterior, desconto fictício ou contagem regressiva falsa.",
    externalBenchmark: { label: "Hit rate 8,6% · 29,3% da verba (referência externa)", source: "Motion 2026" },
  },
  {
    id: "o-que-voce-recebe-unboxing",
    number: 2,
    name: "O que você recebe (Unboxing)",
    shortName: "Unboxing / Entregáveis",
    description: "Mockup ou foto organizada de todos os entregáveis reais do pacote com etiquetas curtas.",
    funnelStages: ["MEIO", "FUNDO"],
    objective: "Tangibilizar o volume e o valor real da entrega antes do clique.",
    visualStructure: [
      "Mockup ou fotografia fiel dos entregáveis reais",
      "Itens organizados visualmente em grade ou flat-lay",
      "Etiquetas curtas apontando cada entrega",
      "Bônus reais claramente separados",
      "Produto principal em destaque central",
    ],
    infoHierarchy: ["1. Headline de entrega imediata", "2. Visão completa dos entregáveis", "3. Etiquetas e bônus reais"],
    compatibleProductTypes: ["pdf", "ebook", "guia_digital", "curso", "pack_templates", "planilha", "kit", "combo", "produto_fisico", "proprio"],
    recommendedSituations: ["Produtos com vários entregáveis", "Kits e combos", "Ofertas com bônus reais"],
    headlineExample: "Tudo o que você recebe no acesso imediato",
    whyItWorks: "Mostra volume concreto e reduz a incerteza sobre o que está sendo comprado.",
    evidenceRequirements: {
      requiresRealProof: false,
      requiresAuthority: false,
      requiresRealDeadlineOrPrice: false,
      note: "Mostrar apenas entregáveis e bônus que existem de fato no produto.",
    },
    basePrompt: "Organized overhead flat-lay or clean studio mockup showcasing every real deliverable of the product with subtle callout label zones and crisp lighting.",
    variations: ["Flat-lay em mesa real", "Mockup digital multi-dispositivo (celular + tablet + PDF)", "Grade limpa numerada"],
    recommendedRatios: ["4:5", "1:1", "9:16"],
    policyAndRightsNotes: "Não representar software se o produto for PDF; não mostrar bônus inexistentes.",
    externalBenchmark: { label: "Hit rate 9,8% · 1,3× spend ratio (referência externa)", source: "Motion 2026" },
  },
  {
    id: "depoimento-em-destaque",
    number: 3,
    name: "Depoimento em Destaque",
    shortName: "Depoimento",
    description: "Frase real e autorizada de cliente como foco principal, com produto discreto de apoio.",
    funnelStages: ["TOPO", "MEIO", "FUNDO"],
    objective: "Gerar confiança com relato verificável e específico de um cliente real.",
    visualStructure: [
      "Frase principal do cliente em tipografia de destaque",
      "Nome e identificação apenas com autorização",
      "Foto do cliente apenas com autorização",
      "Estrelas somente quando corresponderem a avaliações reais",
      "Produto em segundo plano ou canto inferior",
    ],
    infoHierarchy: ["1. Citação real e específica", "2. Identificação autorizada", "3. Produto de apoio"],
    compatibleProductTypes: ["pdf", "ebook", "guia_digital", "curso", "mentoria", "comunidade", "pack_templates", "planilha", "software", "assinatura", "servico", "produto_fisico", "kit", "combo", "proprio"],
    recommendedSituations: ["Produtos com provas sociais verificáveis", "Público cético ou em consideração"],
    headlineExample: "“Organizei minha rotina em 1 semana seguindo o guia.” — Cliente autorizado",
    whyItWorks: "A voz de quem usou o produto convence mais do que a promessa da própria marca.",
    evidenceRequirements: {
      requiresRealProof: true,
      requiresAuthority: false,
      requiresRealDeadlineOrPrice: false,
      note: "BLOQUEADO sem depoimento real e autorizado cadastrado nas evidências.",
    },
    basePrompt: "Editorial testimonial layout with spacious clean card for a real verified customer quote, subtle product visual in the corner, trustworthy lighting.",
    variations: ["Citação minimalista em fundo escuro", "Foto real do produto + citação curta", "Card de avaliação verificada"],
    recommendedRatios: ["4:5", "1:1", "9:16"],
    policyAndRightsNotes: "Proibido inventar depoimentos, notas de estrelas ou usar foto/nome sem autorização.",
    externalBenchmark: { label: "Hit rate 6,5% (referência externa)", source: "Motion 2026" },
  },
  {
    id: "endosso-de-autoridade",
    number: 4,
    name: "Endosso de Autoridade",
    shortName: "Autoridade",
    description: "Especialista ou fundador real com foto autorizada e declaração objetiva sobre o problema ou método.",
    funnelStages: ["TOPO", "MEIO"],
    objective: "Transferir credibilidade real e educar o público sobre a abordagem do produto.",
    visualStructure: [
      "Retrato autorizado do especialista ou fundador",
      "Citação curta e direta",
      "Identificação verdadeira e credenciais verificáveis",
      "Produto ou marca discreta como assinatura",
    ],
    infoHierarchy: ["1. Retrato real + frase-chave", "2. Credencial verificável", "3. Contexto do método"],
    compatibleProductTypes: ["curso", "mentoria", "comunidade", "guia_digital", "ebook", "servico", "software", "proprio"],
    recommendedSituations: ["Produtos com especialista real", "Ticket médio ou alto", "Nichos técnicos"],
    headlineExample: "O erro número 1 que vejo em quem tenta começar sem método",
    whyItWorks: "Credenciais verdadeiras reduzem a fricção de confiança logo no primeiro contato.",
    evidenceRequirements: {
      requiresRealProof: false,
      requiresAuthority: true,
      requiresRealDeadlineOrPrice: false,
      note: "Exige foto autorizada e credenciais verdadeiras do especialista/fundador.",
    },
    basePrompt: "Authentic editorial portrait of a real specialist in natural studio light, clean negative space in upper third for short expert quote and verifiable credentials.",
    variations: ["Retrato editorial escuro", "Ambiente de trabalho real", "Citação de alerta técnico"],
    recommendedRatios: ["4:5", "9:16", "1:1"],
    policyAndRightsNotes: "Nunca inventar títulos, registros profissionais ou usar imagem de terceiros sem cessão.",
    externalBenchmark: { label: "Hit rate 5,9% · 2,1× spend ratio (referência externa)", source: "Motion 2026" },
  },
  {
    id: "antes-e-depois",
    number: 5,
    name: "Antes e Depois",
    shortName: "Antes e Depois",
    description: "Tela dividida comparando uma situação inicial real e uma situação posterior demonstrável.",
    funnelStages: ["TOPO", "MEIO"],
    objective: "Mostrar contraste claro de processo, organização ou fluxo de trabalho.",
    visualStructure: [
      "Tela dividida (esquerda/direita ou topo/base)",
      "Situação inicial claramente rotulada",
      "Situação posterior claramente rotulada",
      "Contexto real da mudança (tempo, organização, clareza)",
    ],
    infoHierarchy: ["1. Contraste visual imediato", "2. Rótulos Antes / Depois", "3. Contexto real do produto"],
    compatibleProductTypes: ["planilha", "pack_templates", "software", "guia_digital", "curso", "servico", "produto_fisico", "proprio"],
    recommendedSituations: ["Transformação de fluxo/processo demonstrável", "Organização, produtividade e templates"],
    headlineExample: "Antes: planilhas soltas e retrabalho. Depois: tudo organizado em um painel.",
    whyItWorks: "O contraste visual em duas metades comunica valor em menos de um segundo.",
    evidenceRequirements: {
      requiresRealProof: false,
      requiresAuthority: false,
      requiresRealDeadlineOrPrice: false,
      note: "Usar somente transformações demonstráveis e honestas; em saúde/corpo exige revisão estrita de política.",
    },
    basePrompt: "Clean split-screen comparison layout: left side depicting cluttered inefficient workflow, right side showing organized streamlined process, crisp editorial lighting, reserved label zones.",
    variations: ["Divisão vertical 50/50", "Divisão horizontal topo/base", "Comparação de fluxo de trabalho"],
    recommendedRatios: ["4:5", "1:1", "9:16"],
    policyAndRightsNotes: "Políticas da Meta restringem antes/depois de corpo, peso e atributos pessoais. Nunca fabricar métricas.",
    externalBenchmark: { label: "Top 10 em hit rate (referência externa)", source: "Motion 2026" },
  },
  {
    id: "nos-vs-eles",
    number: 6,
    name: "Nós vs. Eles",
    shortName: "Nós vs. Eles",
    description: "Comparação objetiva em duas colunas entre o método do produto e a alternativa comum do mercado.",
    funnelStages: ["MEIO"],
    objective: "Posicionar o diferencial real do produto em segundos sem citar concorrentes pelo nome.",
    visualStructure: [
      "Duas colunas lado a lado",
      "Coluna do produto com diferenciais comprováveis",
      "Coluna 'jeito comum' com limitações reais",
      "Quatro a seis linhas curtas de comparação",
    ],
    infoHierarchy: ["1. Título comparativo", "2. 4–6 critérios objetivos", "3. Destaque do produto"],
    compatibleProductTypes: ["curso", "mentoria", "planilha", "pack_templates", "software", "assinatura", "guia_digital", "servico", "produto_fisico", "proprio"],
    recommendedSituations: ["Mercados com alternativas conhecidas", "Objeção de 'já tentei outra coisa'"],
    headlineExample: "Improvisar do zero vs. seguir um modelo pronto passo a passo",
    whyItWorks: "Faz a análise comparativa pelo cliente de forma escaneável e direta.",
    evidenceRequirements: {
      requiresRealProof: false,
      requiresAuthority: false,
      requiresRealDeadlineOrPrice: false,
      note: "Listar apenas diferenciais reais do produto; não citar marcas concorrentes.",
    },
    basePrompt: "Clean two-column comparison graphic layout on dark carbon background, subtle metallic dividers, balanced space for 5 short comparison rows, modern product accent on right column.",
    variations: ["Colunas com check e X", "Comparação de tempo e esforço", "Comparação de entregáveis"],
    recommendedRatios: ["4:5", "1:1", "9:16"],
    policyAndRightsNotes: "Não citar concorrentes pelo nome nem inventar defeitos de terceiros.",
    externalBenchmark: { label: "Top 10 em hit rate (referência externa)", source: "Motion 2026" },
  },
  {
    id: "listicle-lista-numerada",
    number: 7,
    name: "Listicle (Lista Numerada)",
    shortName: "Listicle",
    description: "Headline com número e lista curta de benefícios, sinais ou motivos com o produto de apoio.",
    funnelStages: ["TOPO", "MEIO"],
    objective: "Facilitar leitura rápida e estruturar múltiplos argumentos reais em uma peça.",
    visualStructure: [
      "Headline numerada no terço superior",
      "Lista curta de 3 a 5 itens",
      "Marcadores limpos e legíveis",
      "Produto como elemento visual complementar",
    ],
    infoHierarchy: ["1. Título com número específico", "2. Itens escaneáveis", "3. Produto de apoio"],
    compatibleProductTypes: ["pdf", "ebook", "guia_digital", "curso", "pack_templates", "planilha", "software", "servico", "kit", "combo", "proprio"],
    recommendedSituations: ["Produtos com vários benefícios", "Conteúdo educativo de topo e meio"],
    headlineExample: "4 motivos pelos quais quem usa modelos prontos economiza tempo",
    whyItWorks: "Números sinalizam leitura rápida e organizam o raciocínio do leitor.",
    evidenceRequirements: {
      requiresRealProof: false,
      requiresAuthority: false,
      requiresRealDeadlineOrPrice: false,
      note: "Cada item da lista deve refletir um benefício ou conteúdo real do produto.",
    },
    basePrompt: "Clean structured editorial graphic with clear top headline zone and 4 aligned visual list slots beside a sharp product presentation.",
    variations: ["3 sinais de problema", "5 motivos para usar", "4 itens incluídos"],
    recommendedRatios: ["4:5", "9:16", "1:1"],
    policyAndRightsNotes: "Evitar exageros ou números sem correspondência com o conteúdo real.",
    externalBenchmark: { label: "Top 10 em hit rate (referência externa)", source: "Motion 2026" },
  },
  {
    id: "carta-pessoal",
    number: 8,
    name: "Carta Pessoal",
    shortName: "Carta Pessoal",
    description: "Texto conversacional com estética de carta ou recado, baseado em história verdadeira do criador.",
    funnelStages: ["TOPO", "MEIO"],
    objective: "Criar conexão humana com estética de mensagem em vez de propaganda tradicional.",
    visualStructure: [
      "Aparência limpa de papel ou carta editorial",
      "Texto curto em tom conversacional",
      "História verdadeira de origem ou bastidor",
      "Assinatura real do criador ou marca",
    ],
    infoHierarchy: ["1. Abertura de identificação", "2. Relato real breve", "3. Assinatura e convite"],
    compatibleProductTypes: ["mentoria", "comunidade", "curso", "ebook", "guia_digital", "servico", "proprio"],
    recommendedSituations: ["Marcas com história de origem", "Nichos de identificação pessoal"],
    headlineExample: "Se você já tentou organizar isso sozinho e travou no meio, leia este recado.",
    whyItWorks: "Foge do padrão publicitário e convida à leitura como uma mensagem direta.",
    evidenceRequirements: {
      requiresRealProof: false,
      requiresAuthority: false,
      requiresRealDeadlineOrPrice: false,
      note: "A história contada precisa ser verdadeira e coerente com a marca.",
    },
    basePrompt: "Minimalist textured warm-white stationery paper resting on a clean dark desk surface with soft natural side lighting and generous uncluttered space for editorial typography.",
    variations: ["Papel timbrado minimalista", "Bloco editorial sobre mesa", "Recado curto assinado"],
    recommendedRatios: ["4:5", "9:16", "1:1"],
    policyAndRightsNotes: "Não inventar histórias dramáticas falsas nem promessas milagrosas.",
    externalBenchmark: { label: "Spend ratio 1,7× (referência externa)", source: "Motion 2026" },
  },
  {
    id: "texto-posicao-inusitada",
    number: 9,
    name: "Texto em Posição Inusitada",
    shortName: "Posição Inusitada",
    description: "Headline integrada a um objeto real da cena (quadro, placa, notebook, caneca ou espelho).",
    funnelStages: ["TOPO"],
    objective: "Interromper o padrão visual do feed e despertar curiosidade imediata.",
    visualStructure: [
      "Objeto ou cenário cotidiano real",
      "Superfície limpa onde a frase se integra naturalmente",
      "Composição inesperada com alta legibilidade",
      "Poucos elementos competindo por atenção",
    ],
    infoHierarchy: ["1. Objeto inesperado com espaço para frase", "2. Contexto visual do nicho"],
    compatibleProductTypes: ["pdf", "ebook", "guia_digital", "curso", "pack_templates", "planilha", "software", "assinatura", "servico", "produto_fisico", "proprio"],
    recommendedSituations: ["Topo de funil", "Fadiga de criativos tradicionais", "Teste de ganchos"],
    headlineExample: "Pare de improvisar toda semana — organize em 15 minutos",
    whyItWorks: "A quebra de expectativa visual faz o olho parar antes de perceber que é um anúncio.",
    evidenceRequirements: {
      requiresRealProof: false,
      requiresAuthority: false,
      requiresRealDeadlineOrPrice: false,
      note: "Garantir legibilidade real; se a IA distorcer letras, gerar a superfície limpa e compor o texto no editor.",
    },
    basePrompt: "Candid lifestyle photograph of a minimalist desk with a clean blank whiteboard or matte coffee mug positioned in the upper-middle focal area, natural daylight, crisp focus, no garbled text.",
    variations: ["Tela de notebook limpa", "Placa ou quadro de mesa", "Caderno aberto em luz natural"],
    recommendedRatios: ["4:5", "9:16", "1:1"],
    policyAndRightsNotes: "Evitar logotipos de marcas de terceiros nos objetos da cena.",
    externalBenchmark: { label: "Spend ratio 1,5× (referência externa)", source: "Motion 2026" },
  },
  {
    id: "post-it",
    number: 10,
    name: "Post-it",
    shortName: "Post-it",
    description: "Nota adesiva em ambiente cotidiano com lembrete curto e direto.",
    funnelStages: ["TOPO"],
    objective: "Gerar identificação imediata em nichos de rotina, hábitos, estudos e organização.",
    visualStructure: [
      "Nota adesiva em destaque sobre mesa, monitor ou parede",
      "Espaço limpo para mensagem manuscrita curta",
      "Ambiente cotidiano natural",
      "Uma única ideia direta",
    ],
    infoHierarchy: ["1. Lembrete curto na nota", "2. Ambiente cotidiano de apoio"],
    compatibleProductTypes: ["pdf", "ebook", "guia_digital", "curso", "planilha", "pack_templates", "assinatura", "proprio"],
    recommendedSituations: ["Hábitos e rotina", "Lembretes práticos", "Mensagens curtas de topo de funil"],
    headlineExample: "Lembrete: você não precisa começar do zero esta semana.",
    whyItWorks: "Estética familiar e caseira reduz a resistência imediata ao anúncio.",
    evidenceRequirements: {
      requiresRealProof: false,
      requiresAuthority: false,
      requiresRealDeadlineOrPrice: false,
      note: "Preferir gerar o post-it limpo e aplicar tipografia manuscrita legível no editor.",
    },
    basePrompt: "Natural daylight close-up photo of a blank yellow sticky note affixed to a dark matte monitor bezel or wooden desk, shallow depth of field, authentic everyday texture, no text.",
    variations: ["Post-it único no monitor", "Dois post-its (antes / lembrete)", "Post-it sobre caderno aberto"],
    recommendedRatios: ["4:5", "9:16", "1:1"],
    policyAndRightsNotes: "Manter mensagem honesta e evitar afirmações sobre atributos pessoais sensíveis.",
    externalBenchmark: { label: "Spend ratio 1,3× (referência externa)", source: "Motion 2026" },
  },
  {
    id: "bloco-de-notas",
    number: 11,
    name: "Bloco de Notas do Celular",
    shortName: "Bloco de Notas",
    description: "Composição inspirada em anotação pessoal com lista curta ou checklist de descoberta.",
    funnelStages: ["TOPO"],
    objective: "Apresentar uma lista de insights ou dores com baixa fricção de leitura.",
    visualStructure: [
      "Fundo limpo inspirado em anotação digital autoral",
      "Título curto de lista ou reflexão",
      "3 a 5 linhas objetivas",
      "Sem simular identidade de terceiros",
    ],
    infoHierarchy: ["1. Título da anotação", "2. Lista de 3–5 itens curtos", "3. Conexão discreta com o produto"],
    compatibleProductTypes: ["pdf", "ebook", "guia_digital", "curso", "pack_templates", "planilha", "software", "proprio"],
    recommendedSituations: ["Aprendizado", "Organização e rotina", "Descoberta em público frio"],
    headlineExample: "Coisas que eu queria ter organizado antes de começar:",
    whyItWorks: "Estética de anotação pessoal estimula leitura imediata sem parecer propaganda pesada.",
    evidenceRequirements: {
      requiresRealProof: false,
      requiresAuthority: false,
      requiresRealDeadlineOrPrice: false,
      note: "Nunca falsificar captura real de terceiros nem imitar interface oficial de forma enganosa.",
    },
    basePrompt: "Minimalist clean cream-white digital note canvas with subtle top header space and soft paper-like contrast, modern editorial aesthetic, completely blank text area for clean typography overlay.",
    variations: ["Checklist com itens marcados", "Lista de erros comuns", "Anotação de 5 passos"],
    recommendedRatios: ["4:5", "9:16", "1:1"],
    policyAndRightsNotes: "Não imitar capturas oficiais de marcas/sistemas de forma enganosa nem atribuir a pessoas reais.",
    externalBenchmark: { label: "Formato recorrente em topo (referência externa)", source: "Motion · DemandCurve 2026" },
  },
  {
    id: "print-de-conversa",
    number: 12,
    name: "Print de Conversa",
    shortName: "Conversa / Diálogo",
    description: "Diálogo curto em balões de pergunta e resposta para esclarecer dúvidas e objeções comuns.",
    funnelStages: ["TOPO", "MEIO"],
    objective: "Responder objeções frequentes em formato de leitura natural e rápida.",
    visualStructure: [
      "Diálogo curto de 2 a 4 balões",
      "Pergunta/objeção real do público",
      "Resposta clara e objetiva sobre o produto",
      "Selo discreto de ilustração quando dramatizado",
    ],
    infoHierarchy: ["1. Pergunta/objeção real", "2. Resposta prática", "3. Identificação transparente"],
    compatibleProductTypes: ["pdf", "ebook", "guia_digital", "curso", "mentoria", "pack_templates", "planilha", "software", "servico", "proprio"],
    recommendedSituations: ["Objeções frequentes", "Dúvidas de funcionamento", "Explicação rápida"],
    headlineExample: "“Preciso saber editar para usar?” / “Não, os modelos já vêm prontos para preencher.”",
    whyItWorks: "A leitura em formato de diálogo é intuitiva e antecipa a principal dúvida do comprador.",
    evidenceRequirements: {
      requiresRealProof: false,
      requiresAuthority: false,
      requiresRealDeadlineOrPrice: false,
      note: "Conversas dramatizadas devem ser identificadas como ilustração; nunca apresentar diálogo inventado como depoimento real.",
    },
    basePrompt: "Clean modern UI-inspired chat card backdrop with dark carbon background and subtle abstract messaging bubble layout placeholders, no trademarked app logos, no garbled text.",
    variations: ["Objeção de tempo", "Objeção de dificuldade técnica", "Dúvida sobre o que vem dentro"],
    recommendedRatios: ["4:5", "9:16", "1:1"],
    policyAndRightsNotes: "Não imitar marca registrada de mensageiros nem fingir que um roteiro ilustrativo é print real de cliente.",
    externalBenchmark: { label: "Formato validado para objeções (referência externa)", source: "Motion 2026" },
  },
  {
    id: "post-rede-social",
    number: 13,
    name: "Post de Rede Social / Tweet",
    shortName: "Post Social",
    description: "Cartão editorial inspirado em publicação curta com uma opinião forte ou insight do próprio perfil da marca.",
    funnelStages: ["TOPO"],
    objective: "Gerar identificação e engajamento em público frio com formato nativo de feed.",
    visualStructure: [
      "Cartão limpo de publicação autoral",
      "Perfil da própria marca ou especialista autorizado",
      "Insight ou opinião em 1 a 3 linhas",
      "Fundo neutro de alto contraste",
    ],
    infoHierarchy: ["1. Perfil autoral verdadeiro", "2. Frase de impacto (1–3 linhas)", "3. Contexto limpo"],
    compatibleProductTypes: ["curso", "mentoria", "comunidade", "guia_digital", "ebook", "software", "servico", "proprio"],
    recommendedSituations: ["Opiniões do nicho", "Quebra de mito", "Descoberta em público frio"],
    headlineExample: "Você não precisa de mais teoria solta — precisa de um passo a passo aplicável.",
    whyItWorks: "Formato nativo de texto curto reduz a percepção de anúncio e estimula salvamentos.",
    evidenceRequirements: {
      requiresRealProof: false,
      requiresAuthority: false,
      requiresRealDeadlineOrPrice: false,
      note: "Usar somente o perfil da própria marca ou especialista autorizado; nunca falsificar métricas de curtidas.",
    },
    basePrompt: "Clean minimalist dark editorial social-quote card centered on subtle gradient backdrop, generous negative space for 2-line statement, no fake platform icons or engagement counters.",
    variations: ["Quebra de mito do nicho", "Lição prática em 2 linhas", "Comparação curta de mentalidade"],
    recommendedRatios: ["4:5", "1:1", "9:16"],
    policyAndRightsNotes: "Proibido falsificar perfis, selos de verificado ou contadores de engajamento.",
    externalBenchmark: { label: "Formato de baixa resistência (referência externa)", source: "Motion · Admetrics 2026" },
  },
  {
    id: "manchete-noticia",
    number: 14,
    name: "Manchete / Notícia",
    shortName: "Manchete / Novidade",
    description: "Layout editorial de manchete destacando uma novidade concreta do produto ou dado público verificável.",
    funnelStages: ["TOPO", "MEIO"],
    objective: "Destacar lançamentos, atualizações ou dados verificáveis com estética editorial limpa.",
    visualStructure: [
      "Manchete clara no topo",
      "Imagem contextual relacionada ao produto",
      "Destaque objetivo da novidade",
      "Fonte real citada quando houver cobertura verdadeira",
    ],
    infoHierarchy: ["1. Manchete factual", "2. Imagem editorial", "3. Fonte real (se existir)"],
    compatibleProductTypes: ["software", "assinatura", "curso", "guia_digital", "produto_fisico", "servico", "proprio"],
    recommendedSituations: ["Lançamento de versão", "Novidade concreta", "Cobertura de mídia real"],
    headlineExample: "Novo guia reúne modelos prontos para acelerar sua rotina sem edição complexa",
    whyItWorks: "Hierarquia jornalística atrai atenção para novidades concretas com leitura imediata.",
    evidenceRequirements: {
      requiresRealProof: false,
      requiresAuthority: false,
      requiresRealDeadlineOrPrice: false,
      note: "Não inventar cobertura de imprensa nem imitar logotipos de veículos reais.",
    },
    basePrompt: "Modern editorial magazine-style layout with bold top headline area and crisp documentary photograph below, clean neutral styling, zero fake news channel logos.",
    variations: ["Lançamento de coleção/versão", "Destaque de dado público com fonte", "Cobertura real verificada"],
    recommendedRatios: ["4:5", "1:1", "9:16"],
    policyAndRightsNotes: "Proibido imitar portais/jornais reais ou fabricar matérias jornalísticas.",
    externalBenchmark: { label: "Formato editorial de novidade (referência externa)", source: "DemandCurve 2026" },
  },
  {
    id: "uma-ideia-so-tipografia",
    number: 15,
    name: "Uma Ideia Só (Tipografia)",
    shortName: "Tipografia Pura",
    description: "Uma única frase central em tipografia forte sobre fundo simples de alto contraste.",
    funnelStages: ["TOPO"],
    objective: "Testar ângulos de copy de forma rápida, barata e com leitura abaixo de 1 segundo.",
    visualStructure: [
      "Fundo chapado ou textura muito sutil",
      "Uma única frase central de até 10 palavras",
      "Alto contraste tipográfico",
      "No máximo uma linha secundária discreta",
    ],
    infoHierarchy: ["1. Frase central única", "2. Linha de apoio opcional"],
    compatibleProductTypes: ["pdf", "ebook", "guia_digital", "curso", "mentoria", "comunidade", "pack_templates", "planilha", "software", "assinatura", "servico", "proprio"],
    recommendedSituations: ["Validação rápida de ângulos", "Topo de funil", "Teste A/B de headlines"],
    headlineExample: "Você não tem falta de tempo. Tem falta de estrutura.",
    whyItWorks: "Em feeds saturados de fotos, uma peça tipográfica limpa cria contraste imediato.",
    evidenceRequirements: {
      requiresRealProof: false,
      requiresAuthority: false,
      requiresRealDeadlineOrPrice: false,
      note: "Excelente para começar testes mesmo antes de ter ensaio fotográfico ou depoimentos.",
    },
    basePrompt: "Ultra-clean dark carbon matte background (#050508) with subtle metallic sheen and minimal framing, completely empty center canvas optimized for bold high-contrast typography in the editor.",
    variations: ["Fundo carbono + texto branco", "Fundo claro + texto escuro", "Destaque em uma palavra-chave"],
    recommendedRatios: ["4:5", "1:1", "9:16"],
    policyAndRightsNotes: "Manter frase específica e honesta, sem promessas garantidas.",
    externalBenchmark: { label: "Ideal para testar ângulos (referência externa)", source: "Admetrics · GetHookd 2026" },
  },
  {
    id: "anti-anuncio",
    number: 16,
    name: "Anti-Anúncio",
    shortName: "Anti-Anúncio",
    description: "Quebra de expectativa com transparência, confissão real ou posicionamento honesto sobre para quem o produto NÃO é.",
    funnelStages: ["TOPO"],
    objective: "Quebrar fadiga criativa em público frio com honestidade radical.",
    visualStructure: [
      "Abertura que quebra o clichê publicitário",
      "Confissão ou filtro honesto de público",
      "Texto direto com personalidade",
      "Conexão clara com o benefício real",
    ],
    infoHierarchy: ["1. Quebra de expectativa", "2. Transparência sobre o produto", "3. Convite qualificado"],
    compatibleProductTypes: ["curso", "mentoria", "software", "assinatura", "guia_digital", "pack_templates", "servico", "proprio"],
    recommendedSituations: ["Público frio saturado", "Fadiga de anúncios convencionais", "Qualificação de leads"],
    headlineExample: "Não compre este material se você quer fórmula mágica sem aplicar.",
    whyItWorks: "Honestidade inesperada interrompe o padrão e aumenta a qualificação de quem clica.",
    evidenceRequirements: {
      requiresRealProof: false,
      requiresAuthority: false,
      requiresRealDeadlineOrPrice: false,
      note: "Não fabricar reclamações ou reviews falsas de clientes.",
    },
    basePrompt: "Raw minimalist editorial backdrop with stark contrast and generous negative space for bold counter-intuitive headline, authentic modern aesthetic.",
    variations: ["Para quem NÃO é", "O que este produto não promete", "Bastidor transparente"],
    recommendedRatios: ["4:5", "1:1", "9:16"],
    policyAndRightsNotes: "Não forjar avaliações negativas falsas atribuídas a clientes fictícios.",
    externalBenchmark: { label: "Quebra de padrão em público frio (referência externa)", source: "Admetrics 2026" },
  },
  {
    id: "anuncio-feio-foto-caseira",
    number: 17,
    name: "Anúncio Feio / Foto Caseira",
    shortName: "Foto Caseira",
    description: "Fotografia espontânea em luz natural com enquadramento cotidiano e texto simples.",
    funnelStages: ["TOPO"],
    objective: "Parecer conteúdo orgânico real e demonstrar uso cotidiano sem cara de estúdio.",
    visualStructure: [
      "Fotografia natural de celular",
      "Iluminação ambiente realista",
      "Produto em contexto real de uso",
      "Texto simples sem excesso de design",
    ],
    infoHierarchy: ["1. Cena cotidiana real do produto", "2. Legenda curta no terço superior"],
    compatibleProductTypes: ["pdf", "planilha", "pack_templates", "produto_fisico", "kit", "combo", "guia_digital", "software", "proprio"],
    recommendedSituations: ["Demonstração real de uso", "Produção ágil de variações", "Topo de funil"],
    headlineExample: "Olha como fica aberto na prática em menos de 2 minutos",
    whyItWorks: "Conteúdo com aparência real mistura-se ao feed e desperta curiosidade genuína.",
    evidenceRequirements: {
      requiresRealProof: false,
      requiresAuthority: false,
      requiresRealDeadlineOrPrice: false,
      note: "Usar cena fiel ao produto real; não simular uso ou tela que não existe.",
    },
    basePrompt: "Authentic handheld smartphone photo in natural window daylight, realistic desk setting showing real everyday usage context, slightly imperfect natural framing, no glossy studio look.",
    variations: ["Foto da tela do notebook em uso", "Material impresso sobre a mesa", "Uso prático no celular"],
    recommendedRatios: ["4:5", "9:16", "1:1"],
    policyAndRightsNotes: "Não simular funcionalidades inexistentes nem incluir itens de terceiros protegidos.",
    externalBenchmark: { label: "Alta naturalidade no feed (referência externa)", source: "DemandCurve · GetHookd 2026" },
  },
  {
    id: "tabuleiro-quatro-quadros",
    number: 18,
    name: "Tabuleiro de Quatro Quadros",
    shortName: "Grade 2×2",
    description: "Grade 2×2 alternando texto e imagem para apresentar produto, benefício e uso em uma peça.",
    funnelStages: ["MEIO"],
    objective: "Guiar o olhar em Z e entregar a riqueza de um carrossel em um único criativo estático.",
    visualStructure: [
      "Grade simétrica 2×2",
      "Quadro 1: Headline / gancho",
      "Quadro 2: Foto ou mockup do produto",
      "Quadro 3: Benefício principal",
      "Quadro 4: Demonstração de uso real",
    ],
    infoHierarchy: ["1. Leitura em Z (quadro 1 → 4)", "2. Equilíbrio texto/imagem", "3. Benefício claro"],
    compatibleProductTypes: ["pack_templates", "planilha", "curso", "kit", "combo", "produto_fisico", "software", "guia_digital", "proprio"],
    recommendedSituations: ["Produtos com múltiplos benefícios", "Meio de funil", "Demonstração visual rica"],
    headlineExample: "Escolha o modelo / [Produto] / Personalize rápido / [Em uso]",
    whyItWorks: "Combina clareza textual e demonstração visual em leitura rápida em Z.",
    evidenceRequirements: {
      requiresRealProof: false,
      requiresAuthority: false,
      requiresRealDeadlineOrPrice: false,
      note: "Cada quadro deve mostrar apenas recursos e entregáveis reais.",
    },
    basePrompt: "Crisp 2x2 grid collage layout alternating two clean dark typographic panels and two bright realistic product-in-use visual panels, cohesive lighting and palette.",
    variations: ["2×2 passo a passo", "2×2 benefícios + telas", "2×2 entregáveis + resultado"],
    recommendedRatios: ["4:5", "1:1", "9:16"],
    policyAndRightsNotes: "Manter máximo de 4–6 palavras por quadro textual para não poluir.",
    externalBenchmark: { label: "Riqueza de carrossel em 1 peça (referência externa)", source: "Admetrics 2026" },
  },
  {
    id: "destaque-de-beneficios-callouts",
    number: 19,
    name: "Destaque de Benefícios (Callouts)",
    shortName: "Callouts / Setas",
    description: "Produto no centro com 3 a 5 linhas ou setas apontando para benefícios e diferenciais objetivos.",
    funnelStages: ["MEIO", "FUNDO"],
    objective: "Explicar o produto num relance e responder objeções antes do clique.",
    visualStructure: [
      "Produto fiel centralizado",
      "3 a 5 chamadas curtas ao redor",
      "Setas ou linhas limpas apontando para detalhes",
      "Diferenciais reais e verificáveis",
    ],
    infoHierarchy: ["1. Produto central reconhecível", "2. 3–5 benefícios objetivos", "3. Condição de entrega"],
    compatibleProductTypes: ["pdf", "ebook", "guia_digital", "curso", "pack_templates", "planilha", "software", "assinatura", "produto_fisico", "kit", "combo", "proprio"],
    recommendedSituations: ["Meio e fundo de funil", "Produtos com diferenciais claros", "Responder objeções rapidamente"],
    headlineExample: "Acesso imediato · Modelos prontos · Passo a passo · Uso no celular",
    whyItWorks: "Elimina dúvidas técnicas em segundos com leitura visual direta.",
    evidenceRequirements: {
      requiresRealProof: false,
      requiresAuthority: false,
      requiresRealDeadlineOrPrice: false,
      note: "Cada seta deve apontar para um recurso ou entrega que realmente faz parte do produto.",
    },
    basePrompt: "Centered hero product mockup on clean dark carbon background with generous radial negative space for 4 subtle pointer callout labels around the product, crisp rim lighting.",
    variations: ["3 callouts essenciais", "5 callouts detalhados", "Callouts respondendo objeções"],
    recommendedRatios: ["4:5", "1:1", "9:16"],
    policyAndRightsNotes: "Não atribuir especificações técnicas ou garantias que não existam.",
    externalBenchmark: { label: "Alta clareza em meio/fundo (referência externa)", source: "DemandCurve · Motion 2026" },
  },
  {
    id: "meme",
    number: 20,
    name: "Meme",
    shortName: "Meme Contextual",
    description: "Humor contextual adaptado a uma situação familiar do público com ponte natural para o produto.",
    funnelStages: ["TOPO"],
    objective: "Gerar identificação leve, compartilhamento e abertura de atenção em público frio.",
    visualStructure: [
      "Situação cotidiana engraçada e familiar ao nicho",
      "Texto curto e direto",
      "Ponte natural para o produto no último quadro ou legenda",
      "Visual original livre de direitos autorais",
    ],
    infoHierarchy: ["1. Situação cômica reconhecível", "2. Virada leve", "3. Produto como alívio"],
    compatibleProductTypes: ["pdf", "ebook", "guia_digital", "curso", "pack_templates", "planilha", "software", "assinatura", "comunidade", "proprio"],
    recommendedSituations: ["Nichos compatíveis com humor", "Público frio", "Aumento de alcance orgânico"],
    headlineExample: "Eu achando que ia organizar tudo sozinho vs. eu 3 horas depois com 14 abas abertas",
    whyItWorks: "O humor gera identificação imediata e compartilhamento orgânico.",
    evidenceRequirements: {
      requiresRealProof: false,
      requiresAuthority: false,
      requiresRealDeadlineOrPrice: false,
      note: "Usar humor original e respeitoso; evitar imagens protegidas de filmes, séries ou celebridades.",
    },
    basePrompt: "Original two-panel relatable everyday illustration or candid office lifestyle scene contrasting chaotic frustration vs calm relief, clean top caption space, completely original characters free of third-party copyright.",
    variations: ["Expectativa vs. realidade", "Antes vs. depois bem-humorado", "Situação clássica do nicho"],
    recommendedRatios: ["4:5", "1:1", "9:16"],
    policyAndRightsNotes: "Respeitar direitos autorais: nunca usar frames de filmes, séries, personagens registrados ou fotos de terceiros sem licença.",
    externalBenchmark: { label: "Alto potencial de compartilhamento (referência externa)", source: "DemandCurve 2026" },
  },
] as const;

export function getCreativeFormatById(id: string): CreativeFormat | undefined {
  return CREATIVE_FORMATS_20.find((f) => f.id === id);
}

export function filterCreativeFormats(opts: {
  stage?: FunnelStage | "TODOS";
  productKind?: ProductKind | "TODOS";
  query?: string;
}): CreativeFormat[] {
  const q = (opts.query ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
  return CREATIVE_FORMATS_20.filter((f) => {
    if (opts.stage && opts.stage !== "TODOS" && !f.funnelStages.includes(opts.stage)) return false;
    if (opts.productKind && opts.productKind !== "TODOS" && !f.compatibleProductTypes.includes(opts.productKind)) return false;
    if (!q) return true;
    const hay = `${f.number} ${f.name} ${f.description} ${f.objective} ${f.recommendedSituations.join(" ")} ${f.headlineExample}`
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    return hay.includes(q);
  });
}