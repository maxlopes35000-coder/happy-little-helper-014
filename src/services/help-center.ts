/**
 * Ajuda — base de conhecimento da própria NINJA PROMAX (conteúdo fixo, sem dados do usuário).
 * Cada artigo aponta para a tela onde a coisa acontece. Nada aqui promete resultado ou integração que não existe.
 */

export type HelpArticle = { id: string; category: string; title: string; body: string[]; link?: { label: string; to: string } };
export type GlossaryTerm = { term: string; meaning: string };

export const HELP_CATEGORIES = ["Primeiros passos", "Dados e números", "Vendas", "Radar e pesquisa", "Criativos", "Ninja AI", "Conta e segurança"] as const;

export const HELP_ARTICLES: HelpArticle[] = [
  { id: "comecar", category: "Primeiros passos", title: "Por onde começar",
    body: ["1. Cadastre seu produto em Vendas → Produtos, com preço e custo.", "2. Instale o código de rastreamento no seu site em Dados e Métricas → Rastreamento.", "3. Veja o resumo em Visão Geral. Enquanto não houver vendas ou visitas, os cartões mostram \"—\" em vez de inventar números."],
    link: { label: "Abrir produtos", to: "/commerce" } },
  { id: "selos", category: "Dados e números", title: "O que significam OBSERVADO, ESTIMATIVA e DEMONSTRAÇÃO",
    body: ["OBSERVADO: veio de um registro real (pedido, visita, coleta de uma fonte oficial).", "ESTIMATIVA DO NINJA: conta feita pelo app a partir de dados reais ou de suposições suas; sempre mostra a fórmula.", "DEMONSTRAÇÃO: exemplo para você ver como a tela funciona. Nunca entra nas contas reais e só aparece com o Modo Demonstração ligado."] },
  { id: "traco", category: "Dados e números", title: "Por que aparece \"—\" ou \"Não medida\"",
    body: ["Quando não existe registro, o app mostra \"—\" ou \"Não medida\" em vez de zero.", "Zero significaria \"medimos e não houve nada\"; o traço quer dizer \"ainda não temos como medir\"."] },
  { id: "rastreamento", category: "Dados e números", title: "Como instalar o rastreamento no seu site",
    body: ["Em Dados e Métricas → Rastreamento, copie o código e cole no seu site, antes do fechamento da tag </head>.", "Depois disso, visitas, contatos captados e inícios de checkout começam a aparecer no Funil e na Origem das vendas."],
    link: { label: "Abrir rastreamento", to: "/track" } },
  { id: "funil", category: "Dados e números", title: "Como ler o Funil",
    body: ["Cada etapa mostra quantas pessoas passaram para a próxima e de onde vem o número.", "Com menos de 30 pessoas na etapa anterior, o app avisa que a amostra é pequena e não tira conclusão.", "As causas sugeridas são possibilidades para testar, não certezas."],
    link: { label: "Abrir funil", to: "/funnels" } },
  { id: "clientes", category: "Vendas", title: "Clientes e permissão para mensagens",
    body: ["Só aparece como \"Cliente\" quem tem pedido pago ligado ao contato.", "Para marcar que a pessoa aceitou receber mensagens, informe onde ela aceitou. A data fica gravada automaticamente.", "O app ainda não envia mensagens; o aceite fica guardado para quando o envio existir."],
    link: { label: "Abrir clientes", to: "/crm" } },
  { id: "lucro", category: "Vendas", title: "Como o lucro é calculado",
    body: ["Entram só pedidos pagos reais na moeda principal. Pedidos em outra moeda aparecem como aviso, sem conversão.", "Custos fixos mensais são divididos por dia. Produto sem custo cadastrado é avisado, não vira zero."],
    link: { label: "Abrir lucro e custos", to: "/finance" } },
  { id: "afiliados", category: "Vendas", title: "Comissões de afiliados",
    body: ["A comissão nasce \"na carência\" e só é liberada depois do prazo de reembolso, se o pedido continuar pago.", "O app não transfere dinheiro: você paga por fora (Pix, transferência) e registra a referência."],
    link: { label: "Abrir afiliados", to: "/afiliados" } },
  { id: "radar", category: "Radar e pesquisa", title: "De onde vêm os dados do Radar",
    body: ["Feriados, indicadores de países, assuntos mais lidos e vídeos em alta vêm de fontes oficiais e públicas, coletadas de hora em hora no site publicado.", "Cada número mostra a fonte e a data em \"De onde vem este número\". Não usamos raspagem de sites."],
    link: { label: "Abrir radar", to: "/radar" } },
  { id: "teto", category: "Radar e pesquisa", title: "Teto de Risco para testes",
    body: ["Defina quanto aceita gastar no máximo para testar uma oferta. O banco recusa qualquer plano de teste acima desse valor.", "O plano é só um rascunho: nada é gasto nem enviado para plataformas de anúncio."] },
  { id: "editor", category: "Criativos", title: "Editor de vídeo e imagem",
    body: ["A edição e a exportação acontecem no seu navegador. Os arquivos ficam guardados no seu projeto, em área privada.", "Legendas, narração e imagens feitas com IA gastam créditos de IA."],
    link: { label: "Abrir criativos", to: "/creator" } },
  { id: "direitos", category: "Criativos", title: "Direitos de uso das mídias",
    body: ["Os direitos de uso são informados por você. O app só marca automaticamente o que foi criado pela própria IA do app.", "O app não verifica licenças de terceiros."] },
  { id: "ia", category: "Ninja AI", title: "Como a Ninja AI responde",
    body: ["A IA só enxerga fatos numerados tirados dos seus dados reais e precisa citar de qual fato veio cada número.", "Sem dados suficientes, ela avisa em vez de inventar. Ela nunca executa ações sozinha: recomendações pedem sua confirmação."],
    link: { label: "Abrir conversa com a IA", to: "/conversa-ia" } },
  { id: "senha", category: "Conta e segurança", title: "Trocar a senha e sair de outros aparelhos",
    body: ["Em Configurações → Segurança você troca a senha (confirmando a atual) e pode encerrar o acesso em todos os outros aparelhos."],
    link: { label: "Abrir segurança", to: "/settings/security" } },
  { id: "conexoes", category: "Conta e segurança", title: "Contas conectadas e registros",
    body: ["Integrações → Contas conectadas lista as contas que você autorizou e a validade de cada acesso.", "Integrações → Registros de sincronização mostra cada coleta: quando rodou, quantos registros trouxe e se deu erro.", "As chaves de acesso ficam guardadas de forma cifrada no servidor e nunca aparecem na tela."],
    link: { label: "Abrir contas conectadas", to: "/conexoes" } },
  { id: "em-breve", category: "Primeiros passos", title: "Por que algumas telas estão \"Em breve\"",
    body: ["Uma tela só abre quando tem dados e regras de verdade por trás. Até lá ela mostra o que vai fazer e por que ainda não está pronta.", "Assim nenhum número da plataforma é inventado."] },
];

export const GLOSSARY: GlossaryTerm[] = [
  { term: "Checkout", meaning: "A página onde a pessoa paga." },
  { term: "Conversão", meaning: "Porcentagem de pessoas que fizeram o que você queria (por exemplo, comprar) entre as que chegaram." },
  { term: "Funil", meaning: "As etapas do caminho até a compra: visita, contato, checkout, pagamento." },
  { term: "UTM", meaning: "Etiqueta colocada no link para saber de qual anúncio, post ou canal a pessoa veio." },
  { term: "ROAS", meaning: "Quanto voltou em vendas para cada real gasto em anúncio." },
  { term: "CPA", meaning: "Custo por venda (ou por resultado) de um anúncio." },
  { term: "Ticket médio", meaning: "Valor médio de cada pedido." },
  { term: "Carência", meaning: "Prazo de reembolso em que a comissão do afiliado ainda não pode ser liberada." },
  { term: "Lead", meaning: "Contato de alguém interessado que ainda não comprou." },
  { term: "Opt-in", meaning: "Aceite registrado de quem concorda em receber suas mensagens." },
  { term: "Amostra", meaning: "Quantidade de pessoas ou registros usados numa conta. Amostra pequena não permite concluir." },
  { term: "Margem", meaning: "O que sobra do preço depois de tirar o custo do produto e as taxas." },
  { term: "Teste A/B", meaning: "Comparar duas versões (A e B) para ver qual funciona melhor com dados reais." },
  { term: "Sitemap", meaning: "Arquivo que lista as páginas do seu site para o Google encontrar." },
  { term: "Pixel", meaning: "Código de uma plataforma de anúncios que registra visitas e compras no seu site." },
  { term: "API", meaning: "Forma de um sistema conversar com outro de maneira automática e autorizada." },
];

export function normalizeText(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function searchHelp(query: string, category?: string): HelpArticle[] {
  const q = normalizeText(query.trim());
  return HELP_ARTICLES.filter((a) => {
    if (category && a.category !== category) return false;
    if (!q) return true;
    return q.split(/\s+/).every((w) => normalizeText([a.title, a.category, ...a.body].join(" ")).includes(w));
  });
}

export function searchGlossary(query: string): GlossaryTerm[] {
  const q = normalizeText(query.trim());
  if (!q) return GLOSSARY;
  return GLOSSARY.filter((g) => normalizeText(`${g.term} ${g.meaning}`).includes(q));
}
