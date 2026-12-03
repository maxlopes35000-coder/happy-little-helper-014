/**
 * Biblioteca completa de formatos de criativo de imagem (prompt-302 → prompt-307 Fase 7).
 *
 * Organização aprovada pelo dono em 03/12/2026 ("Sim, usar aquela lista"):
 * 43 fichas canônicas = 20 formatos validados (creative-formats-20.ts) + 23 fichas estratégicas novas.
 * Os 40 nomes recebidos continuam pesquisáveis: 23 viram fichas, 8 são aliases, 4 variações e 5 marcadores
 * de apresentação/produção. As 23 fichas novas são HIPÓTESE EDITORIAL — não têm benchmark de conversão
 * próprio nem externo atribuído, e nunca são apresentadas como formatos "validados".
 */
import {
  CREATIVE_FORMATS_20,
  type CreativeFormat,
  type FunnelStage,
  type ProductKind,
} from "./creative-formats-20";

export type FormatLibrary = "VALIDADOS" | "ESTRATEGICA";
export type ReceivedNameKind = "ficha" | "alias" | "variacao" | "marcador";

const DIGITAL: ProductKind[] = ["pdf", "ebook", "guia_digital", "curso", "pack_templates", "planilha", "kit", "combo", "proprio"];
const DIGITAL_PLUS: ProductKind[] = [...DIGITAL, "mentoria", "comunidade", "software", "assinatura", "servico"];
const ALL: ProductKind[] = [...DIGITAL_PLUS, "produto_fisico", "afiliado"];

const HYPOTHESIS_BENCHMARK = {
  label: "Sem benchmark — hipótese editorial a validar com teste próprio",
  source: "Organização NINJA (lista de 40 nomes, prompt-302)",
} as const;

type Draft = Omit<CreativeFormat, "number" | "externalBenchmark" | "evidenceRequirements" | "recommendedRatios"> & {
  proof?: boolean;
  authority?: boolean;
  realDeadlineOrPrice?: boolean;
  evidenceNote: string;
  ratios?: CreativeFormat["recommendedRatios"];
};

const DRAFTS: Draft[] = [
  {
    id: "diagrama-de-venn",
    name: "Diagrama de Venn",
    shortName: "Venn",
    description: "Dois ou três círculos que mostram o ponto em que a necessidade do público encontra os atributos reais do produto.",
    funnelStages: ["TOPO", "MEIO"],
    objective: "Explicar em um olhar por que o produto ocupa uma interseção que o público reconhece.",
    visualStructure: ["2–3 círculos com rótulos curtos", "Produto no centro da interseção", "Fundo limpo e contraste alto", "CTA discreto na base"],
    infoHierarchy: ["1. Interseção (produto)", "2. Rótulos dos círculos", "3. CTA"],
    compatibleProductTypes: DIGITAL_PLUS,
    recommendedSituations: ["Posicionamento de nicho", "Produtos que unem duas áreas", "Público frio que precisa entender rápido"],
    headlineExample: "Organização + rapidez + sem planilha complicada = o kit",
    whyItWorks: "A interseção resume posicionamento sem texto longo; o cérebro lê a relação antes das palavras.",
    evidenceNote: "Cada círculo deve corresponder a um atributo real do produto ou a uma necessidade declarada do público.",
    basePrompt: "Minimal flat Venn diagram with three translucent overlapping circles on dark carbon background, empty label areas, glowing center intersection reserved for product mockup, crisp vector style.",
    variations: ["2 círculos (problema × solução)", "3 círculos (atributos)", "Venn humorado do nicho"],
    policyAndRightsNotes: "Não insinuar que concorrentes não atendem um círculo sem comparação verificável.",
  },
  {
    id: "nao-compre-isto",
    name: "Não compre isto (desqualificação honesta)",
    shortName: "Não compre isto",
    description: "Lista de quem NÃO deve comprar, deixando claro para quem o produto é — sinceridade como filtro.",
    funnelStages: ["MEIO", "FUNDO"],
    objective: "Aumentar a confiança e qualificar o clique afastando o público errado.",
    visualStructure: ["Título provocativo no topo", "3–4 perfis que não devem comprar", "Uma linha final para quem deve", "Produto pequeno, sem exagero"],
    infoHierarchy: ["1. Não compre se…", "2. Perfis desqualificados", "3. Para quem é", "4. CTA"],
    compatibleProductTypes: DIGITAL_PLUS,
    recommendedSituations: ["Reduzir reembolso", "Ofertas com público muito específico", "Remarketing de indecisos"],
    headlineExample: "Não compre este kit se você já tem um sistema que funciona",
    whyItWorks: "Desqualificar gera credibilidade e faz o público certo se reconhecer.",
    evidenceNote: "Os perfis desqualificados devem refletir limitações reais do produto, nunca falsa modéstia.",
    basePrompt: "Bold editorial typographic layout on dark background with large top headline zone, short checklist with crossed icons, small product mockup bottom right, honest minimal style.",
    variations: ["Lista de 'não compre se'", "Versão carta do criador", "Versão comparativa para quem é / não é"],
    policyAndRightsNotes: "Relacionado ao Anti-anúncio; não usar como manipulação reversa nem prometer resultado a quem 'deve' comprar.",
  },
  {
    id: "quadro-branco",
    name: "Quadro branco (explicação visual)",
    shortName: "Quadro branco",
    description: "Esquema desenhado à mão em quadro branco explicando o método, o processo ou a lógica do produto.",
    funnelStages: ["TOPO", "MEIO"],
    objective: "Ensinar algo útil em segundos e associar o produto ao método.",
    visualStructure: ["Quadro branco real ou ilustrado", "Setas e etapas numeradas", "Palavra-chave circulada", "Mão ou caneta para dar contexto humano"],
    infoHierarchy: ["1. Pergunta ou problema", "2. Esquema em etapas", "3. Produto como aprofundamento"],
    compatibleProductTypes: ["curso", "mentoria", "guia_digital", "ebook", "pdf", "software", "servico", "comunidade", "proprio"],
    recommendedSituations: ["Produtos educativos", "Consideração", "Explicar um método próprio"],
    headlineExample: "O método em 3 passos que está dentro do curso",
    whyItWorks: "Conteúdo educativo gera valor antes da venda e parece menos anúncio.",
    evidenceNote: "O esquema precisa refletir o conteúdo real do produto; reaproveita os roteiros educativos existentes.",
    basePrompt: "Photo of a real whiteboard with hand-drawn marker diagram, three numbered steps connected by arrows, one keyword circled in red marker, natural office light, empty space for headline at top.",
    variations: ["Passo a passo", "Erro vs. acerto", "Mapa do método"],
    policyAndRightsNotes: "Não reproduzir métodos registrados de terceiros nem usar logotipos.",
  },
  {
    id: "alerta-de-estoque-baixo",
    name: "Alerta de estoque baixo",
    shortName: "Estoque baixo",
    description: "Aviso de disponibilidade limitada, somente quando a quantidade é real, oficial e atualizada.",
    funnelStages: ["FUNDO"],
    objective: "Informar uma limitação real para quem já decidiu comprar.",
    visualStructure: ["Aviso de quantidade real", "Produto identificado", "Data/hora da informação", "CTA direto"],
    infoHierarchy: ["1. Quantidade real e data", "2. Produto", "3. CTA"],
    compatibleProductTypes: ["produto_fisico", "afiliado", "mentoria", "servico", "kit"],
    recommendedSituations: ["Vitrine de afiliado com estoque oficial informado", "Vagas reais de mentoria/serviço", "Lotes físicos documentados"],
    headlineExample: "Restam 12 vagas na turma de março (contagem oficial de hoje)",
    whyItWorks: "Escassez real ajuda quem já está decidido a não adiar.",
    realDeadlineOrPrice: true,
    evidenceNote: "BLOQUEADO sem estoque/vagas reais e atualizados. Infoproduto digital sem limitação real nunca usa este formato; o app não controla estoque de afiliado.",
    basePrompt: "Clean product photo on dark background with a discreet amber status bar area at top reserved for a real stock notice, no fake countdown timers, honest retail style.",
    variations: ["Vagas reais", "Lote físico oficial", "Última turma com data real"],
    policyAndRightsNotes: "Escassez falsa é prática enganosa; nunca inventar números nem contagem regressiva.",
  },
  {
    id: "pedido-de-desculpas",
    name: "Pedimos desculpas (comunicação transparente)",
    shortName: "Pedimos desculpas",
    description: "Comunicado sincero sobre uma falha real (atraso, erro, mudança) e o que foi feito para corrigir.",
    funnelStages: ["MEIO", "FUNDO"],
    objective: "Recuperar confiança e reabrir a conversa com quem já conhece a marca.",
    visualStructure: ["Título 'Pedimos desculpas' simples", "O que aconteceu em 1 frase", "O que mudou", "Assinatura do responsável"],
    infoHierarchy: ["1. Reconhecimento", "2. Correção feita", "3. Convite"],
    compatibleProductTypes: ALL,
    recommendedSituations: ["Depois de um problema real", "Reabertura de carrinho", "Atualização de produto"],
    headlineExample: "Pedimos desculpas: o acesso atrasou 2 dias. Veja o que mudamos.",
    whyItWorks: "Transparência é rara em anúncio e gera atenção e simpatia.",
    evidenceNote: "Só usar quando a falha e a correção forem reais; nunca inventar reclamação para gerar curiosidade.",
    basePrompt: "Simple letter-style note on plain paper texture, warm soft light, generous empty space for a short apology headline and signature, sincere minimal look.",
    variations: ["Carta do criador", "Nota curta", "Antes/depois da correção"],
    policyAndRightsNotes: "Não usar desculpa fictícia como gancho de venda.",
  },
  {
    id: "novo-vs-antigo",
    name: "Novo vs. antigo",
    shortName: "Novo vs. antigo",
    description: "Comparação entre o jeito antigo e o jeito novo de resolver o mesmo problema (método, ferramenta ou versão).",
    funnelStages: ["TOPO", "MEIO"],
    objective: "Mostrar evolução de processo sem prometer resultado individual.",
    visualStructure: ["Tela dividida ao meio", "Lado antigo dessaturado", "Lado novo nítido", "Rótulos curtos"],
    infoHierarchy: ["1. Jeito antigo", "2. Jeito novo", "3. Produto como ponte"],
    compatibleProductTypes: ["software", "assinatura", "curso", "pack_templates", "planilha", "servico", "produto_fisico", "afiliado", "proprio"],
    recommendedSituations: ["Software/assinatura", "Atualização de versão", "Métodos que substituem planilhas manuais"],
    headlineExample: "Antes: 6 planilhas soltas. Agora: um painel só.",
    whyItWorks: "Comparar processos é concreto e evita a promessa de transformação pessoal.",
    evidenceNote: "Comparar funcionalidades reais; números de economia de tempo só com medição.",
    basePrompt: "Split-screen composition: left side desaturated cluttered old workflow, right side clean bright organized modern workflow, same desk and lighting, clear divider line, label space on each side.",
    variations: ["Processo manual vs. automatizado", "Versão 1 vs. versão 2", "Ferramenta antiga vs. nova"],
    policyAndRightsNotes: "Não confundir com antes/depois de resultado; não citar concorrente pelo nome.",
  },
  {
    id: "caso-de-emergencia",
    name: "Em caso de emergência",
    shortName: "Caso de emergência",
    description: "Visual de 'quebre o vidro' mostrando o produto como recurso para um momento de necessidade imediata do dia a dia.",
    funnelStages: ["TOPO"],
    objective: "Associar o produto a uma situação concreta e reconhecível em que ele ajuda.",
    visualStructure: ["Caixa 'em caso de emergência'", "Produto dentro da caixa", "Situação cotidiana nomeada", "Tom leve"],
    infoHierarchy: ["1. Situação", "2. Produto como recurso", "3. CTA"],
    compatibleProductTypes: DIGITAL_PLUS.concat(["produto_fisico", "afiliado"]),
    recommendedSituations: ["Produtos de uso pontual", "Datas comemorativas", "Público frio"],
    headlineExample: "Em caso de 'esqueci o presente', quebre o vidro",
    whyItWorks: "Metáfora visual imediata que liga produto a um momento concreto.",
    evidenceNote: "Sem alarmismo: nunca usar emergência real de saúde, segurança ou dinheiro.",
    basePrompt: "Red-framed wall-mounted emergency glass box with small hammer, product mockup inside the box, clean wall, playful but realistic lighting, top caption space.",
    variations: ["Quebre o vidro", "Kit de sobrevivência do nicho", "Botão de pânico humorado"],
    policyAndRightsNotes: "Evitar em saúde/finanças; não sugerir risco que não existe.",
  },
  {
    id: "busca-no-google",
    name: "Pergunta de busca",
    shortName: "Pergunta de busca",
    description: "Barra de busca genérica com a pergunta real que o público digita, e o produto como resposta.",
    funnelStages: ["TOPO", "MEIO"],
    objective: "Encontrar o público pela intenção que ele já tem.",
    visualStructure: ["Barra de busca genérica (sem marca)", "Pergunta real do público", "Sugestões de autocompletar plausíveis", "Produto como resposta"],
    infoHierarchy: ["1. Pergunta", "2. Resposta curta", "3. Produto"],
    compatibleProductTypes: ALL,
    recommendedSituations: ["Produtos que resolvem dúvidas frequentes", "Topo de funil", "SEO + anúncios"],
    headlineExample: "\"como organizar as finanças da casa\" — a resposta cabe em 1 planilha",
    whyItWorks: "Reproduz o momento exato de dúvida do público.",
    evidenceNote: "Interface genérica e autoral; nunca fingir resultado real, ranking ou endosso do Google.",
    basePrompt: "Generic minimal search bar UI mockup without any brand logo, rounded input box with typed question area, a few autocomplete suggestion lines, dark mode, product mockup below.",
    variations: ["Autocompletar", "Pergunta + resposta", "Busca às 3 da manhã"],
    policyAndRightsNotes: "Não usar logotipo, cores ou interface proprietária de buscadores.",
  },
  {
    id: "problema-vs-solucao",
    name: "Problema → Solução",
    shortName: "Problema → Solução",
    description: "Metade com o problema reconhecível, metade com o produto resolvendo — sem comparar concorrentes.",
    funnelStages: ["TOPO", "MEIO"],
    objective: "Ligar uma dor clara a uma solução clara.",
    visualStructure: ["Lado do problema", "Seta ou divisória", "Lado da solução com produto", "Rótulos de 2–4 palavras"],
    infoHierarchy: ["1. Dor", "2. Solução", "3. CTA"],
    compatibleProductTypes: ALL,
    recommendedSituations: ["Low ticket público frio", "Serviços", "Produtos de nicho"],
    headlineExample: "Problema: 40 abas abertas. Solução: um checklist.",
    whyItWorks: "Clareza máxima: o público entende a utilidade em um olhar.",
    evidenceNote: "A solução mostrada precisa existir no produto; a dor deve vir do público cadastrado.",
    basePrompt: "Two-panel layout: left panel shows a relatable messy problem scene in muted tones, right panel shows clean solved state with product mockup in bright tones, arrow between panels.",
    variations: ["Horizontal", "Vertical para Stories", "Dor em pergunta"],
    policyAndRightsNotes: "Diferente de Nós vs. Eles; não prometer resolução garantida.",
  },
  {
    id: "efeito-colateral",
    name: "Efeito colateral",
    shortName: "Efeito colateral",
    description: "Benefício secundário inesperado e comprovável do produto, contado com humor ('efeito colateral: …').",
    funnelStages: ["TOPO", "MEIO"],
    objective: "Ampliar o desejo com um benefício extra real.",
    visualStructure: ["Rótulo estilo bula/aviso", "Efeito colateral bem-humorado", "Produto", "Nota de rodapé honesta"],
    infoHierarchy: ["1. Efeito colateral", "2. Produto", "3. CTA"],
    compatibleProductTypes: DIGITAL_PLUS.concat(["produto_fisico", "afiliado"]),
    recommendedSituations: ["Benefícios secundários reais", "Público frio", "Humor leve"],
    headlineExample: "Efeito colateral: você vai começar a gostar de planejar a semana",
    whyItWorks: "Humor + benefício inesperado chamam atenção sem promessa central exagerada.",
    evidenceNote: "Efeito precisa ser comprovável. Em saúde, revisão estrita: nunca usar linguagem médica ou de bula real.",
    basePrompt: "Playful label-style card on dark background resembling a generic notice sticker, empty lines for a humorous side-effect text, product mockup beside it, soft studio light.",
    variations: ["Rótulo de aviso", "Lista de efeitos colaterais", "Depoimento-humor (autorizado)"],
    policyAndRightsNotes: "Proibido em produtos de saúde que imitem bula ou efeito clínico.",
  },
  {
    id: "oferta-em-pacote",
    name: "Oferta em pacote (bundle)",
    shortName: "Pacote",
    description: "Composição comercial do pacote: itens reais somados, preço do conjunto e o que entra de bônus.",
    funnelStages: ["MEIO", "FUNDO"],
    objective: "Deixar claro o valor do conjunto em relação aos itens separados.",
    visualStructure: ["Itens reais agrupados", "Sinal de + entre itens", "Preço real do pacote", "Bônus separados"],
    infoHierarchy: ["1. Itens do pacote", "2. Preço do conjunto", "3. CTA"],
    compatibleProductTypes: ["kit", "combo", "pack_templates", "curso", "produto_fisico", "afiliado", "planilha", "proprio"],
    recommendedSituations: ["Combos", "Order bump", "Datas comerciais"],
    headlineExample: "Planilha + guia + 30 modelos no mesmo pacote",
    whyItWorks: "Somar itens tangíveis torna a oferta mais concreta.",
    realDeadlineOrPrice: true,
    evidenceNote: "Preço e itens precisam ser reais; 'valor separado' só quando os itens são vendidos separados de verdade.",
    basePrompt: "Flat-lay of several real product mockups grouped with plus signs between them, dark carbon background, clear area at bottom for bundle price, crisp commercial light.",
    variations: ["Soma de itens", "Pacote + bônus", "Versão sem preço para teste"],
    policyAndRightsNotes: "Relacionado a Banner e Unboxing; não inventar 'valor total' fictício.",
  },
  {
    id: "manchete-com-dado",
    name: "Manchete com dado",
    shortName: "Dado em destaque",
    description: "Um número grande, com fonte e data, como argumento principal da peça.",
    funnelStages: ["TOPO", "MEIO"],
    objective: "Chamar atenção com um fato verificável relevante ao problema.",
    visualStructure: ["Número grande no topo", "Contexto em 1 linha", "Fonte e data visíveis", "Produto discreto"],
    infoHierarchy: ["1. Número", "2. Contexto", "3. Fonte", "4. Produto"],
    compatibleProductTypes: ALL,
    recommendedSituations: ["Temas com pesquisas públicas", "Autoridade de conteúdo", "Público analítico"],
    headlineExample: "7 em cada 10 … (fonte: pesquisa pública, ano) — só com dado real",
    whyItWorks: "Números específicos param a rolagem e dão credibilidade quando têm fonte.",
    proof: true,
    evidenceNote: "Exige dado real com fonte, data e contexto; nunca número estimado apresentado como fato.",
    basePrompt: "Bold oversized numeric typography centered on dark background, small source caption line at bottom, minimal accent line, clean editorial data poster style.",
    variations: ["Um número", "Comparação de dois números", "Dado + pergunta"],
    policyAndRightsNotes: "Citar fonte pública; não arredondar para exagerar.",
  },
  {
    id: "hack-101",
    name: "Hack 101 (tutorial rápido)",
    shortName: "Hack 101",
    description: "Uma dica prática e completa em uma imagem, com o produto como próximo passo.",
    funnelStages: ["TOPO"],
    objective: "Entregar valor imediato e criar reciprocidade.",
    visualStructure: ["Título 'Dica rápida'", "3 passos curtos", "Resultado do passo", "Produto como aprofundamento"],
    infoHierarchy: ["1. Dica", "2. Passos", "3. Produto"],
    compatibleProductTypes: DIGITAL_PLUS,
    recommendedSituations: ["Produtos educativos", "Orgânico + anúncio", "Retenção"],
    headlineExample: "Hack: organize o mês inteiro em 10 minutos (3 passos)",
    whyItWorks: "Valor antes da venda; o público salva e compartilha.",
    evidenceNote: "A dica precisa ser verdadeira e funcionar sem o produto; reaproveita roteiros educativos existentes.",
    basePrompt: "Clean tutorial card layout with three numbered step blocks and small icons, dark theme, top headline zone, product mockup small in the corner.",
    variations: ["3 passos", "Antes/depois do hack", "Carrossel de dicas"],
    policyAndRightsNotes: "Não prometer resultado garantido com a dica.",
  },
  {
    id: "print-de-email",
    name: "Print de e-mail",
    shortName: "Print de e-mail",
    description: "Comunicado escrito como um e-mail autoral (remetente genérico ou o próprio criador).",
    funnelStages: ["MEIO", "FUNDO"],
    objective: "Dar tom pessoal e de bastidor à comunicação.",
    visualStructure: ["Interface de e-mail genérica", "Assunto curto", "Corpo de 2–3 linhas", "Assinatura do criador"],
    infoHierarchy: ["1. Assunto", "2. Mensagem", "3. CTA"],
    compatibleProductTypes: DIGITAL_PLUS,
    recommendedSituations: ["Remarketing", "Lançamentos", "Atualizações"],
    headlineExample: "Assunto: abri as inscrições (e explico por quê)",
    whyItWorks: "Formato familiar e pessoal que parece mensagem, não anúncio.",
    evidenceNote: "Sem falsificar remetente, cliente ou plataforma de e-mail; conteúdo autoral ou autorizado.",
    basePrompt: "Generic email client UI mockup without any brand logo, subject line area and short body text placeholder, sender avatar placeholder, dark mode, clean.",
    variations: ["E-mail do criador", "Resposta a uma dúvida (autorizada)", "E-mail de bastidor"],
    policyAndRightsNotes: "Não imitar Gmail/Outlook nem e-mails de clientes reais sem autorização.",
  },
  {
    id: "reconsidere-esta-escolha",
    name: "Reconsidere esta escolha",
    shortName: "Reconsidere",
    description: "Provocação respeitosa sobre um erro comum do público, sem ofender (nome público para 'Don't Be Idiot').",
    funnelStages: ["TOPO"],
    objective: "Quebrar padrão com tom firme e respeitoso.",
    visualStructure: ["Pergunta direta", "Erro comum nomeado", "Alternativa", "Produto"],
    infoHierarchy: ["1. Provocação", "2. Erro", "3. Alternativa"],
    compatibleProductTypes: DIGITAL_PLUS,
    recommendedSituations: ["Público frio cansado de anúncio igual", "Nichos com erro comum conhecido"],
    headlineExample: "Ainda anotando tudo em papel solto? Reconsidere.",
    whyItWorks: "Contraste de tom chama atenção; respeito mantém a confiança.",
    evidenceNote: "Nunca insultar o público nem atributos pessoais; o erro deve ser comportamental e comum.",
    basePrompt: "Bold high-contrast typographic poster on dark background with a single direct question headline area, small product mockup, confident minimal style.",
    variations: ["Pergunta direta", "Erro × alternativa", "Versão humorada"],
    policyAndRightsNotes: "Plataformas punem linguagem ofensiva ou que aponta características pessoais.",
  },
  {
    id: "podcast-conversa",
    name: "Conversa estilo podcast",
    shortName: "Podcast",
    description: "Quadro de conversa educativa (duas pessoas ou criador + convidado) com frase-chave em destaque.",
    funnelStages: ["TOPO", "MEIO"],
    objective: "Transmitir autoridade de conteúdo por meio de uma conversa.",
    visualStructure: ["Cena de estúdio com microfones", "Legenda com frase-chave", "Nome dos participantes reais", "Produto citado"],
    infoHierarchy: ["1. Frase-chave", "2. Quem falou", "3. Produto"],
    compatibleProductTypes: ["curso", "mentoria", "comunidade", "ebook", "guia_digital", "servico", "software", "proprio"],
    recommendedSituations: ["Criador com conteúdo em áudio/vídeo", "Autoridade", "Consideração"],
    headlineExample: "\"O erro não é falta de tempo, é falta de sistema\" — trecho do episódio",
    whyItWorks: "Formato de conteúdo, não de anúncio; frase forte gera curiosidade.",
    authority: true,
    evidenceNote: "Participantes reais e autorizados. Conversa gerada por IA só com capacidade real e identificação transparente.",
    basePrompt: "Podcast studio scene with two microphones and soft key light, blurred background, large caption area at bottom for a quote, no real person likeness unless provided and authorized.",
    variations: ["Frase do episódio", "Pergunta do convidado", "Corte de bastidor"],
    policyAndRightsNotes: "Não simular pessoa real nem atribuir falas inventadas.",
  },
  {
    id: "tier-list",
    name: "Tier list",
    shortName: "Tier list",
    description: "Ranking em faixas (S, A, B, C) por critérios publicados, com o produto posicionado honestamente.",
    funnelStages: ["TOPO", "MEIO"],
    objective: "Atrair pela comparação e mostrar critérios claros.",
    visualStructure: ["Faixas S/A/B/C coloridas", "Itens por faixa", "Critérios visíveis", "Produto na faixa justificada"],
    infoHierarchy: ["1. Ranking", "2. Critérios", "3. Produto"],
    compatibleProductTypes: ALL,
    recommendedSituations: ["Comparar métodos ou ferramentas", "Nichos com muitas opções", "Afiliados"],
    headlineExample: "Tier list dos métodos de organização (critérios na imagem)",
    whyItWorks: "Formato nativo de redes sociais que gera debate e salvamento.",
    evidenceNote: "Critérios publicados e verificáveis; não rebaixar concorrente sem base.",
    basePrompt: "Tier list board with colored horizontal rows labeled S A B C D, empty item slots, dark background, clean flat design, space for criteria caption.",
    variations: ["Métodos", "Ferramentas do nicho", "Erros comuns"],
    policyAndRightsNotes: "Não usar logotipos de terceiros sem permissão.",
  },
  {
    id: "zero-estrelas",
    name: "Zero estrelas (crítica real ou dramatização)",
    shortName: "Zero estrelas",
    description: "Crítica negativa real respondida com bom humor, ou dramatização claramente identificada.",
    funnelStages: ["MEIO"],
    objective: "Transformar objeção em argumento com transparência.",
    visualStructure: ["Card de avaliação com estrelas vazias", "Crítica (real ou rotulada)", "Resposta da marca", "Produto"],
    infoHierarchy: ["1. Crítica", "2. Resposta", "3. Produto"],
    compatibleProductTypes: ALL,
    recommendedSituations: ["Objeções conhecidas", "Marcas com humor", "Produtos 'diferentes demais'"],
    headlineExample: "\"Zero estrelas: o kit é organizado demais\" (dramatização)",
    whyItWorks: "O inesperado gera curiosidade e responde objeção.",
    proof: true,
    evidenceNote: "Crítica real exige autorização/fonte; dramatização precisa do selo DRAMATIZAÇÃO visível. Nunca avaliação falsa.",
    basePrompt: "Generic review card mockup with five empty star outlines, short review text placeholder, reply bubble below, dark mode, no platform branding.",
    variations: ["Crítica real respondida", "Dramatização rotulada", "Objeção em formato de review"],
    policyAndRightsNotes: "Avaliação falsa é proibida; não imitar marketplaces.",
  },
  {
    id: "mito-vs-fato",
    name: "Mito vs. fato",
    shortName: "Mito vs. fato",
    description: "Contraste educativo entre uma crença comum e o fato verificável.",
    funnelStages: ["TOPO", "MEIO"],
    objective: "Educar e posicionar o produto como fonte confiável.",
    visualStructure: ["Coluna MITO", "Coluna FATO", "Ícones ✕ e ✓", "Fonte do fato"],
    infoHierarchy: ["1. Mito", "2. Fato", "3. Fonte", "4. Produto"],
    compatibleProductTypes: DIGITAL_PLUS.concat(["produto_fisico", "afiliado"]),
    recommendedSituations: ["Nichos com desinformação", "Produtos educativos", "Consideração"],
    headlineExample: "Mito: precisa de horas por dia. Fato: 15 minutos com método.",
    whyItWorks: "Corrigir crenças gera autoridade e curiosidade.",
    evidenceNote: "O fato precisa ser verificável e com fonte quando for afirmação técnica.",
    basePrompt: "Two-column comparison card with MYTH and FACT headers, cross and check icons, dark carbon background, clean typography zones, small source line at bottom.",
    variations: ["1 mito", "3 mitos em carrossel", "Pergunta + fato"],
    policyAndRightsNotes: "Saúde e finanças exigem fonte e revisão.",
  },
  {
    id: "problemas-riscados",
    name: "Problemas riscados",
    shortName: "Problemas riscados",
    description: "Lista de problemas/objeções riscados um a um, mostrando o que o produto resolve.",
    funnelStages: ["MEIO", "FUNDO"],
    objective: "Responder objeções de forma visual e rápida.",
    visualStructure: ["Lista de problemas", "Risco em cada item resolvido", "Produto ao lado", "CTA"],
    infoHierarchy: ["1. Problemas", "2. Riscos (resolvido)", "3. Produto"],
    compatibleProductTypes: ALL,
    recommendedSituations: ["Objeções cadastradas", "Remarketing", "Páginas de vendas"],
    headlineExample: "~~Sem tempo~~ ~~Sem organização~~ ~~Sem método~~",
    whyItWorks: "O gesto de riscar comunica resolução de forma imediata.",
    evidenceNote: "Só riscar o que o produto realmente resolve; relacionado a Callouts.",
    basePrompt: "Handwritten-style checklist on paper texture with several lines crossed out by a red marker stroke, product mockup on the side, top headline area.",
    variations: ["Objeções", "Dores", "Tarefas eliminadas"],
    policyAndRightsNotes: "Não prometer eliminação garantida de problemas.",
  },
  {
    id: "voce-pode-evitar",
    name: "Você pode evitar",
    shortName: "Você pode evitar",
    description: "Erros comuns que o público pode evitar, com o produto como forma de prevenção.",
    funnelStages: ["TOPO", "MEIO"],
    objective: "Ativar a prevenção de perdas sem medo exagerado.",
    visualStructure: ["Título 'Você pode evitar'", "3 erros comuns", "Como evitar", "Produto"],
    infoHierarchy: ["1. Erros", "2. Como evitar", "3. Produto"],
    compatibleProductTypes: ALL,
    recommendedSituations: ["Nichos com erros caros conhecidos", "Topo", "Conteúdo educativo"],
    headlineExample: "3 erros que você pode evitar antes de montar seu primeiro orçamento",
    whyItWorks: "Evitar perdas motiva mais do que ganhar; o tom educativo mantém a confiança.",
    evidenceNote: "Sem garantia absoluta de que o erro não acontecerá.",
    basePrompt: "Clean educational card with three numbered warning-free icons, calm amber accent, dark background, top headline zone, product mockup small.",
    variations: ["3 erros", "1 erro caro", "Checklist preventivo"],
    policyAndRightsNotes: "Não explorar medo nem prometer proteção total.",
  },
  {
    id: "nos-vs-nos",
    name: "Nós vs. nós (versões próprias)",
    shortName: "Nós vs. nós",
    description: "Comparação entre versões ou planos do próprio produto para ajudar a escolher.",
    funnelStages: ["MEIO", "FUNDO"],
    objective: "Facilitar a decisão entre opções reais da própria marca.",
    visualStructure: ["Duas ou três colunas", "Planos/versões reais", "Diferenças objetivas", "Recomendação por perfil"],
    infoHierarchy: ["1. Opções", "2. Diferenças", "3. Para quem é cada uma"],
    compatibleProductTypes: ["software", "assinatura", "curso", "mentoria", "kit", "combo", "pack_templates", "servico", "proprio"],
    recommendedSituations: ["Vários planos", "Upsell", "Versão nova"],
    headlineExample: "Kit básico ou completo? Veja qual faz sentido para você.",
    whyItWorks: "Reduz indecisão mostrando diferenças reais.",
    realDeadlineOrPrice: true,
    evidenceNote: "Somente versões/planos que existem, com preço e conteúdo reais; relacionado a Novo vs. antigo.",
    basePrompt: "Pricing-comparison style layout with two or three clean columns, empty feature rows with check icons, dark theme, highlighted recommended column outline.",
    variations: ["Básico vs. completo", "Versão 1 vs. 2", "Mensal vs. anual"],
    policyAndRightsNotes: "Não criar plano 'isca' inexistente.",
  },
  {
    id: "aviso-educativo",
    name: "Aviso (alerta educativo)",
    shortName: "Aviso",
    description: "Alerta proporcional e verificável sobre um risco real do nicho, com orientação.",
    funnelStages: ["TOPO"],
    objective: "Parar a rolagem com um alerta útil e verdadeiro.",
    visualStructure: ["Faixa de aviso âmbar", "Risco em 1 frase", "Orientação", "Produto como apoio"],
    infoHierarchy: ["1. Aviso", "2. Orientação", "3. Produto"],
    compatibleProductTypes: ALL,
    recommendedSituations: ["Riscos reais conhecidos do nicho", "Mudanças de regra/política", "Topo"],
    headlineExample: "Aviso: a regra mudou este mês — veja o que muda para você",
    whyItWorks: "Alertas relevantes chamam atenção imediata.",
    evidenceNote: "O risco precisa ser real e com fonte; proporcional, sem alarmismo.",
    basePrompt: "Amber caution stripe banner across the top of a dark card, short alert text area, calm informative layout, small product mockup at bottom.",
    variations: ["Mudança de regra", "Erro comum", "Prazo oficial real"],
    policyAndRightsNotes: "Não imitar alertas de sistema, governo ou plataformas.",
  },
];

export const CREATIVE_FORMATS_STRATEGIC_23: readonly CreativeFormat[] = DRAFTS.map((d, i) => {
  const { proof, authority, realDeadlineOrPrice, evidenceNote, ratios, ...rest } = d;
  return {
    ...rest,
    number: 21 + i,
    recommendedRatios: ratios ?? ["4:5", "9:16", "1:1"],
    evidenceRequirements: {
      requiresRealProof: Boolean(proof),
      requiresAuthority: Boolean(authority),
      requiresRealDeadlineOrPrice: Boolean(realDeadlineOrPrice),
      note: evidenceNote,
    },
    externalBenchmark: HYPOTHESIS_BENCHMARK,
  };
});

export const CREATIVE_FORMATS_ALL: readonly CreativeFormat[] = [...CREATIVE_FORMATS_20, ...CREATIVE_FORMATS_STRATEGIC_23];

export function formatLibraryOf(format: Pick<CreativeFormat, "number">): FormatLibrary {
  return format.number <= 20 ? "VALIDADOS" : "ESTRATEGICA";
}

export interface ReceivedFormatName {
  n: number;
  received: string;
  kind: ReceivedNameKind;
  /** Ficha canônica onde o nome vive. Marcadores apontam para null (são apresentação/produção, aplicáveis a várias fichas). */
  targetId: string | null;
  note: string;
}

/** Os 40 nomes recebidos e onde cada um vive na biblioteca. */
export const RECEIVED_FORMAT_NAMES_40: readonly ReceivedFormatName[] = [
  { n: 1, received: "X Reasons Why", kind: "alias", targetId: "listicle-lista-numerada", note: "Lista de motivos." },
  { n: 2, received: "IG Story", kind: "marcador", targetId: null, note: "Canal/apresentação: use a proporção 9:16 de qualquer ficha." },
  { n: 3, received: "Us vs Them", kind: "alias", targetId: "nos-vs-eles", note: "Mesmo formato." },
  { n: 4, received: "Venn Diagram", kind: "ficha", targetId: "diagrama-de-venn", note: "Ficha nova." },
  { n: 5, received: "Don't Buy This", kind: "ficha", targetId: "nao-compre-isto", note: "Ficha nova." },
  { n: 6, received: "iPhone Notes", kind: "alias", targetId: "bloco-de-notas", note: "Sem imitar a interface da Apple." },
  { n: 7, received: "Text Message", kind: "alias", targetId: "print-de-conversa", note: "Mesmo formato." },
  { n: 8, received: "Whiteboard", kind: "ficha", targetId: "quadro-branco", note: "Ficha nova." },
  { n: 9, received: "Low Stock Alert", kind: "ficha", targetId: "alerta-de-estoque-baixo", note: "Bloqueada sem estoque real." },
  { n: 10, received: "We're Sorry", kind: "ficha", targetId: "pedido-de-desculpas", note: "Ficha nova." },
  { n: 11, received: "Customer Testimonial", kind: "alias", targetId: "depoimento-em-destaque", note: "Mesmo formato." },
  { n: 12, received: "New vs Old", kind: "ficha", targetId: "novo-vs-antigo", note: "Ficha nova." },
  { n: 13, received: "Breaking News", kind: "alias", targetId: "manchete-noticia", note: "Sem urgência fictícia." },
  { n: 14, received: "Transformation", kind: "alias", targetId: "antes-e-depois", note: "Comparação entre estados." },
  { n: 15, received: "Reddit Style", kind: "variacao", targetId: "post-rede-social", note: "Sem falsificar usuários ou votos." },
  { n: 16, received: "Case of Emergency", kind: "ficha", targetId: "caso-de-emergencia", note: "Ficha nova." },
  { n: 17, received: "Google Search", kind: "ficha", targetId: "busca-no-google", note: "Interface genérica, sem marca." },
  { n: 18, received: "Problem vs Solution", kind: "ficha", targetId: "problema-vs-solucao", note: "Ficha nova." },
  { n: 19, received: "Side Effect", kind: "ficha", targetId: "efeito-colateral", note: "Revisão estrita em saúde." },
  { n: 20, received: "Bundle Offer", kind: "ficha", targetId: "oferta-em-pacote", note: "Ficha nova." },
  { n: 21, received: "Stat Headline", kind: "ficha", targetId: "manchete-com-dado", note: "Exige fonte." },
  { n: 22, received: "Doodle", kind: "marcador", targetId: null, note: "Estilo visual aplicável a várias fichas." },
  { n: 23, received: "Hack 101", kind: "ficha", targetId: "hack-101", note: "Ficha nova." },
  { n: 24, received: "Email Screenshot", kind: "ficha", targetId: "print-de-email", note: "Sem falsificar remetente." },
  { n: 25, received: "Don't Be Idiot", kind: "ficha", targetId: "reconsidere-esta-escolha", note: "Nome público respeitoso." },
  { n: 26, received: "Meme", kind: "alias", targetId: "meme", note: "Mesmo formato." },
  { n: 27, received: "Trustpilot Reviews", kind: "variacao", targetId: "depoimento-em-destaque", note: "Avaliações com fonte verificável e autorização." },
  { n: 28, received: "Text on Skin", kind: "variacao", targetId: "texto-posicao-inusitada", note: "Exige autorização da pessoa." },
  { n: 29, received: "Native", kind: "marcador", targetId: null, note: "Linguagem de apresentação; publicidade identificável." },
  { n: 30, received: "Claymation", kind: "marcador", targetId: null, note: "Técnica de produção; geração não disponível no app." },
  { n: 31, received: "AI Podcast", kind: "ficha", targetId: "podcast-conversa", note: "IA só com identificação transparente." },
  { n: 32, received: "Tier List", kind: "ficha", targetId: "tier-list", note: "Ficha nova." },
  { n: 33, received: "Zero Stars", kind: "ficha", targetId: "zero-estrelas", note: "Nunca avaliação falsa." },
  { n: 34, received: "Greenscreen", kind: "marcador", targetId: null, note: "Técnica de produção sobre conteúdo autorizado." },
  { n: 35, received: "X Signs", kind: "variacao", targetId: "listicle-lista-numerada", note: "Sinais de necessidade, sem diagnóstico sensível." },
  { n: 36, received: "Myth vs Fact", kind: "ficha", targetId: "mito-vs-fato", note: "Ficha nova." },
  { n: 37, received: "Crossed Out Problems", kind: "ficha", targetId: "problemas-riscados", note: "Ficha nova." },
  { n: 38, received: "You Can Avoid", kind: "ficha", targetId: "voce-pode-evitar", note: "Ficha nova." },
  { n: 39, received: "Us vs Us", kind: "ficha", targetId: "nos-vs-nos", note: "Ficha nova." },
  { n: 40, received: "Warning", kind: "ficha", targetId: "aviso-educativo", note: "Ficha nova." },
];

export const RECEIVED_NAME_KIND_LABEL: Record<ReceivedNameKind, string> = {
  ficha: "Ficha própria",
  alias: "Outro nome de",
  variacao: "Variação de",
  marcador: "Apresentação/produção",
};

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "")
    .toLowerCase()
    .trim();

/** Outros nomes (recebidos) que levam a uma ficha — para a busca e para exibir no cartão. */
export function receivedNamesFor(formatId: string): ReceivedFormatName[] {
  return RECEIVED_FORMAT_NAMES_40.filter((r) => r.targetId === formatId);
}

/** Resolve um nome (pt ou em, inclusive os 40 recebidos) para a ficha canônica. */
export function resolveCreativeFormatName(name: string): { format: CreativeFormat | null; entry: ReceivedFormatName | null } {
  const q = norm(name);
  if (!q) return { format: null, entry: null };
  const entry = RECEIVED_FORMAT_NAMES_40.find((r) => norm(r.received) === q) ?? null;
  if (entry) return { format: CREATIVE_FORMATS_ALL.find((f) => f.id === entry.targetId) ?? null, entry };
  const format = CREATIVE_FORMATS_ALL.find((f) => norm(f.name) === q || norm(f.shortName) === q || f.id === q) ?? null;
  return { format, entry: null };
}

export function filterAllCreativeFormats(opts: {
  stage?: FunnelStage | "TODOS";
  productKind?: ProductKind | "TODOS";
  library?: FormatLibrary | "TODAS";
  query?: string;
}): CreativeFormat[] {
  const q = norm(opts.query ?? "");
  return CREATIVE_FORMATS_ALL.filter((f) => {
    if (opts.library && opts.library !== "TODAS" && formatLibraryOf(f) !== opts.library) return false;
    if (opts.stage && opts.stage !== "TODOS" && !f.funnelStages.includes(opts.stage)) return false;
    if (opts.productKind && opts.productKind !== "TODOS" && !f.compatibleProductTypes.includes(opts.productKind)) return false;
    if (!q) return true;
    const aliases = receivedNamesFor(f.id).map((r) => r.received).join(" ");
    const hay = norm(`${f.number} ${f.name} ${f.shortName} ${aliases} ${f.description} ${f.objective} ${f.recommendedSituations.join(" ")} ${f.headlineExample}`);
    return hay.includes(q);
  });
}

export function libraryCounts() {
  const by = (k: ReceivedNameKind) => RECEIVED_FORMAT_NAMES_40.filter((r) => r.kind === k).length;
  return {
    validated: CREATIVE_FORMATS_20.length,
    strategic: CREATIVE_FORMATS_STRATEGIC_23.length,
    total: CREATIVE_FORMATS_ALL.length,
    received: RECEIVED_FORMAT_NAMES_40.length,
    fichas: by("ficha"),
    aliases: by("alias"),
    variations: by("variacao"),
    markers: by("marcador"),
  };
}
