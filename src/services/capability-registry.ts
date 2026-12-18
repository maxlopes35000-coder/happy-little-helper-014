/**
 * Ninja Capability Registry (pure). Every useful thing the platform can do is one capability.
 * Implementation state is DERIVED, never hand-claimed: a capability tied to a menu screen inherits
 * the screen's evidence (system-diagnostics EVIDENCE + navigation registry). "Implementado e testado"
 * requires an automated test file; demonstration screens are "parcial"; "Em breve" screens are
 * planned or blocked. Availability (can I use it right now?) is a separate field.
 */
import { navigationRegistry, tabStatus } from "../config/navigation-registry";
import { EVIDENCE } from "./system-diagnostics";

export type Domain =
  | "renda" | "pesquisa" | "produtos" | "afiliados" | "comercio" | "publicidade" | "seo" | "conteudo"
  | "distribuicao" | "funis" | "analytics" | "experimentacao" | "automacao" | "financas" | "global"
  | "ia" | "seguranca" | "infra" | "ux" | "conhecimento" | "qualidade";

export const DOMAIN_LABEL: Record<Domain, string> = {
  renda: "Renda online", pesquisa: "Pesquisa de mercado", produtos: "Produtos e validação", afiliados: "Afiliados",
  comercio: "Comércio", publicidade: "Publicidade", seo: "SEO", conteudo: "Conteúdo e criativos",
  distribuicao: "Distribuição", funis: "Funis", analytics: "Dados e métricas", experimentacao: "Experimentação",
  automacao: "Automação", financas: "Finanças", global: "Mercados globais", ia: "Inteligência artificial",
  seguranca: "Segurança", infra: "Integrações e infraestrutura", ux: "Experiência de uso",
  conhecimento: "Conhecimento", qualidade: "Qualidade",
};

export type ImplementationState =
  | "implementado_testado" | "aguardando_configuracao" | "aguardando_credenciais" | "parcial"
  | "em_desenvolvimento" | "planejado" | "bloqueado" | "indisponivel" | "desativado";

export const STATE_LABEL: Record<ImplementationState, string> = {
  implementado_testado: "Implementado e testado",
  aguardando_configuracao: "Implementado, aguardando configuração",
  aguardando_credenciais: "Implementado, aguardando credenciais",
  parcial: "Parcialmente implementado",
  em_desenvolvimento: "Em desenvolvimento",
  planejado: "Planejado",
  bloqueado: "Bloqueado por dependência",
  indisponivel: "Indisponível",
  desativado: "Desativado",
};

export const STATE_ORDER: ImplementationState[] = [
  "implementado_testado", "aguardando_configuracao", "aguardando_credenciais", "parcial",
  "em_desenvolvimento", "planejado", "bloqueado", "indisponivel", "desativado",
];

export type Availability = "disponivel" | "precisa_configuracao" | "precisa_credenciais" | "indisponivel";

export const AVAILABILITY_LABEL: Record<Availability, string> = {
  disponivel: "Disponível agora",
  precisa_configuracao: "Precisa configurar",
  precisa_credenciais: "Precisa de chave de acesso externa",
  indisponivel: "Ainda não pode ser usada",
};

export type Permission = "ver_projeto" | "editar_projeto" | "gerenciar_integracoes" | "ver_financas" | "gerenciar_pessoas";

export const PERMISSION_LABEL: Record<Permission, string> = {
  ver_projeto: "Qualquer membro do projeto",
  editar_projeto: "Membros que editam o projeto (todos exceto Leitor)",
  gerenciar_integracoes: "Dono ou Administrador",
  ver_financas: "Dono, Administrador, Gerente ou Analista",
  gerenciar_pessoas: "Dono ou Administrador",
};

export type CapabilityDef = {
  id: string;
  name: string;
  domain: Domain;
  description: string;
  objective: string;
  inputs: string[];
  output: string;
  dependencies?: string[];
  dataSources: string[];
  integrations?: string[];
  permission: Permission;
  cost?: string;
  /** Screen evidence key in system-diagnostics EVIDENCE (`module/tab`). */
  screen?: string;
  href?: string;
  /** For capabilities with no screen yet. */
  declared?: Extract<ImplementationState, "em_desenvolvimento" | "planejado" | "bloqueado" | "indisponivel" | "desativado">;
  /** Works only partly even though its screen is ready (e.g. nothing saved yet). */
  partial?: boolean;
  needs?: "credenciais" | "configuracao";
  acceptance: string[];
  limitations: string[];
  docs?: string;
  nextAction: { label: string; href?: string };
  /** Words and phrases people use when they want this (Portuguese). */
  intents: string[];
};

export type Capability = CapabilityDef & {
  state: ImplementationState;
  availability: Availability;
  tests: string[];
  changelog: { date: string; note: string }[];
};

const REGISTERED_AT = "2026-10-25";
const INTEGRACOES = "/integrations";

const DEFS: CapabilityDef[] = [
  // ── Renda online
  { id: "renda.catalogo", name: "Catálogo de oportunidades de renda", domain: "renda", screen: "radar/renda", href: "/oportunidades-renda",
    description: "Registrar e filtrar formas legítimas de ganhar dinheiro online: afiliados, serviços, trabalho remoto, microtarefas, conteúdo e produtos próprios.",
    objective: "Ter num só lugar as oportunidades que você encontrou, com fonte oficial, países aceitos, custos e situação.",
    inputs: ["Nome e categoria", "Link da fonte oficial", "Países e idiomas", "Forma de pagamento e taxas"], output: "Lista filtrável com situação (em análise, aprovada, descartada).",
    dataSources: ["Oportunidades que você cadastra"], permission: "editar_projeto",
    acceptance: ["Cadastro salvo no projeto", "Filtros por categoria e situação", "Remuneração mostrada como publicada, nunca garantida"],
    limitations: ["Não busca vagas sozinho: cada oportunidade é registrada por você a partir da fonte oficial."],
    nextAction: { label: "Abrir oportunidades de renda", href: "/oportunidades-renda" },
    intents: ["ganhar dinheiro", "renda extra", "renda online", "trabalho remoto", "trabalhar de casa", "freelancer", "freela", "vagas", "emprego", "oferecer serviços", "prestar serviço", "microtarefas", "programa de afiliados", "oportunidades"] },
  { id: "renda.antifraude", name: "Checklist antifraude de oportunidade", domain: "renda", screen: "radar/renda", href: "/oportunidades-renda",
    description: "Nove perguntas sobre operador, site oficial, custos para entrar, recrutamento e promessas de retorno. Com sinal de risco, a aprovação é recusada pelo banco.",
    objective: "Evitar golpes e oportunidades com termos pouco claros.",
    inputs: ["Respostas do checklist para a oportunidade"], output: "Nível de risco e bloqueio de aprovação quando há sinal de risco.",
    dependencies: ["renda.catalogo"], dataSources: ["Respostas que você registra"], permission: "editar_projeto",
    acceptance: ["Risco recalculado pelo banco a cada alteração", "Aprovação recusada com sinal de risco"],
    limitations: ["Ausência de informação negativa não prova legitimidade; a verificação é sua."],
    nextAction: { label: "Verificar uma oportunidade", href: "/oportunidades-renda" },
    intents: ["golpe", "fraude", "é confiável", "confiável", "pirâmide", "verificar oportunidade", "risco"] },
  { id: "renda.matcher", name: "Qual oportunidade combina comigo", domain: "renda", declared: "planejado",
    description: "Cruzar país, idioma, habilidades, tempo e orçamento com o catálogo, separando trabalho pago por tarefa, negócio que exige clientes, audiência e capital.",
    objective: "Sugerir por onde começar com motivos, custos, riscos e um primeiro passo concreto.",
    inputs: ["País", "Idioma", "Habilidades", "Horas por semana", "Orçamento"], output: "Recomendações explicadas por tipo de remuneração.",
    dependencies: ["renda.catalogo"], dataSources: ["Catálogo de oportunidades", "Seu perfil"], permission: "ver_projeto",
    acceptance: ["Nunca mistura salário, comissão, receita e lucro", "Cada sugestão traz motivo e primeiro passo"],
    limitations: ["Ainda não existe."], nextAction: { label: "Cadastrar oportunidades primeiro", href: "/oportunidades-renda" },
    intents: ["o que combina comigo", "por onde começar", "qual oportunidade", "minhas habilidades", "pouco dinheiro para começar"] },
  { id: "renda.scout-global", name: "Oportunidades internacionais com câmbio", domain: "global", declared: "planejado",
    description: "Comparar requisitos e remuneração publicada entre países, com conversão de moeda e data da cotação.",
    objective: "Saber se uma oportunidade de fora aceita quem mora no Brasil e quanto vale em reais.",
    inputs: ["Oportunidade", "País de origem"], output: "Resumo em português, elegibilidade e valor convertido com data da cotação.",
    dependencies: ["renda.catalogo"], dataSources: ["Catálogo", "Cotações registradas (tabela de câmbio)"], permission: "ver_projeto",
    acceptance: ["Mostra a data da cotação", "Separa dado local de global"], limitations: ["Ainda não existe."],
    nextAction: { label: "Ver mapa de países", href: "/radar" },
    intents: ["trabalhar para fora", "receber em dólar", "vaga internacional", "exterior", "câmbio"] },

  // ── Pesquisa de mercado
  { id: "pesquisa.globo", name: "Globo 3D do Radar de Mercado", domain: "pesquisa", screen: "radar/globo", href: "/radar",
    description: "Globo 3D com camadas (ofertas, feriados por país, interesse na Wikipédia e, quando conectadas, vídeos, buscas, anúncios e vendas), filtros por tema e painel por país com fonte e frescor de cada número.",
    objective: "Ver onde há sinal real de mercado e escolher em quais países vale testar uma oferta.",
    inputs: ["Sinais coletados de fontes oficiais", "Ofertas registradas no radar com país"], output: "Pontos por país, cada um apoiado em linhas reais (ou marcados como DEMONSTRAÇÃO).",
    dependencies: ["pesquisa.radar-fontes"], dataSources: ["Nager.Date", "Banco Mundial", "Wikimedia", "Ofertas do radar"], permission: "ver_projeto",
    acceptance: ["Nenhum ponto sem linha real por trás", "Dado com mais de 2× o tempo de coleta apaga o ponto", "Demonstração nunca se mistura com dado real"],
    limitations: ["Vídeos, buscas, anúncios e vendas aguardam credenciais ou o país do comprador no checkout.", "Ofertas sem país não viram ponto."],
    nextAction: { label: "Abrir o globo", href: "/radar" },
    intents: ["vender para outro país", "outro país", "países", "estados unidos", "eua", "europa", "portugal", "mercado internacional", "mapa", "globo", "onde vender", "feriados", "radar"] },
  { id: "pesquisa.globo-terra", name: "Globo com a Terra real (Terra, Noite, Prata)", domain: "pesquisa", declared: "em_desenvolvimento",
    description: "Troca a aparência do globo por fotos da NASA (dia, noite com luzes de cidades, máscara de água), luz do sol pela hora real, atmosfera e marcadores coloridos — mantendo os mesmos dados do Radar.",
    objective: "Ler o mapa de produtos em alta sem esforço, com um visual mais realista.",
    inputs: ["Pontos do Radar (radar_globe_points + ofertas)", "Fronteiras world-atlas ligadas a radar_countries.iso_num", "Coletas em andamento (Realtime)"], output: "Um marcador por país com sinal real, pulsos só para dado novo, arcos só para eventos reais.",
    dependencies: ["pesquisa.globo"], dataSources: ["NASA Blue Marble (exemplos MIT three-globe)", "world-atlas 110m", "Radar"], permission: "ver_projeto",
    acceptance: ["Sem linha real, sem marcador", "Marcadores nunca vermelhos", "Clique no país mostra o nome em português", "Sem imagens, aparece a Terra de reserva (nunca tela preta)"],
    limitations: ["A3 prepara imagens, fronteiras e dados; a camada visual chega na parte A3b.", "Arcos de venda dependem de um país-base do negócio (planejado)."],
    nextAction: { label: "Abrir o globo", href: "/radar" },
    intents: ["terra real", "globo realista", "dia e noite"] },
  { id: "pesquisa.radar-fontes", name: "Fontes e saúde do Radar", domain: "pesquisa", screen: "radar/fontes", href: "/radar?aba=fontes",
    description: "Lista das fontes do Radar com tipo, cadência, cota, estado real, última e próxima coleta, erro legível, passo a passo de conexão e botão Coletar agora.",
    objective: "Saber o que está conectado de verdade e o que falta fazer para o Radar ganhar mais sinais.",
    inputs: ["Coletas agendadas de hora em hora", "Credenciais que você cadastrar"], output: "Estado de cada fonte e histórico de coletas.",
    dataSources: ["Fontes oficiais e registro de coletas"], permission: "ver_projeto",
    acceptance: ["Conectada só depois de uma coleta real com sucesso", "Coletar agora respeita cota e intervalo mínimo de 10 min", "Erros guardados sem segredos"],
    limitations: ["Mercado Livre, Merchant Center, Search Console, Planejador e Biblioteca da Meta ainda sem coleta (planejado)."],
    nextAction: { label: "Ver fontes", href: "/radar?aba=fontes" },
    intents: ["fontes", "conectar youtube", "mercado livre", "coletar", "de onde vem", "saúde das fontes", "credenciais do radar"] },
  { id: "pesquisa.nota-oportunidade", name: "Nota de oportunidade das ofertas", domain: "pesquisa", screen: "radar/globo", href: "/radar",
    description: "Nota de cada oferta com critérios usados, critérios que faltaram e direção (alta, estável, baixa).",
    objective: "Priorizar as ofertas com mais sinais a favor.",
    inputs: ["Ofertas no radar"], output: "Ranking com a nota e o que entrou no cálculo.",
    dependencies: ["pesquisa.ofertas"], dataSources: ["Motor de inteligência (rodada horária)"], permission: "ver_projeto",
    acceptance: ["Critério ausente é listado como ausente, não vira zero"], limitations: ["Pesos fixos por enquanto."],
    nextAction: { label: "Ver ofertas com maior nota", href: "/radar" },
    intents: ["melhores ofertas", "nota", "pontuação", "tendência", "o que está em alta", "priorizar"] },
  { id: "pesquisa.sazonalidade", name: "Próximas datas comerciais", domain: "pesquisa", screen: "radar/globo", href: "/radar",
    description: "Datas comerciais próximas que combinam com as suas ofertas.",
    objective: "Preparar campanhas antes das datas de pico.",
    inputs: ["Ofertas e países"], output: "Lista de datas por oferta.",
    dataSources: ["Calendário de sazonalidade do motor"], permission: "ver_projeto",
    acceptance: ["Data ligada a uma oferta real"], limitations: ["Calendário fixo; feriados locais menores não entram."],
    nextAction: { label: "Ver datas no Radar", href: "/radar" },
    intents: ["datas comerciais", "sazonalidade", "black friday", "natal", "dia das mães", "calendário"] },
  { id: "pesquisa.ofertas", name: "Registrar ofertas e produtos no radar", domain: "pesquisa", screen: "radar/ofertas", href: "/offer-mining",
    description: "Guardar produtos e ofertas que você encontrou para acompanhar e receber nota.",
    objective: "Montar a lista de candidatos a vender.",
    inputs: ["Nome da oferta", "Tipo", "País", "Link"], output: "Oferta salva e acompanhada pelo motor.",
    dataSources: ["Ofertas que você cadastra"], permission: "editar_projeto",
    acceptance: ["Oferta salva no projeto entra na próxima rodada de notas"], limitations: ["Mineração automática depende da Meta (capacidade separada)."],
    nextAction: { label: "Abrir ofertas", href: "/offer-mining" },
    intents: ["encontrar produtos", "produtos para vender", "o que vender", "achar produto", "nicho", "ofertas", "produto vencedor", "minerar"] },
  { id: "pesquisa.mineracao-meta", name: "Busca automática de ofertas nos anúncios da Meta", domain: "pesquisa", screen: "radar/ofertas", href: "/offer-mining", needs: "credenciais",
    description: "Procurar ofertas ativas a partir da Biblioteca de Anúncios da Meta.",
    objective: "Descobrir ofertas que estão anunciando agora.",
    inputs: ["Termo de busca", "País"], output: "Ofertas encontradas para salvar no radar.",
    dependencies: ["pesquisa.ofertas"], dataSources: ["Biblioteca de Anúncios da Meta"], integrations: ["Meta"], permission: "editar_projeto",
    acceptance: ["Sem chave da Meta, informa que não buscou — nunca mostra resultado fictício"], limitations: ["Precisa da chave de acesso da Meta configurada no servidor."],
    nextAction: { label: "Conectar a Meta", href: INTEGRACOES },
    intents: ["minerar ofertas", "espionar anúncios", "ofertas escaladas", "anúncios ativos"] },
  { id: "pesquisa.demanda", name: "Volume de busca por palavra-chave", domain: "pesquisa", screen: "radar/demanda", href: "/demand-finder", needs: "credenciais",
    description: "Quantas pessoas procuram um termo, por país.",
    objective: "Confirmar que existe procura antes de investir.",
    inputs: ["Palavra-chave", "País"], output: "Volume e tendência de busca.",
    dataSources: ["Keyword Planner ou Search Console"], integrations: ["Google Ads (Keyword Planner)", "Google Search Console"], permission: "ver_projeto",
    acceptance: ["Volume vem da fonte conectada, com data"], limitations: ["Hoje a tela é ilustrativa: nenhuma fonte de volume está conectada."],
    nextAction: { label: "Conectar fonte de busca", href: INTEGRACOES },
    intents: ["palavra-chave", "volume de busca", "quantas pessoas procuram", "demanda", "procura"] },
  { id: "pesquisa.comparador", name: "Comparar oportunidades lado a lado", domain: "pesquisa", declared: "planejado",
    description: "Colocar duas a quatro ofertas lado a lado com nota, margem e riscos.",
    objective: "Decidir entre candidatos com os mesmos critérios.",
    inputs: ["Ofertas escolhidas"], output: "Tabela comparativa.", dependencies: ["pesquisa.ofertas", "produtos.margem"],
    dataSources: ["Radar", "Viabilidade"], permission: "ver_projeto",
    acceptance: ["Usa só números já salvos"], limitations: ["Ainda não existe."], nextAction: { label: "Ver ofertas", href: "/offer-mining" },
    intents: ["comparar nichos", "comparar produtos", "comparar ofertas", "qual é melhor"] },

  // ── Produtos e validação
  { id: "produtos.margem", name: "Calculadora de margem e ROI Gate", domain: "produtos", screen: "radar/viabilidade", href: "/viabilidade",
    description: "Preço, custo, taxas, frete, comissão e imposto viram margem por venda, CPA máximo e decisão do portão de ROI.",
    objective: "Saber se um produto deixa lucro e quanto pode gastar para vender.",
    inputs: ["Preço de venda", "Custo do produto", "Taxas", "Frete", "Comissão"], output: "Margem, CPA máximo e decisão (seguir, ajustar, parar).",
    dataSources: ["Números que você informa"], permission: "editar_projeto",
    acceptance: ["Campo vazio aparece como componente excluído, nunca como zero", "Avaliação salva recalcula a partir dos dados guardados"],
    limitations: ["Não busca custo de fornecedor sozinho."], nextAction: { label: "Calcular uma margem", href: "/viabilidade" },
    intents: ["calcular margem", "margem de um produto", "margem", "lucro por venda", "quanto vou ganhar", "vale a pena", "roi", "cpa máximo", "custo", "preço"] },
  { id: "produtos.checklist", name: "Checklist de validação de produto", domain: "produtos", screen: "radar/viabilidade", href: "/viabilidade",
    description: "Perguntas sobre fornecedor, promessa, reembolso, restrições de anúncio e página de destino antes de promover.",
    objective: "Não promover produto que não entrega ou não pode ser anunciado.",
    inputs: ["Respostas do checklist"], output: "Itens pendentes e resultado da validação.",
    dependencies: ["produtos.margem"], dataSources: ["Respostas que você registra"], permission: "editar_projeto",
    acceptance: ["Resultado salvo junto da avaliação"], limitations: ["As respostas dependem da sua verificação."],
    nextAction: { label: "Validar um produto", href: "/viabilidade" },
    intents: ["validar produto", "checklist", "fornecedor", "posso anunciar", "produto confiável"] },

  // ── Comércio
  { id: "comercio.catalogo", name: "Catálogo de produtos e ofertas", domain: "comercio", screen: "sales/produtos", href: "/commerce",
    description: "Cadastrar produtos próprios e ofertas com preço e moeda.",
    objective: "Ter o catálogo pronto para checkout e relatórios.",
    inputs: ["Nome", "Preço", "Moeda", "Custo"], output: "Produto disponível para vender.",
    dataSources: ["Produtos cadastrados"], permission: "editar_projeto",
    acceptance: ["Produto salvo aparece no checkout"], limitations: ["Sem importação automática de lojas externas."],
    nextAction: { label: "Cadastrar produto", href: "/commerce" },
    intents: ["cadastrar produto", "catálogo", "minha loja", "loja online", "produto próprio"] },
  { id: "comercio.checkout", name: "Checkout próprio com pagamento", domain: "comercio", screen: "sales/checkout", href: "/checkout", needs: "credenciais",
    description: "Página de pagamento dos seus produtos, com pedido registrado e confirmação por aviso do provedor.",
    objective: "Receber pagamentos sem depender de outra plataforma.",
    inputs: ["Produto", "Dados do comprador"], output: "Pedido registrado e pago.",
    dependencies: ["comercio.catalogo"], dataSources: ["Sessões de checkout", "Avisos do provedor de pagamento"], integrations: ["Mercado Pago", "Stripe"], permission: "editar_projeto",
    acceptance: ["Pedido só vira pago com aviso verificado do provedor"], limitations: ["Nenhum provedor de pagamento tem chave configurada ainda."],
    nextAction: { label: "Configurar pagamento", href: INTEGRACOES },
    intents: ["receber pagamento", "checkout", "pix", "cartão", "cobrar"] },
  { id: "comercio.pedidos", name: "Pedidos e assinaturas", domain: "comercio", screen: "sales/pedidos", href: "/sales",
    description: "Lista de pedidos com situação, valor, moeda e origem.",
    objective: "Acompanhar vendas, reembolsos e assinaturas.",
    inputs: ["Pedidos registrados"], output: "Tabela de pedidos com filtros.",
    dataSources: ["Pedidos do projeto"], permission: "ver_projeto",
    acceptance: ["Pedido de demonstração vem marcado como tal"], limitations: ["Assinaturas ainda aparecem resumidas, sem aba própria."],
    nextAction: { label: "Ver pedidos", href: "/sales" },
    intents: ["pedidos", "vendas", "minhas vendas", "reembolso", "assinaturas"] },
  { id: "comercio.membros", name: "Área de membros", domain: "comercio", screen: "sales/membros", href: "/members",
    description: "Acesso de clientes a conteúdos comprados.",
    objective: "Entregar infoprodutos aos compradores.",
    inputs: ["Cliente", "Produto"], output: "Acesso liberado.",
    dependencies: ["comercio.pedidos"], dataSources: ["Matrículas de clientes"], permission: "editar_projeto",
    acceptance: ["Acesso ligado a um pedido pago"], limitations: ["Sem teste automático das regras ainda."],
    nextAction: { label: "Abrir área de membros", href: "/members" },
    intents: ["área de membros", "entregar curso", "acesso do aluno", "infoproduto"] },
  { id: "comercio.conectores", name: "Link de checkout externo (Hotmart, Kiwify, Eduzz…)", domain: "comercio", declared: "planejado",
    description: "Cadastrar por produto o link de checkout que você já usa em outra plataforma.",
    objective: "Usar o botão Comprar com a plataforma que você já tem.",
    inputs: ["Produto", "Link externo"], output: "Botão Comprar apontando para o link.",
    dependencies: ["comercio.catalogo"], dataSources: ["Links cadastrados"], permission: "editar_projeto",
    acceptance: ["Link validado antes de salvar"], limitations: ["Ainda não existe (bloco B11)."], nextAction: { label: "Ver catálogo", href: "/commerce" },
    intents: ["hotmart", "kiwify", "eduzz", "monetizze", "braip", "checkout externo"] },
  { id: "integracoes.webhooks_entrada", name: "Receber vendas por webhook (Kiwify, Hotmart, genérico)", domain: "comercio", screen: "integrations/fontes", href: "/integrations",
    description: "Gera uma URL para Kiwify, Hotmart ou qualquer plataforma avisar cada venda na hora; só aceita avisos assinados e descarta repetidos.",
    objective: "Ver as vendas feitas em outras plataformas sem digitar nada.",
    inputs: ["Token da Kiwify ou Hottok da Hotmart (o genérico gera o próprio)"], output: "Avisos gravados com selo OBSERVADO (ou TESTE).",
    dataSources: ["Avisos recebidos"], permission: "editar_projeto",
    acceptance: ["Kiwify: HMAC-SHA1 do corpo bruto", "Hotmart: X-HOTMART-HOTTOK", "Duplicatas descartadas", "Sucesso só depois de gravar e reler"],
    limitations: ["Os avisos ainda não viram pedidos em Vendas automaticamente.", "Só funciona no site publicado (a visualização fica atrás do login)."],
    nextAction: { label: "Gerar URL do webhook", href: "/integrations" },
    intents: ["webhook", "kiwify", "hotmart", "receber vendas", "postback"] },
  { id: "integracoes.autoteste", name: "Testar conexões (autoteste)", domain: "comercio", screen: "integrations/teste", href: "/diagnostico/conexoes",
    description: "Confere agora, no servidor, cada integração: resposta, nomes das chaves, endereço de retorno, permissão de gravar e conta.",
    objective: "Saber em um clique o que está quebrado e onde corrigir.",
    inputs: ["Projeto ativo"], output: "Linha verde, amarela ou vermelha por integração, com causa e botão Corrigir.",
    dataSources: ["Verificação do servidor"], permission: "ver_projeto",
    acceptance: ["Nada fica verde sem a verificação responder", "Só nomes de chaves, nunca valores"],
    limitations: ["Não roda sozinho em horário agendado ainda."],
    nextAction: { label: "Testar tudo", href: "/diagnostico/conexoes" },
    intents: ["testar conexões", "autoteste", "diagnóstico de integrações"] },
  { id: "comercio.crm", name: "Clientes (CRM)", domain: "comercio", screen: "sales/clientes", href: "/crm",
    description: "Contatos, etapas, etiquetas, compras pagas e histórico de conversas, com aceite de mensagens registrado.",
    objective: "Acompanhar cada cliente do primeiro contato à recompra.",
    inputs: ["Contatos", "Pedidos pagos"], output: "Lista de contatos com etapa, compras e histórico.", dataSources: ["Contatos", "Pedidos"], permission: "editar_projeto",
    acceptance: ["Cliente só com pedido pago observado", "Aceite de mensagens com origem e data"],
    limitations: ["O app ainda não envia mensagens; o aceite fica registrado para quando existir envio.", "Pedidos se ligam ao contato pelo e-mail usado no checkout do app."],
    nextAction: { label: "Abrir clientes", href: "/crm" },
    intents: ["crm", "clientes", "contatos", "leads"] },

  // ── Afiliados
  { id: "afiliados.parceiros", name: "Cadastrar afiliados e comissões", domain: "afiliados", screen: "sales/afiliados", href: "/afiliados",
    description: "Parceiros com código, comissão em porcentagem ou valor fixo e situação (ativo, pausado, encerrado).",
    objective: "Ter pessoas vendendo seus produtos com regras claras.",
    inputs: ["Nome", "E-mail", "Código", "Comissão"], output: "Afiliado ativo com link de divulgação.",
    dataSources: ["Afiliados cadastrados"], permission: "editar_projeto",
    acceptance: ["Dado inválido mostra o motivo na hora"], limitations: ["Pagamento ao afiliado é feito por fora e só registrado aqui."],
    nextAction: { label: "Cadastrar afiliado", href: "/afiliados" },
    intents: ["afiliado", "afiliados", "comissão", "parceiro", "indicação"] },
  { id: "afiliados.link", name: "Link de divulgação rastreado", domain: "afiliados", screen: "sales/afiliados", href: "/afiliados",
    description: "Link com ?ref= que o checkout lê para atribuir a venda ao afiliado.",
    objective: "Saber qual parceiro gerou cada venda.",
    inputs: ["Código do afiliado"], output: "Venda atribuída e comissão calculada.",
    dependencies: ["afiliados.parceiros", "comercio.checkout"], dataSources: ["Conversões de afiliados"], permission: "editar_projeto",
    acceptance: ["Venda com ref válido gera comissão pendente"], limitations: ["Depende do checkout próprio estar recebendo pagamentos."],
    nextAction: { label: "Copiar link de um afiliado", href: "/afiliados" },
    intents: ["link de afiliado", "rastrear afiliado", "ref"] },
  { id: "afiliados.carencia", name: "Comissões com carência e registro de pagamento", domain: "afiliados", screen: "sales/afiliados", href: "/afiliados",
    description: "Comissões pendentes viram liberadas após o prazo contra reembolso; pagamento feito por fora fica registrado.",
    objective: "Não pagar comissão de venda reembolsada.",
    inputs: ["Prazo de carência", "Referência do pagamento"], output: "Comissões pendentes, liberadas e pagas por moeda.",
    dependencies: ["afiliados.link"], dataSources: ["Funções do banco que mudam a situação"], permission: "ver_financas",
    acceptance: ["Situação só muda pelas funções do banco", "Totais por moeda, sem conversão"], limitations: ["Não envia o dinheiro: só registra."],
    nextAction: { label: "Liberar comissões vencidas", href: "/afiliados" },
    intents: ["comissões pendentes", "comissões aprovadas", "pagar afiliado", "carência"] },

  // ── Publicidade
  { id: "publicidade.campanhas", name: "Desempenho das campanhas", domain: "publicidade", screen: "campaigns/visao", href: "/campaigns",
    description: "Gasto, cliques, conversões, ROAS e receita atribuída por campanha.",
    objective: "Ver quais campanhas dão retorno.",
    inputs: ["Campanhas e métricas diárias"], output: "Tabela e indicadores por campanha.",
    dataSources: ["Campanhas", "Métricas diárias"], permission: "ver_projeto",
    acceptance: ["Indicador sem dado aparece vazio, não zero"], limitations: ["Métricas automáticas dependem de conectar Meta ou Google Ads."],
    nextAction: { label: "Abrir campanhas", href: "/campaigns" },
    intents: ["analisar campanha", "analisar uma campanha", "campanha", "campanhas", "anúncios", "roas", "cpc", "ctr", "desempenho"] },
  { id: "publicidade.prequalificacao", name: "Pré-qualificação da campanha", domain: "publicidade", screen: "campaigns/visao", href: "/campaigns",
    description: "Confere página de destino, rastreamento e oferta antes de liberar gasto.",
    objective: "Não gastar com página quebrada ou sem rastreamento.",
    inputs: ["Campanha", "URL de destino"], output: "Lista de bloqueios e avisos.",
    dependencies: ["publicidade.campanhas"], dataSources: ["Verificação da página"], permission: "editar_projeto",
    acceptance: ["Página que não abre bloqueia a campanha"], limitations: ["Não avalia a qualidade do criativo."],
    nextAction: { label: "Pré-qualificar campanha", href: "/campaigns" },
    intents: ["página de destino", "landing page", "verificar campanha", "antes de anunciar"] },
  { id: "publicidade.sync", name: "Sincronizar métricas do Meta Ads e Google Ads", domain: "publicidade", screen: "integrations/fontes", href: INTEGRACOES, needs: "credenciais",
    description: "Trazer gasto, cliques e conversões das contas de anúncio.",
    objective: "Ter as métricas sem digitar à mão.",
    inputs: ["Conta de anúncios conectada"], output: "Métricas diárias atualizadas.",
    dependencies: ["infra.integracoes"], dataSources: ["APIs oficiais de anúncios"], integrations: ["Meta Ads", "Google Ads"], permission: "gerenciar_integracoes",
    acceptance: ["Conta só aparece como conectada depois de testar o acesso"], limitations: ["Chaves da Meta e do Google Ads ainda não configuradas."],
    nextAction: { label: "Conectar conta de anúncios", href: INTEGRACOES },
    intents: ["meta ads", "google ads", "facebook ads", "sincronizar anúncios", "importar métricas"] },
  { id: "publicidade.teto", name: "Teto de gasto e pausa automática", domain: "publicidade", screen: "campaigns/orcamento", href: "/media-amplifier", needs: "configuracao",
    description: "Limites de gasto verificados no servidor antes de qualquer alteração de orçamento.",
    objective: "Nenhum gasto sem limite e autorização.",
    inputs: ["Teto diário", "Teto total"], output: "Ação bloqueada quando passa do teto.",
    dependencies: ["publicidade.sync"], dataSources: ["Regras de proteção de campanha"], permission: "editar_projeto",
    acceptance: ["Pedido acima do teto é recusado no servidor"], limitations: ["A tela ainda é ilustrativa: o teto não é cadastrado por ela."],
    nextAction: { label: "Ver orçamento e teto", href: "/media-amplifier" },
    intents: ["limite de gasto", "orçamento", "teto", "não gastar demais", "pausar campanha"] },
  { id: "publicidade.criar", name: "Assistente de criar campanha", domain: "publicidade", declared: "planejado",
    description: "Passo a passo para montar a campanha com nota de qualidade prevista antes de enviar pela API oficial.",
    objective: "Criar campanha sem errar configuração.", inputs: ["Oferta", "Público", "Orçamento"], output: "Campanha pronta para aprovar.",
    dependencies: ["publicidade.sync", "publicidade.teto"], dataSources: ["Oferta e criativos"], permission: "editar_projeto",
    acceptance: ["Nada é enviado sem sua aprovação"], limitations: ["Ainda não existe (bloco B8)."], nextAction: { label: "Ver campanhas", href: "/campaigns" },
    intents: ["criar campanha", "montar campanha", "subir anúncio"] },
  { id: "publicidade.biblioteca", name: "Salvar referências de anúncios", domain: "publicidade", screen: "ads-library/em-alta", href: "/ad-library",
    description: "Guardar anúncios públicos de concorrentes com análise de estrutura (gancho, oferta, chamada).",
    objective: "Aprender com o que já está anunciando.",
    inputs: ["Link público da Biblioteca de Anúncios"], output: "Referência analisada e salva.",
    dataSources: ["Links públicos que você salva"], permission: "editar_projeto",
    acceptance: ["Guarda só o link público e a análise, nunca a mídia do anúncio"], limitations: ["Busca automática é uma capacidade separada."],
    nextAction: { label: "Salvar uma referência", href: "/ad-library" },
    intents: ["concorrentes", "pesquisar concorrentes", "anúncios de concorrentes", "referência", "inspiração", "biblioteca de anúncios"] },
  { id: "publicidade.biblioteca-busca", name: "Busca automática na Biblioteca de Anúncios", domain: "publicidade", screen: "ads-library/em-alta", href: "/ad-library", needs: "credenciais",
    description: "Pesquisar anúncios ativos por termo e país direto da Meta.",
    objective: "Achar referências sem colar link por link.",
    inputs: ["Termo", "País"], output: "Anúncios encontrados para salvar.",
    dependencies: ["publicidade.biblioteca"], dataSources: ["Biblioteca de Anúncios da Meta"], integrations: ["Meta"], permission: "editar_projeto",
    acceptance: ["Sem autorização da Meta, avisa e não mostra resultado"], limitations: ["Aguarda autorização da Meta."],
    nextAction: { label: "Conectar a Meta", href: INTEGRACOES },
    intents: ["buscar anúncios", "anúncios ativos", "espionar"] },
  { id: "publicidade.modelar", name: "Modelar anúncio a partir de referência", domain: "conteudo", screen: "ads-library/modelar", href: "/ad-library?aba=modelar",
    description: "Transformar a estrutura de uma referência salva em roteiro próprio.",
    objective: "Criar anúncio original inspirado no que funciona.",
    inputs: ["Referência salva", "Seu produto"], output: "Roteiro com gancho, corpo e chamada.",
    dependencies: ["publicidade.biblioteca"], dataSources: ["Referências salvas"], permission: "editar_projeto",
    acceptance: ["Não copia texto nem mídia da referência"], limitations: ["Não gera vídeo."],
    nextAction: { label: "Modelar anúncio", href: "/ad-library?aba=modelar" },
    intents: ["roteiro de anúncio", "gancho", "copy", "criar anúncio", "modelar"] },

  // ── SEO, conteúdo e distribuição
  { id: "seo.indexacao", name: "SEO e indexação", domain: "seo", screen: "seo/seo-auto", href: "/seo-auto", needs: "credenciais",
    description: "Sitemap, situação de indexação e páginas com problema no Google.",
    objective: "Ser encontrado no Google sem pagar anúncio.",
    inputs: ["Site", "Conta do Search Console"], output: "Páginas indexadas e problemas.",
    dataSources: ["Google Search Console"], integrations: ["Google Search Console"], permission: "editar_projeto",
    acceptance: ["Situação vem do Search Console, com data"], limitations: ["Monta páginas e sitemap do seu site; o envio ao Google depende de conectar a conta Google.", "O app não garante indexação."],
    nextAction: { label: "Conectar Search Console", href: INTEGRACOES },
    intents: ["tráfego orgânico", "melhorar o tráfego orgânico", "seo", "aparecer no google", "google", "indexar", "sitemap", "orgânico"] },
  { id: "distribuicao.publicacao-gratuita", name: "Publicação gratuita no Google", domain: "distribuicao", screen: "campaigns/publicacao-gratuita", href: "/campaigns?aba=publicacao-gratuita",
    description: "Envio pelas APIs oficiais do Google (sitemap, Merchant, YouTube, Maps), com situação de cada envio.",
    objective: "Divulgar sem gastar com anúncio.",
    inputs: ["Via do Google", "Dados do envio", "Horário"], output: "Envio na fila com situação (aguardando, sucesso, erro).",
    dataSources: ["Fila de publicação no Google"], integrations: ["Conta Google"], permission: "editar_projeto",
    acceptance: ["Erro de envio aparece como erro, nunca como publicado"], limitations: ["Sem teste automático das regras ainda.", "Depende de conectar a conta Google."],
    nextAction: { label: "Abrir publicação gratuita", href: "/campaigns?aba=publicacao-gratuita" },
    intents: ["publicar no google", "youtube", "merchant", "google maps"] },
  { id: "campanhas.criar", name: "Criar campanha (rascunho)", domain: "publicidade", screen: "campaigns/criar", href: "/criar-campanha",
    description: "Assistente em 4 passos que salva a campanha como rascunho e calcula a previsão interna de qualidade.",
    objective: "Montar campanhas completas sem passar do teto de gasto.",
    inputs: ["Objetivo", "Canal", "Página", "Países", "Orçamento", "Títulos e descrições"], output: "Rascunho com checklist e previsão interna (não é a nota do Google/Meta/TikTok).",
    dataSources: ["Rascunhos de campanha", "Teto de gasto", "Histórico de cliques"], permission: "editar_projeto",
    acceptance: ["Orçamento acima do teto diário é recusado", "Previsão some quando o anúncio muda"],
    limitations: ["Não envia nem gasta: nenhuma conta de anúncios conectada (etapa final)."],
    nextAction: { label: "Criar campanha", href: "/criar-campanha" },
    intents: ["criar campanha", "nova campanha", "montar anúncio", "rascunho de campanha"] },
  { id: "sites.meus", name: "Meus sites", domain: "seo", screen: "seo/sites", href: "/meus-sites",
    description: "Cadastrar sites e verificar agora se estão no ar, se o robots.txt libera o Google e se há sitemap.",
    objective: "Saber se o site está pronto para ser encontrado.",
    inputs: ["Nome", "Endereço https"], output: "Checklist observado na última verificação e sitemap das páginas de SEO.",
    dataSources: ["Sites", "Páginas de SEO"], permission: "editar_projeto",
    acceptance: ["Resultado vem de uma visita real ao site", "Nada de indexação é afirmado sem Search Console"],
    limitations: ["Search Console depende da conta Google (etapa de conexões)."],
    nextAction: { label: "Abrir meus sites", href: "/meus-sites" },
    intents: ["meus sites", "sitemap", "robots", "site no ar", "verificar site"] },
  { id: "distribuicao.fila", name: "Fila de publicação dos seus canais", domain: "distribuicao", screen: "automation/fila", href: "/fila-publicacao",
    description: "Planejar posts por canal e data, com link rastreado; você publica e marca como publicado.",
    objective: "Manter a divulgação em dia e saber de onde vêm as vendas.",
    inputs: ["Canal", "Texto", "Link", "Data"], output: "Calendário com atrasados, hoje e próximos; link com UTM.",
    dataSources: ["Fila de publicação", "Cofre de mídia"], permission: "editar_projeto",
    acceptance: ["Publicado só quando você marca (com o endereço do post em canal próprio)", "Grupos de terceiros só envio manual"],
    limitations: ["O app não posta nas redes sociais (nenhuma conta de rede social conectada)."],
    nextAction: { label: "Abrir fila", href: "/fila-publicacao" },
    intents: ["publicar", "postar", "redes sociais", "divulgar de graça", "orgânico", "conteúdo grátis", "agendar post", "calendário de posts", "grupos"] },
  { id: "distribuicao.mensagens", name: "Mensagens do CRM", domain: "distribuicao", screen: "automation/crm", href: "/crm-mensagens",
    description: "Modelos com o nome de cada contato, para quem aceitou receber; abre seu e-mail ou WhatsApp com o texto pronto.",
    objective: "Falar com os contatos sem perder o registro.",
    inputs: ["Modelo", "Etiqueta"], output: "Mensagem pronta por contato e registro do envio no histórico do contato.",
    dependencies: ["comercio.crm"], dataSources: ["Clientes", "Modelos de mensagem"], permission: "editar_projeto",
    acceptance: ["Só contatos com aceite", "WhatsApp exige telefone com código do país"],
    limitations: ["O app ainda não envia: você envia pelo seu e-mail ou WhatsApp.", "Sem envio em massa automático."],
    nextAction: { label: "Abrir mensagens", href: "/crm-mensagens" },
    intents: ["mandar mensagem", "whatsapp", "e-mail para clientes", "mensagem para contatos", "remarketing"] },
  { id: "conteudo.editor", name: "Editor de criativos", domain: "conteudo", screen: "creator/editor", href: "/creator", partial: true,
    description: "Editar imagens e textos para anúncios e posts no navegador.",
    objective: "Produzir criativos sem ferramenta paga.",
    inputs: ["Imagem", "Texto"], output: "Criativo exportado.",
    dataSources: ["Arquivos do seu aparelho"], permission: "editar_projeto",
    acceptance: ["Exporta o arquivo editado"], limitations: ["Exportação acontece no navegador (Chrome/Edge no computador recomendados)."],
    nextAction: { label: "Abrir editor", href: "/creator" },
    intents: ["criativo", "editar imagem", "arte", "banner", "editor"] },
  { id: "conteudo.cofre", name: "Cofre de mídia", domain: "conteudo", screen: "creator/biblioteca", href: "/creator?aba=biblioteca",
    description: "Fotos e vídeos para anunciar, organizados por produto, com direitos de uso.",
    objective: "Achar e reaproveitar materiais próprios.", inputs: ["Arquivos"], output: "Biblioteca organizada.",
    dataSources: ["Armazenamento de arquivos"], permission: "editar_projeto",
    acceptance: ["Registra direito de uso"], limitations: ["O direito de uso é declarado por você; o app não confere licenças."], nextAction: { label: "Abrir cofre", href: "/creator?aba=biblioteca" },
    intents: ["guardar fotos", "vídeos", "arquivos", "mídia"] },

  // ── Dados e métricas
  { id: "analytics.visao-executiva", name: "Visão executiva do negócio", domain: "analytics", screen: "overview/resumo", href: "/dashboard",
    description: "Receita, desempenho por canal, campanhas com receita atribuída e leitura por regras, só com dados observados.",
    objective: "Entender em um minuto como está a operação.",
    inputs: ["Pedidos", "Campanhas", "Métricas diárias"], output: "Painel com origem e período de cada número.",
    dataSources: ["Pedidos", "Campanhas", "Métricas diárias"], permission: "ver_projeto",
    acceptance: ["Dado de demonstração não entra nos totais observados"], limitations: ["Sem fonte conectada, os blocos ficam vazios com instrução."],
    nextAction: { label: "Abrir Visão Geral", href: "/dashboard" },
    intents: ["receita", "faturamento", "como está o negócio", "resumo", "painel", "visão geral"] },
  { id: "analytics.alertas", name: "Alertas por regras", domain: "analytics", screen: "overview/alertas", href: "/alerts",
    description: "Alertas de queda, gasto e falhas gerados por regras sobre os seus números.",
    objective: "Saber do problema antes de perder dinheiro.",
    inputs: ["Métricas e pedidos"], output: "Lista de alertas com motivo.",
    dataSources: ["Alertas do projeto"], permission: "ver_projeto",
    acceptance: ["Cada alerta cita a regra que disparou"], limitations: ["Avisos só no painel; e-mail ainda não."],
    nextAction: { label: "Ver alertas", href: "/alerts" },
    intents: ["alertas", "avisos", "problema", "anomalia"] },
  { id: "analytics.rastreamento", name: "Rastreamento de visitas e UTMs", domain: "analytics", screen: "data/rastreamento", href: "/track",
    description: "Eventos de visita com UTM, visitante e sessão.",
    objective: "Saber de onde vêm as visitas e as vendas.",
    inputs: ["Script de rastreamento no seu site"], output: "Eventos por origem e campanha.",
    dataSources: ["Eventos de rastreamento"], permission: "ver_projeto",
    acceptance: ["Evento sem origem fica como direto, não é inventado"], limitations: ["Precisa instalar o script no seu site."],
    nextAction: { label: "Abrir rastreamento", href: "/track" },
    intents: ["pixel", "rastrear visitas", "de onde vem o tráfego", "tráfego", "visitas"] },
  { id: "analytics.origem-vendas", name: "Origem das vendas (UTM e campanha)", domain: "analytics", screen: "data/origem", href: "/origem-vendas",
    description: "Vendas pagas por fonte, campanha, conjunto, anúncio e termo, com investimento, ROAS e resultado por campanha.",
    objective: "Saber qual anúncio realmente vende e onde cortar gasto.",
    inputs: ["Vendas do checkout com UTM", "Gastos sincronizados das campanhas"], output: "Tabela por origem e link com UTM pronto para o anúncio.",
    dataSources: ["Pedidos", "Campanhas", "Métricas diárias"], permission: "ver_projeto",
    acceptance: ["Venda sem origem fica como 'sem origem', nunca é atribuída a um anúncio", "Investimento só aparece quando há gasto sincronizado no período"],
    limitations: ["Vendas feitas fora do checkout do app não aparecem.", "Custo do produto não entra no resultado."],
    nextAction: { label: "Ver origem das vendas", href: "/origem-vendas" },
    intents: ["utm", "de onde vem as vendas", "qual anúncio vende", "roas por campanha", "atribuição", "rastrear vendas", "utmify", "link com utm"] },
  { id: "analytics.relatorios", name: "Relatórios de métricas diárias", domain: "analytics", screen: "data/relatorios", href: "/reports",
    description: "Comparação de períodos com as métricas diárias registradas.",
    objective: "Ver evolução ao longo do tempo.",
    inputs: ["Métricas diárias"], output: "Relatório por período.",
    dataSources: ["Métricas diárias"], permission: "ver_projeto",
    acceptance: ["Período sem dado aparece vazio"], limitations: ["Exportação ainda limitada."],
    nextAction: { label: "Abrir relatórios", href: "/reports" },
    intents: ["relatório", "relatórios", "comparar períodos", "histórico"] },
  { id: "analytics.funil", name: "Funil por etapa", domain: "funis", screen: "data/funil", href: "/funnels",
    description: "Visitas, checkout e compra com a taxa de cada etapa, canal, campanhas, pontos de atenção e simulação de preço.",
    objective: "Achar a etapa com mais abandono.", inputs: ["Visitas rastreadas", "Checkouts", "Pedidos"], output: "Funil com taxas, confiança e hipóteses.",
    dataSources: ["Rastreamento", "Sessões de checkout", "Pedidos"], permission: "ver_projeto",
    acceptance: ["Taxa só com amostra suficiente", "Etapa sem registro não vira zero"],
    limitations: ["Visitas exigem o script de rastreamento instalado no seu site.", "A simulação de preço é só uma conta; não muda nada de verdade."],
    nextAction: { label: "Abrir funil", href: "/funnels" },
    intents: ["funil", "abandono", "conversão por etapa", "onde desistem"] },

  // ── Finanças
  { id: "financas.lucro", name: "Demonstrativo de lucro do período", domain: "financas", screen: "sales/lucro", href: "/finance",
    description: "Receita paga menos reembolsos, taxas, custo dos produtos, mídia, comissões e custos fixos, com margem.",
    objective: "Saber quanto realmente sobrou — não confundir faturamento com lucro.",
    inputs: ["Pedidos pagos", "Custos", "Gasto em mídia", "Comissões"], output: "Lucro e margem, com avisos do que ficou de fora.",
    dependencies: ["financas.custos-fixos"], dataSources: ["Pedidos observados na moeda principal", "Custos cadastrados"], permission: "ver_financas",
    acceptance: ["Pedido de demonstração ou em outra moeda vira aviso, nunca soma escondida"], limitations: ["Não converte moedas."],
    nextAction: { label: "Ver lucro do período", href: "/finance" },
    intents: ["lucro", "quanto sobrou", "lucro líquido", "despesas", "prejuízo", "margem de contribuição", "fluxo de caixa"] },
  { id: "financas.custos-fixos", name: "Custos fixos rateados por dia", domain: "financas", screen: "sales/lucro", href: "/finance",
    description: "Ferramentas, assinaturas e outros custos mensais divididos pelos dias do período.",
    objective: "Incluir no lucro o que você paga todo mês.",
    inputs: ["Nome", "Valor", "Frequência"], output: "Custo do período somado no demonstrativo.",
    dataSources: ["Custos cadastrados"], permission: "ver_financas",
    acceptance: ["Mensal dividido pelos dias do mês"], limitations: ["Sem importação de extrato bancário."],
    nextAction: { label: "Cadastrar custo fixo", href: "/finance" },
    intents: ["custos fixos", "despesas mensais", "assinaturas de ferramentas", "gastos"] },
  { id: "financas.cost-optimizer", name: "Otimizador de custos da operação", domain: "financas", declared: "planejado",
    description: "Encontrar APIs caras, tarefas duplicadas, integrações que falham e uso de IA cara para tarefa simples.",
    objective: "Reduzir o custo por resultado útil.", inputs: ["Uso de IA e integrações"], output: "Lista de desperdícios com economia estimada.",
    dataSources: ["Registro de uso de IA", "Registros de integração"], permission: "ver_financas",
    acceptance: ["Estimativa marcada como estimativa"], limitations: ["Ainda não existe."], nextAction: { label: "Ver custos fixos", href: "/finance" },
    intents: ["economizar", "reduzir custos", "gastos com ferramentas", "custo de ia"] },

  // ── Mercados globais
  { id: "global.idioma-moeda", name: "Idioma e moeda da conta", domain: "global", screen: "security/organizacao", href: "/core",
    description: "Escolher idioma da interface e moeda principal do projeto.",
    objective: "Operar em outros mercados com a moeda certa.",
    inputs: ["Idioma", "Moeda principal"], output: "Interface e relatórios na escolha.",
    dataSources: ["Preferências do projeto"], permission: "editar_projeto",
    acceptance: ["Relatórios usam a moeda principal sem conversão escondida"], limitations: ["Tradução da interface ainda parcial."],
    nextAction: { label: "Ajustar idioma e moeda", href: "/core" },
    intents: ["idioma", "moeda", "dólar", "euro", "inglês", "espanhol", "vender para clientes dos estados unidos", "clientes de fora"] },

  // ── IA
  { id: "ia.mentor", name: "Ninja AI com contexto dos seus números", domain: "ia", screen: "ai/conversa", href: "/conversa-ia",
    description: "Conversa sobre o seu negócio citando a fonte de cada número do projeto.",
    objective: "Tirar dúvidas e pedir análises sem sair da plataforma.",
    inputs: ["Pergunta"], output: "Resposta em português com os números do projeto citados como [F1], [F2]…",
    dataSources: ["Pedidos, campanhas e produtos dos últimos 30 dias"], permission: "ver_projeto", cost: "Cada resposta usa um pouco dos créditos de IA da conta.",
    acceptance: ["Nunca inventa número do projeto", "Conversa salva na conta, uma por pessoa e projeto"], limitations: ["Só conversa: não executa ações.", "Lê só os últimos 30 dias."],
    nextAction: { label: "Abrir conversa", href: "/conversa-ia" },
    intents: ["perguntar", "ia", "inteligência artificial", "mentor", "me ajude", "conselho", "conversar", "chat"] },
  { id: "ia.recomendacoes", name: "Recomendações APLICAR com confirmação", domain: "ia", screen: "ai/recomendacoes", href: "/recomendacoes-ia",
    description: "Cartões de ação com motivo, números e risco, executados só depois da sua confirmação.",
    objective: "Transformar análise em ação controlada.", inputs: ["Campanhas, produtos e pedidos do projeto"], output: "Teto de gasto salvo ou alerta criado, com registro na auditoria.",
    dataSources: ["Campanhas", "Produtos", "Pedidos", "Alertas"], permission: "editar_projeto",
    acceptance: ["Nada executa sem confirmação", "O servidor reconfere se a recomendação ainda vale", "Cada ação fica na auditoria"],
    limitations: ["Regras fixas, sem IA generativa.", "Não altera nada na plataforma de anúncios."], nextAction: { label: "Ver recomendações", href: "/recomendacoes-ia" },
    intents: ["recomendações", "o que fazer agora", "próximos passos", "aplicar", "teto de gasto"] },

  // ── Experimentação e automação
  { id: "experimentacao.ab", name: "Laboratório de testes A/B", domain: "experimentacao", screen: "automation/experimentos", href: "/experiments",
    description: "Hipótese, duas versões, amostra mínima e decisão — sem declarar vencedor com amostra pequena.",
    objective: "Decidir com evidência em vez de palpite.", inputs: ["Hipótese", "Duas campanhas reais ou números lançados por você", "Amostra mínima"], output: "Taxa de cada versão, progresso da amostra e vencedor só com 95% de confiança.",
    dataSources: ["Métricas diárias das campanhas", "Lançamentos manuais (selo MANUAL)"], permission: "editar_projeto",
    acceptance: ["Amostra insuficiente bloqueia a conclusão", "Nada é aplicado sozinho"],
    limitations: ["Teste de páginas exige que você lance os números (o app não divide o tráfego do seu site).", "Números digitados não são conferidos pelo app."],
    nextAction: { label: "Abrir experimentos", href: "/experiments" },
    intents: ["teste a/b", "testar título", "testar preço", "experimento", "comparar páginas", "comparar campanhas"] },
  { id: "automacao.fluxos", name: "Automações com aprovação", domain: "automacao", screen: "automation/automacoes", href: "/automation",
    description: "Gatilho → condição → ação, executando só o que é de baixo risco e pedindo aprovação para o resto.",
    objective: "Reduzir trabalho repetitivo sem perder o controle.", inputs: ["Gatilho (contato novo, mudança de etapa, venda paga)", "Condição de origem", "Ação"], output: "Execuções registradas, com fila de aprovação.",
    dependencies: ["comercio.crm"], dataSources: ["Clientes", "Pedidos"], permission: "editar_projeto",
    acceptance: ["Pode ser pausada e apagada", "Histórico de cada execução", "Mensagem sempre espera aprovação"],
    limitations: ["O app ainda não envia mensagens: a aprovada é enviada por você.", "Uma automação não dispara outra."],
    nextAction: { label: "Abrir automações", href: "/automation" },
    intents: ["automatizar", "automação", "piloto automático", "autopilot", "tarefas repetitivas", "etiqueta automática"] },
  { id: "automacao.funis", name: "Funis montados por você", domain: "funis", screen: "automation/funil", href: "/meus-funis",
    description: "Escolha de 2 a 8 etapas (eventos do seu site) e veja quantas pessoas passam por cada uma, na ordem.",
    objective: "Medir o caminho que importa para o seu negócio.", inputs: ["Etapas", "Período"], output: "Pessoas por etapa, taxa e maior perda.",
    dataSources: ["Rastreamento"], permission: "editar_projeto",
    acceptance: ["Primeira etapa vazia é não medida", "Demonstração fica de fora"],
    limitations: ["Visitas exigem o script de rastreamento instalado no seu site."],
    nextAction: { label: "Abrir meus funis", href: "/meus-funis" },
    intents: ["montar funil", "funil personalizado", "meu funil", "etapas do funil"] },

  // ── Integrações e segurança
  { id: "infra.integracoes", name: "Central de integrações", domain: "infra", screen: "integrations/fontes", href: INTEGRACOES,
    description: "Conectar, testar, sincronizar e desconectar serviços, com situação real de cada um.",
    objective: "Saber o que está realmente conectado.",
    inputs: ["Autorização do serviço"], output: "Conexão testada com última sincronização e erros.",
    dataSources: ["Conexões do projeto"], permission: "gerenciar_integracoes",
    acceptance: ["Só aparece conectado depois de testar o acesso"], limitations: ["Vários serviços aguardam chaves de acesso no servidor."],
    nextAction: { label: "Abrir integrações", href: INTEGRACOES },
    intents: ["integrações", "conectar", "conectar conta", "shopify", "mercado pago", "stripe", "api"] },
  { id: "infra.chaves-api", name: "Chaves de API para outros sistemas", domain: "infra", screen: "integrations/api", href: "/api-keys",
    description: "Criar, limitar e cancelar chaves para outros sistemas enviarem eventos ou lerem dados do projeto.",
    objective: "Ligar seu site ou outra ferramenta ao NINJA com segurança.", inputs: ["Nome", "Permissões", "Validade"], output: "Chave mostrada uma vez + registro de cada uso.",
    dataSources: ["Chaves de API", "Registro de uso da API"], permission: "editar_projeto",
    acceptance: ["Chave completa aparece uma única vez", "Cancelamento vale na hora"], limitations: ["Alguns recursos da API (atribuição, criativos) ainda podem responder erro."],
    nextAction: { label: "Abrir chaves de API", href: "/api-keys" },
    intents: ["api", "chave", "token", "integrar sistema"] },
  { id: "seguranca.organizacao", name: "Organização, projeto e papéis", domain: "seguranca", screen: "security/organizacao", href: "/core",
    description: "Dados da organização, projeto atual e papel de cada membro, com regras de acesso no banco.",
    objective: "Cada pessoa vê e faz só o que o papel permite.",
    inputs: ["Organização e projeto"], output: "Contexto do projeto e permissões aplicadas.",
    dataSources: ["Organizações, projetos e membros"], permission: "ver_projeto",
    acceptance: ["Leitor não consegue gravar"], limitations: ["Convites ainda não existem."],
    nextAction: { label: "Abrir organização", href: "/core" },
    intents: ["segurança", "permissões", "papéis", "organização", "projeto"] },
  { id: "seguranca.convites", name: "Convidar pessoas e definir papéis", domain: "seguranca", screen: "security/permissoes", href: "/permissoes",
    description: "Convite por link para o e-mail da pessoa e seis papéis, do Dono ao Leitor.",
    objective: "Trabalhar em equipe sem dar acesso demais.", inputs: ["E-mail", "Papel"], output: "Pessoa na organização com o papel escolhido.",
    dataSources: ["Equipe", "Convites"], permission: "gerenciar_pessoas",
    acceptance: ["Sempre um Dono", "Convite só vale para o e-mail convidado"], limitations: ["O app ainda não envia e-mail: você copia o link do convite e manda."],
    nextAction: { label: "Abrir papéis", href: "/permissoes" },
    intents: ["convidar", "equipe", "papel", "permissão", "sócio"] },
  { id: "seguranca.auditoria", name: "Auditoria de ações e alertas de fraude", domain: "seguranca", screen: "security/auditoria", href: "/auditoria",
    description: "Quem fez cada ação crítica e sinais de possível fraude nas vendas, para revisão humana.",
    objective: "Saber o que mudou e pegar problemas cedo.", inputs: ["Ações da equipe", "Vendas reais"], output: "Registro de ações + sinais com evidência.",
    dataSources: ["Registro de auditoria", "Pedidos", "Checkouts"], permission: "gerenciar_pessoas",
    acceptance: ["Nada é bloqueado automaticamente", "Valores alterados não são guardados"], limitations: ["O registro começou em 02/11/2026."],
    nextAction: { label: "Abrir auditoria", href: "/auditoria" },
    intents: ["auditoria", "fraude", "quem mudou", "log"] },

  // ── Qualidade, UX e conhecimento
  { id: "qualidade.diagnostico", name: "Saúde da plataforma", domain: "qualidade", screen: "overview/saude", href: "/diagnostico",
    description: "Cada tela do menu com registros lidos agora, último registro e teste automático.",
    objective: "Nenhum módulo declarado pronto sem evidência.",
    inputs: ["Projeto atual"], output: "Situação de cada tela.",
    dataSources: ["Leitura das tabelas do projeto"], permission: "ver_projeto",
    acceptance: ["Falha de leitura aparece como não verificado"], limitations: ["Teste automático não substitui uso real."],
    nextAction: { label: "Abrir diagnóstico", href: "/diagnostico" },
    intents: ["diagnóstico", "o que funciona", "o que está pronto", "status dos módulos", "telas quebradas"] },
  { id: "qualidade.capacidades", name: "Central de capacidades", domain: "qualidade", screen: "overview/capacidades", href: "/capacidades",
    description: "Tudo o que a plataforma faz ou fará, com estado derivado das evidências e busca por intenção.",
    objective: "Achar a função certa dizendo o que você quer fazer.",
    inputs: ["Frase do que você quer fazer"], output: "Capacidades mais adequadas, com estado e próxima ação.",
    dataSources: ["Registro de capacidades", "Evidências das telas"], permission: "ver_projeto",
    acceptance: ["Estado nunca é declarado à mão para telas existentes"], limitations: ["Favoritos e histórico ficam guardados neste aparelho."],
    nextAction: { label: "Abrir central", href: "/capacidades" },
    intents: ["capacidades", "funções", "o que a plataforma faz", "buscar função"] },
  { id: "ux.aparencia", name: "Aparência, efeitos e som", domain: "ux", screen: "settings/aparencia", href: "/settings/appearance",
    description: "Modo celular ou computador, nível de efeitos e som, respeitando movimento reduzido.",
    objective: "Deixar a tela leve e legível no seu aparelho.",
    inputs: ["Preferências"], output: "Interface ajustada neste aparelho.",
    dataSources: ["Preferências locais"], permission: "ver_projeto",
    acceptance: ["Som desligado por padrão"], limitations: ["Vale só para este aparelho."],
    nextAction: { label: "Ajustar aparência", href: "/settings/appearance" },
    intents: ["desligar efeitos", "som", "modo celular", "aparência", "animações", "tela lenta"] },
  { id: "conhecimento.base", name: "Base de conhecimento das decisões", domain: "conhecimento", declared: "planejado",
    description: "Produtos avaliados e descartados, motivos, resultados de testes e lições, separando fato de interpretação.",
    objective: "Não repetir erros e reaproveitar o que funcionou no contexto certo.", inputs: ["Decisões e resultados"], output: "Histórico pesquisável.",
    dataSources: ["Avaliações, testes e campanhas"], permission: "editar_projeto",
    acceptance: ["Registra o contexto original de cada resultado"], limitations: ["Ainda não existe."], nextAction: { label: "Ver avaliações salvas", href: "/viabilidade" },
    intents: ["lições aprendidas", "histórico de decisões", "por que descartei", "conhecimento"] },
];

function screenTests(key: string | undefined): string[] {
  return key ? EVIDENCE[key]?.tests ?? [] : [];
}

function screenIsSoon(key: string): boolean {
  const [moduleId, tabId] = key.split("/");
  const m = navigationRegistry.find((x) => x.id === moduleId);
  if (!m) return true;
  const tab = m.tabs?.find((t) => t.id === tabId);
  if (!tab) return m.status === "soon";
  return tabStatus(m, tab) === "soon";
}

/** Derives implementation state from evidence. Exported for tests. */
export function deriveState(def: Pick<CapabilityDef, "screen" | "declared" | "partial" | "needs">): ImplementationState {
  if (!def.screen) return def.declared ?? "planejado";
  if (screenIsSoon(def.screen)) return def.declared ?? "planejado";
  const ev = EVIDENCE[def.screen];
  if (!ev) return def.declared ?? "parcial";
  if (ev.demo || def.partial) return def.needs === "credenciais" && !ev.demo ? "aguardando_credenciais" : "parcial";
  if (ev.tests.length === 0) return "parcial";
  if (def.needs === "credenciais") return "aguardando_credenciais";
  if (def.needs === "configuracao") return "aguardando_configuracao";
  return "implementado_testado";
}

export function deriveAvailability(state: ImplementationState, needs: CapabilityDef["needs"]): Availability {
  if (state === "planejado" || state === "em_desenvolvimento" || state === "bloqueado" || state === "indisponivel" || state === "desativado") return "indisponivel";
  if (needs === "credenciais") return "precisa_credenciais";
  if (needs === "configuracao") return "precisa_configuracao";
  return "disponivel";
}

export function buildCapabilities(defs: CapabilityDef[] = DEFS): Capability[] {
  return defs.map((def) => {
    const state = deriveState(def);
    return {
      ...def,
      state,
      availability: deriveAvailability(state, def.needs),
      tests: screenTests(def.screen),
      changelog: [{ date: REGISTERED_AT, note: "Registrada na central de capacidades." }],
    };
  });
}

export const capabilities: Capability[] = buildCapabilities();

export function countByState(list: Capability[] = capabilities): Record<ImplementationState, number> {
  const out = Object.fromEntries(STATE_ORDER.map((s) => [s, 0])) as Record<ImplementationState, number>;
  for (const c of list) out[c.state] += 1;
  return out;
}

// ── Intent search (Portuguese)

const STOPWORDS = new Set([
  "quero", "queria", "gostaria", "preciso", "eu", "me", "meu", "minha", "meus", "minhas", "um", "uma", "uns", "umas",
  "o", "a", "os", "as", "de", "do", "da", "dos", "das", "para", "pra", "pro", "por", "com", "em", "no", "na", "nos", "nas",
  "e", "ou", "que", "como", "se", "ao", "aos", "mais", "muito", "algum", "alguma", "isso", "esse", "essa", "este", "esta",
  "fazer", "ter", "ser", "sobre", "qual", "quais", "onde", "tem", "vou", "posso", "consigo",
]);

const SUFFIXES = ["mente", "ando", "endo", "indo", "coes", "cao", "oes", "ais", "eis", "res", "ar", "er", "ir", "as", "os", "es", "a", "o", "e", "s"];

export function normalize(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9/\s-]/g, " ").replace(/\s+/g, " ").trim();
}

export function stem(word: string): string {
  for (const suf of SUFFIXES) {
    if (word.endsWith(suf) && word.length - suf.length >= 3) return word.slice(0, -suf.length);
  }
  return word;
}

export function tokenize(text: string): string[] {
  return normalize(text).split(/[\s-]+/).filter((w) => w && !STOPWORDS.has(w)).map(stem);
}

/** Extra stems added when a query stem is present — bridges everyday words to registry vocabulary. */
const SYNONYMS: Record<string, string[]> = {
  eua: ["estad", "unid", "internacional"], usa: ["estad", "unid", "internacional"], american: ["estad", "unid", "internacional"],
  exterior: ["internacional", "pais"], gringo: ["internacional", "pais"], fora: ["internacional"],
  freel: ["remot", "trabalh"], freelancer: ["remot", "trabalh"], home: ["remot"], emprego: ["vag", "trabalh"],
  grana: ["dinheir", "rend"], dinheir: ["rend"], lucr: ["marg"], rentabilidad: ["marg", "lucr"],
  anunci: ["campanh"], traf: ["trafeg"], googl: ["seo"],
};

type Weighted = Map<string, number>;

function indexCapability(c: Capability): { bag: Weighted; phrases: string[] } {
  const bag: Weighted = new Map();
  const add = (text: string, w: number) => { for (const t of tokenize(text)) bag.set(t, Math.max(bag.get(t) ?? 0, w)); };
  add(c.name, 3);
  c.intents.forEach((i) => add(i, 3));
  add(DOMAIN_LABEL[c.domain], 1);
  add(c.description, 1);
  add(c.objective, 1);
  return { bag, phrases: c.intents.map(normalize) };
}

export type SearchHit = { capability: Capability; score: number; matched: string[] };

export function searchCapabilities(query: string, list: Capability[] = capabilities, limit = 8): SearchHit[] {
  const q = normalize(query);
  const base = tokenize(query);
  if (!base.length) return [];
  const terms = new Set<string>(base);
  for (const t of base) for (const extra of SYNONYMS[t] ?? []) terms.add(extra);
  const hits: SearchHit[] = [];
  for (const c of list) {
    const { bag, phrases } = indexCapability(c);
    let score = 0;
    const matched: string[] = [];
    for (const t of terms) {
      const w = bag.get(t);
      if (w) { score += base.includes(t) ? w : w * 0.6; matched.push(t); }
    }
    for (const p of phrases) if (p.length > 3 && ` ${q} `.includes(` ${p} `)) score += 4 + p.split(" ").length;
    if (score <= 0) continue;
    if (c.availability === "disponivel") score += 0.5;
    else if (c.availability === "indisponivel") score -= 0.5;
    hits.push({ capability: c, score, matched });
  }
  return hits.sort((a, b) => b.score - a.score || a.capability.name.localeCompare(b.capability.name)).slice(0, limit);
}

export const EXAMPLE_INTENTS = [
  "Quero encontrar produtos para vender",
  "Quero ganhar dinheiro oferecendo serviços",
  "Quero analisar uma campanha",
  "Quero encontrar oportunidades de trabalho remoto",
  "Quero melhorar o tráfego orgânico",
  "Quero calcular a margem de um produto",
  "Quero vender para clientes dos Estados Unidos",
];
