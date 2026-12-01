import { hasFakeClaim, type Blocks } from "./offer-plan";
import { buyerReview, type KitDoc } from "./deliverable-kit";

export interface SalesHookTemplate {
  id: string;
  category: string;
  name: string;
  goal: string;
  audience: string;
  problem: string;
  desire: string;
  titleExample: string;
  videoOpening: string;
  adExample: string;
  safePromise: string;
  objections: string[];
  misleadingRisks: string[];
}

export const SALES_HOOKS: readonly SalesHookTemplate[] = [
  { id: "dor-imediata", category: "Dor imediata", name: "Alívio do gargalo de hoje", goal: "Captar atenção pela fricção diária", audience: "Pessoas travadas na rotina", problem: "Acúmulo de tarefas sem clareza", desire: "Voltar a ter controle do dia", titleExample: "Como destravar sua rotina em 15 minutos por dia sem planilhas complexas", videoOpening: "Se você termina o dia com a sensação de que trabalhou muito e avançou pouco, veja este passo prático.", adExample: "Pare de improvisar sua semana: use um roteiro objetivo para organizar prioridades.", safePromise: "Estrutura pronta para organizar suas tarefas diárias com menos atrito.", objections: ["Não tenho tempo para aprender mais um método"], misleadingRisks: ["Nunca prometer fim total do estresse ou resultado imediato garantido"] },
  { id: "desejo", category: "Desejo", name: "Resultado concreto desejado", goal: "Conectar o produto ao objetivo prático", audience: "Quem já sabe o que quer construir", problem: "Falta de caminho estruturado", desire: "Executar com clareza e previsibilidade", titleExample: "O roteiro prático para tirar seu primeiro material digital do papel", videoOpening: "Você não precisa de mais teoria solta — precisa de uma sequência clara de execução.", adExample: "Transforme seu conhecimento em um guia estruturado usando modelos editáveis.", safePromise: "Passo a passo organizado para criar e revisar sua primeira versão.", objections: ["Nunca produzi um material antes"], misleadingRisks: ["Evitar prometer faturamento ou renda garantida"] },
  { id: "curiosidade", category: "Curiosidade", name: "Pergunta aberta honesta", goal: "Despertar interesse sem clickbait enganoso", audience: "Público frio em descoberta", problem: "Repetir erros invisíveis no processo", desire: "Descobrir uma abordagem mais simples", titleExample: "O detalhe de organização que costuma travar quem tenta criar consistência", videoOpening: "Antes de baixar mais um aplicativo, olhe o único passo que quase todo mundo pula.", adExample: "Por que a maioria abandona o planejamento na segunda semana? Veja como simplificar.", safePromise: "Checklist objetivo para identificar e corrigir o ponto onde a rotina trava.", objections: ["Será só conteúdo genérico?"], misleadingRisks: ["Não criar mistério falso sobre 'segredo oculto'"] },
  { id: "economia-tempo", category: "Economia de tempo", name: "Atalho de estrutura pronta", goal: "Mostrar redução de retrabalho", audience: "Profissionais e autônomos ocupados", problem: "Começar do zero toda semana", desire: "Economizar horas operacionais", titleExample: "Templates prontos para parar de montar documentos do zero", videoOpening: "Quanto tempo você perde formatando o mesmo documento toda semana?", adExample: "Use modelos estruturados e adapte ao seu caso em poucos minutos.", safePromise: "Modelos prontos e editáveis para acelerar sua rotina de trabalho.", objections: ["Serve para o meu ramo?"], misleadingRisks: ["Não inventar estatísticas de 'economize exatamente X horas' sem medição"] },
  { id: "economia-dinheiro", category: "Economia de dinheiro", name: "Prevenção de desperdício", goal: "Destacar controle e clareza financeira", audience: "Famílias e pequenos negócios", problem: "Gastos dispersos sem visibilidade", desire: "Controlar melhor o orçamento", titleExample: "Checklist de organização financeira para enxergar para onde vai cada gasto", videoOpening: "Antes de cortar tudo, você precisa enxergar com clareza onde o orçamento vaza.", adExample: "Organize entradas, despesas fixas e metas mensais em um painel simples.", safePromise: "Ferramenta prática para registrar e revisar seu orçamento mensal.", objections: ["Não sei mexer em planilhas difíceis"], misleadingRisks: ["Nunca prometer enriquecimento ou quitar dívidas em prazo garantido"] },
  { id: "facilidade", category: "Facilidade", name: "Entrada sem barreira técnica", goal: "Reduzir medo de complexidade", audience: "Iniciantes absolutos", problem: "Ferramentas técnicas intimidadoras", desire: "Aplicar hoje sem curva longa", titleExample: "Guia direto ao ponto para iniciantes aplicarem sem jargão técnico", videoOpening: "Se os tutoriais que você viu pareciam complicados demais, este guia foi feito para começar simples.", adExample: "Linguagem clara, exemplos visuais e checklist passo a passo.", safePromise: "Explicação acessível e prática para dar os primeiros passos com autonomia.", objections: ["Sou totalmente iniciante"], misleadingRisks: ["Não prometer resultado sem esforço ou 'no piloto automático'"] },
  { id: "transformacao", category: "Transformação", name: "Evolução por processo", goal: "Mostrar mudança real de rotina/habilidade", audience: "Quem busca mudança sustentável", problem: "Começar animado e parar no meio", desire: "Construir hábito consistente", titleExample: "Do improviso diário a uma rotina documentada em 4 semanas", videoOpening: "Mudança duradoura não nasce de força de vontade extrema, mas de um sistema simples.", adExample: "Acompanhe sua evolução semanal com metas alcançáveis e revisões rápidas.", safePromise: "Estrutura de acompanhamento para sustentar novos hábitos semana a semana.", objections: ["Já tentei outras vezes e parei"], misleadingRisks: ["Não prometer transformação garantida ou resultados médicos/clínicos"] },
  { id: "aprendizagem", category: "Aprendizagem", name: "Domínio prático de habilidade", goal: "Posicionar o material como treino aplicável", audience: "Estudantes e profissionais em evolução", problem: "Assistir aulas sem conseguir aplicar", desire: "Aprender praticando", titleExample: "Caderno de exercícios práticos para sair da teoria e aplicar hoje", videoOpening: "A diferença entre assistir e dominar está na prática guiada.", adExample: "Exemplos reais, exercícios comentados e roteiro de revisão.", safePromise: "Material focado em prática guiada com exemplos claros.", objections: ["Preciso de experiência prévia?"], misleadingRisks: ["Não prometer certificação oficial se não existir"] },
  { id: "erro-comum", category: "Erro comum", name: "Alerta educativo", goal: "Gerar autoridade apontando falhas frequentes", audience: "Quem já tenta e não vê avanço", problem: "Insistir em abordagem ineficiente", desire: "Corrigir a rota com método", titleExample: "3 erros comuns ao montar sua oferta (e como revisar antes de lançar)", videoOpening: "Se sua página não gera resposta, confira se você não caiu em um destes três erros.", adExample: "Revise clareza, público e entregável antes de gastar com divulgação.", safePromise: "Checklist de revisão para evitar falhas básicas de posicionamento.", objections: ["Meu caso é diferente"], misleadingRisks: ["Evitar tom alarmista ou ataques a terceiros"] },
  { id: "problema-ignorado", category: "Problema ignorado", name: "Ponto cego operacional", goal: "Revelar etapa esquecida que trava o resultado", audience: "Empreendedores e gestores", problem: "Ignorar preparação e acompanhamento", desire: "Operar com previsibilidade", titleExample: "O passo esquecido entre criar um produto e conseguir os primeiros clientes", videoOpening: "Quase todo mundo foca só na criação e esquece como apresentar o valor com clareza.", adExample: "Organize oferta, entregável e comunicação de forma coerente.", safePromise: "Roteiro prático cobrindo a etapa de preparação que costuma ficar de fora.", objections: ["Isso vai dar muito trabalho?"], misleadingRisks: ["Não exagerar gravidade nem inventar estatísticas"] },
  { id: "antes-depois", category: "Antes e depois", name: "Comparativo comprovável de organização", goal: "Ilustrar ganho estrutural real (somente com prova verdadeira)", audience: "Público visual", problem: "Desordem visível no processo atual", desire: "Clareza estrutural imediata", titleExample: "Antes e depois real: como uma planilha bagunçada vira painel objetivo", videoOpening: "Veja a diferença real entre anotações soltas e um modelo estruturado.", adExample: "Mostre apenas capturas reais do próprio material antes e depois da organização.", safePromise: "Exemplo real da estrutura final que você recebe no material.", objections: ["Consigo adaptar para minha realidade?"], misleadingRisks: ["Proibido usar antes/depois falso, manipulado ou promessa corporal/financeira"] },
  { id: "comparacao", category: "Comparação", name: "Improviso vs. método", goal: "Ajudar o comprador a comparar opções", audience: "Público em fase de decisão", problem: "Fazer tudo manualmente sem padrão", desire: "Ter padrão replicável", titleExample: "Improvisar toda semana vs. trabalhar com kit estruturado", videoOpening: "Compare o tempo e o desgaste de criar do zero com usar um modelo testado.", adExample: "Veja o que muda na prática quando você segue um roteiro validável.", safePromise: "Comparativo transparente do que está incluso no material.", objections: ["Vale a pena pagar por isso?"], misleadingRisks: ["Não difamar marcas concorrentes nem inventar dados comparativos"] },
  { id: "metodo", category: "Método", name: "Etapas numeradas claras", goal: "Transmitir previsibilidade e organização", audience: "Pessoas analíticas e práticas", problem: "Excesso de informação sem ordem", desire: "Seguir uma sequência lógica", titleExample: "Sistema em 4 passos para organizar, revisar e publicar seu material", videoOpening: "Em vez de 50 dicas soltas, siga esta sequência de quatro passos.", adExample: "Etapa 1: definir escopo. Etapa 2: estruturar. Etapa 3: revisar. Etapa 4: apresentar.", safePromise: "Sequência organizada em etapas objetivas com checklist de cada fase.", objections: ["Quanto tempo leva cada etapa?"], misleadingRisks: ["Proibido chamar de 'método científico' sem estudo real"] },
  { id: "organizacao", category: "Organização", name: "Tudo em um só lugar", goal: "Atrair quem sofre com dispersão", audience: "Profissionais multitarefa e famílias", problem: "Informações espalhadas em vários lugares", desire: "Centralizar e simplificar", titleExample: "Central prática para reunir rotina, metas e checklists em um único caderno", videoOpening: "Chega de procurar anotações em cinco lugares diferentes.", adExample: "Organize semana, compromissos e prioridades em páginas prontas.", safePromise: "Kit unificado pronto para usar ou imprimir.", objections: ["Funciona no celular e impresso?"], misleadingRisks: ["Não prometer integração automática que não existe"] },
  { id: "conveniencia", category: "Conveniência", name: "Pronto para aplicar hoje", goal: "Valorizar praticidade imediata", audience: "Pessoas com agenda cheia", problem: "Falta de energia para criar do zero", desire: "Ter algo pronto e adaptável", titleExample: "Material pronto para baixar, adaptar e usar ainda hoje", videoOpening: "Criado para quem precisa de praticidade imediata sem aulas intermináveis.", adExample: "Acesso direto ao arquivo organizado em seções curtas.", safePromise: "Entrega clara e pronta para adaptação imediata ao seu contexto.", objections: ["É fácil de editar?"], misleadingRisks: ["Explicitar exatamente os formatos incluídos (ex.: PDF)"] },
  { id: "oportunidade-sazonal", category: "Oportunidade sazonal", name: "Preparação para data específica", goal: "Aproveitar calendário real sem escassez falsa", audience: "Público interessado na data do calendário", problem: "Deixar o planejamento para a última hora", desire: "Chegar pronto na data", titleExample: "Kit de preparação para organizar sua rotina antes da próxima data sazonal", videoOpening: "Quem se organiza algumas semanas antes evita correria e improviso.", adExample: "Planeje com antecedência usando checklists específicos para esta época.", safePromise: "Material temático estruturado para antecipar sua organização.", objections: ["Ainda dá tempo de usar?"], misleadingRisks: ["Proibido criar urgência falsa ('só hoje', 'últimas vagas')"] },
];

export interface CombinationInput {
  audience: string;
  pain: string;
  desire: string;
  solution: string;
  format: string;
  differential: string;
}

export interface CombinationResult {
  ok: boolean;
  blockedReason?: string;
  headline: string;
  videoHook: string;
  safePromise: string;
  angleSummary: string;
}

export function generateHookCombination(input: CombinationInput): CombinationResult {
  const clean = {
    audience: input.audience.trim(),
    pain: input.pain.trim(),
    desire: input.desire.trim(),
    solution: input.solution.trim(),
    format: input.format.trim(),
    differential: input.differential.trim(),
  };
  if (!clean.audience || !clean.pain || !clean.desire || !clean.solution || !clean.format) {
    return {
      ok: false,
      blockedReason: "Preencha público, dor, desejo, solução e formato para gerar a combinação.",
      headline: "", videoHook: "", safePromise: "", angleSummary: "",
    };
  }
  const combinedText = Object.values(clean).join(" ");
  if (hasFakeClaim(combinedText)) {
    return {
      ok: false,
      blockedReason: "Remova promessas de resultado garantido, números de vendas ou escassez artificial.",
      headline: "", videoHook: "", safePromise: "", angleSummary: "",
    };
  }
  const diff = clean.differential ? ` com ${clean.differential}` : "";
  return {
    ok: true,
    headline: `${clean.format} para ${clean.audience}: ${clean.solution}${diff}`,
    videoHook: `Se você é ${clean.audience} e enfrenta ${clean.pain.toLowerCase()}, veja como usar ${clean.format.toLowerCase()} para avançar rumo a ${clean.desire.toLowerCase()}.`,
    safePromise: `Material original em formato ${clean.format} focado em ajudar ${clean.audience} a trabalhar ${clean.desire.toLowerCase()}${diff}, sem promessas irreais.`,
    angleSummary: `Público: ${clean.audience} · Dor: ${clean.pain} · Desejo: ${clean.desire} · Solução: ${clean.solution} · Formato: ${clean.format}${clean.differential ? ` · Diferencial: ${clean.differential}` : ""}`,
  };
}

export interface QualityAuditResult {
  score: number;
  status: "VERDE" | "AMARELO" | "VERMELHO";
  problems: string[];
  suggestions: string[];
  blockedByClaims: boolean;
}

/** Automated quality audit for Stage 2 (Offer). Flags missing fundamentals and prohibited claims. */
export function evaluateOfferQuality(blocks: Blocks): QualityAuditResult {
  const problems: string[] = [];
  const suggestions: string[] = [];
  let points = 0;

  const avatar = blocks.avatar?.data;
  if (avatar?.ocupacao?.trim() && avatar?.dor?.trim() && avatar?.desejo?.trim()) points += 20;
  else problems.push("Avatar incompleto: defina ocupação, maior dor e maior desejo.");

  const mec = blocks.mecanismo?.data;
  if (mec?.nome?.trim() && (mec?.explicacao?.trim().length ?? 0) >= 30) points += 20;
  else problems.push("Mecanismo único curto ou vazio: explique claramente como o produto entrega valor.");

  const dores = blocks.dores?.data.itens?.filter((x) => x.trim().length > 3) ?? [];
  if (dores.length >= 3) points += 15;
  else problems.push("Cadastre pelo menos 3 dores concretas do público.");

  const prova = blocks.prova?.data.itens?.filter((x) => x.trim().length > 3) ?? [];
  if (prova.length >= 1) points += 15;
  else suggestions.push("Adicione ao menos uma prova real verificável (amostra do produto ou garantia).");

  const preco = blocks.preco?.data;
  if (preco?.justificativa?.trim() && preco?.garantia_texto?.trim()) points += 15;
  else problems.push("Preencha justificativa do preço e texto de garantia.");

  const bumps = blocks.bumps?.data.itens?.filter((b) => b.nome.trim().length > 2) ?? [];
  if (bumps.length >= 1) points += 8;
  else suggestions.push("Considere adicionar 1 order bump complementar de baixo ticket.");

  if (blocks.upsell?.data.nome?.trim()) points += 7;
  else suggestions.push("Defina um upsell opcional coerente com o próximo passo do cliente.");

  const allText = JSON.stringify(blocks);
  const blockedByClaims = hasFakeClaim(allText);
  if (blockedByClaims) {
    problems.unshift("Detectada promessa proibida (depoimento falso, vendas inventadas, escassez artificial ou método científico sem prova).");
    points = Math.min(points, 35);
  }

  const status = blockedByClaims || points < 50 ? "VERMELHO" : points >= 80 ? "VERDE" : "AMARELO";
  return { score: points, status, problems, suggestions, blockedByClaims };
}

export const EXPORT_FORMATS = [
  { id: "pdf", label: "PDF (impressão / navegador)", available: true, note: "Disponível e preserva acentuação com Noto Sans." },
  { id: "epub", label: "EPUB", available: false, note: "Planejado — ainda não implementado." },
  { id: "docx", label: "DOCX", available: false, note: "Planejado — ainda não implementado." },
] as const;

export interface DeliverableQualityResult {
  score: number;
  status: "VERDE" | "AMARELO" | "VERMELHO";
  dimensions: { depth: number; clarity: number; originality: number; consistency: number };
  problems: string[];
  suggestions: string[];
}

export function evaluateDeliverableQuality(doc: KitDoc, promiseText: string): DeliverableQualityResult {
  const review = buyerReview(doc, promiseText);
  const textPages = doc.pieces.flatMap((p) => p.pages.filter((pg) => pg.kind === "text"));
  const totalWords = textPages.reduce((acc, pg) => acc + (pg.kind === "text" ? pg.body.trim().split(/\s+/).filter(Boolean).length : 0), 0);

  const depth = Math.min(25, review.contract.contentPages * 5 + Math.min(10, Math.floor(totalWords / 60)));
  const clarity = (doc.title.trim().length >= 4 ? 10 : 0) + (doc.audience.trim().length >= 3 ? 10 : 0) + (doc.pieces.length >= 1 ? 5 : 0);
  const hasBrandIssue = review.items.some((i) => i.level === "bloqueia" && i.text.includes("marca"));
  const originality = hasBrandIssue ? 0 : 25;
  const consistency = review.blocked ? 5 : 25;
  const score = depth + clarity + originality + consistency;

  const problems: string[] = [];
  const suggestions: string[] = [];
  if (review.contract.contentPages === 0) problems.push("Arquivo vazio: adicione peças e páginas reais antes de considerar o produto pronto.");
  else if (review.contract.contentPages < 3 && totalWords < 180) problems.push("Conteúdo superficial: adicione exemplos práticos, capítulos ou exercícios verificáveis.");
  for (const item of review.items) {
    if (item.level === "bloqueia") problems.push(item.text);
    else if (item.level === "atenção") suggestions.push(item.text);
  }
  if (doc.pieces.length < 2) suggestions.push("Organize o material em pelo menos 2 seções/peças com conclusão prática.");

  const status = review.blocked || score < 50 ? "VERMELHO" : score >= 80 ? "VERDE" : "AMARELO";
  return { score, status, dimensions: { depth, clarity, originality, consistency }, problems, suggestions };
}

export interface CreativeBlueprint {
  id: string;
  label: string;
  channelHint: string;
  hook: string;
  development: string;
  problem: string;
  solution: string;
  differential: string;
  cta: string;
}

export const CREATIVE_BLUEPRINTS: readonly CreativeBlueprint[] = [
  { id: "video-curto", label: "Vídeo curto", channelHint: "Vertical 9:16 (20–40s)", hook: "Frase direta sobre a dor principal nos 3 primeiros segundos.", development: "Mostre rapidamente o cenário real do público.", problem: "Aponte o gargalo que trava o dia a dia.", solution: "Apresente o material como caminho prático.", differential: "Destaque o formato organizado e pronto para uso.", cta: "Convide a conhecer os detalhes na página (sem urgência falsa)." },
  { id: "reels", label: "Reels", channelHint: "Instagram Reels 9:16", hook: "Pergunta aberta de identificação imediata.", development: "Corte dinâmico exibindo o passo a passo do material.", problem: "Mostre o custo de continuar no improviso.", solution: "Apresente a estrutura do kit/guia.", differential: "Foque na simplicidade de aplicação real.", cta: "Direcione para o link da bio ou página da oferta." },
  { id: "shorts", label: "Shorts", channelHint: "YouTube Shorts 9:16", hook: "Mini-aula de 1 ideia útil nos primeiros 5 segundos.", development: "Entregue um passo concreto já no vídeo.", problem: "Explique por que dicas soltas não bastam.", solution: "Mostre onde está o material completo organizado.", differential: "Destaque checklists e exemplos incluídos.", cta: "Convide a acessar a descrição para ver o conteúdo completo." },
  { id: "stories", label: "Stories", channelHint: "Sequência de 3 a 5 quadros", hook: "Enquete ou pergunta simples de contexto.", development: "Mostre bastidores reais do material sendo revisado.", problem: "Resuma a dificuldade mais citada pelo público.", solution: "Mostre uma página real do entregável.", differential: "Explique claramente o que está incluso e o que não está.", cta: "Link direto para conhecer a oferta." },
  { id: "imagem-anuncio", label: "Imagem de anúncio", channelHint: "Feed 1:1 ou 4:5", hook: "Título curto de alta legibilidade.", development: "Subtítulo especificando para quem é.", problem: "Nomeie a dor em 1 linha.", solution: "Mostre prévia visual real do produto.", differential: "Selo claro do formato (ex.: PDF estruturado).", cta: "Botão objetivo: Ver detalhes do material." },
  { id: "carrossel", label: "Carrossel", channelHint: "5 a 7 cards educativos", hook: "Capa com promessa clara e verificável.", development: "Cards 2–4 explicam erros comuns e passos práticos.", problem: "Card 2 detalha o problema enfrentado.", solution: "Card 5 apresenta o material completo.", differential: "Card 6 mostra índice/páginas reais.", cta: "Último card convida a acessar a página." },
  { id: "produto", label: "Criativo de produto", channelHint: "Foco na demonstração", hook: "Mostre o arquivo/kit aberto já no início.", development: "Folheie seções reais sem esconder nada.", problem: "Contraste com começar do zero.", solution: "Detalhe cada peça entregue.", differential: "Mostre acabamento, sumário e exercícios.", cta: "Convide a conferir a lista completa de itens." },
  { id: "educativo", label: "Criativo educativo", channelHint: "Conteúdo de utilidade", hook: "Ensine um conceito útil em 1 frase.", development: "Demonstre com exemplo simples.", problem: "Explique onde as pessoas costumam travar.", solution: "Conecte ao guia completo.", differential: "Sem promessas exageradas; foco em clareza.", cta: "Convide a aprofundar no material completo." },
  { id: "demonstracao", label: "Criativo de demonstração", channelHint: "Tela ou mesa real", hook: "Veja por dentro antes de decidir.", development: "Mostre uso prático passo a passo.", problem: "Elimine dúvida sobre como funciona.", solution: "Exiba o resultado organizado da estrutura.", differential: "Transparência total do entregável.", cta: "Convide a acessar a página para ver garantia e formato." },
  { id: "comparacao", label: "Criativo de comparação", channelHint: "Improviso vs. estrutura", hook: "Dois jeitos de fazer a mesma tarefa.", development: "Lado A: anotações soltas. Lado B: kit estruturado.", problem: "Mostre retrabalho e perda de foco no lado A.", solution: "Apresente o fluxo organizado no lado B.", differential: "Comparação justa baseada no formato real.", cta: "Convide a testar o modelo organizado." },
  { id: "prova-real", label: "Criativo de prova real", channelHint: "Somente com evidência verificável", hook: "Mostre uma amostra real ou feedback autorizado.", development: "Contextualize qual problema real estava sendo resolvido.", problem: "Descreva o cenário inicial sem exagero.", solution: "Mostre qual parte do material foi usada.", differential: "Transparência: sem resultados garantidos ou depoimentos fabricados.", cta: "Convide a ver as amostras na página." },
  { id: "lancamento", label: "Criativo de lançamento", channelHint: "Apresentação oficial da oferta", hook: "Apresente o nome e propósito do novo material.", development: "Explique por que foi criado e para quem serve.", problem: "Recapitule a dor central resolvida.", solution: "Liste as peças e formato de entrega.", differential: "Mostre garantia real e transparência do escopo.", cta: "Convide a conhecer a página oficial." },
];

export function buildCreativeScript(blueprintId: string, offerName: string, blocks: Blocks) {
  const bp = CREATIVE_BLUEPRINTS.find((b) => b.id === blueprintId) ?? CREATIVE_BLUEPRINTS[0]!;
  const audience = blocks.avatar?.data.ocupacao?.trim() || "seu público principal";
  const pain = blocks.avatar?.data.dor?.trim() || blocks.dores?.data.itens?.[0]?.trim() || "a principal dificuldade da rotina";
  const mechanism = blocks.mecanismo?.data.nome?.trim() || offerName;
  return {
    blueprint: bp,
    notice: "Roteiro base para revisão manual — nenhuma peça garante conversão ou vendas sem teste real.",
    steps: [
      { step: "1. Gancho inicial", text: `${bp.hook} (Público: ${audience})` },
      { step: "2. Desenvolvimento", text: bp.development },
      { step: "3. Apresentação do problema", text: `${bp.problem} — Dor central: ${pain}.` },
      { step: "4. Apresentação da solução", text: `${bp.solution} — Oferta: ${offerName}.` },
      { step: "5. Diferencial", text: `${bp.differential} — Mecanismo: ${mechanism}.` },
      { step: "6. Chamada para ação", text: bp.cta },
    ],
  };
}