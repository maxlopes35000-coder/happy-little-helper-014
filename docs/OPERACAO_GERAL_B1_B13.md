
=====================================================================
MENSAGEM PARA O LOVABLE — OPERAÇÃO GERAL DA NINJA PROMAX
(Ouça com atenção: agora quero mudança real e visível, não só conferência)
=====================================================================

1) CONTEXTO E RECADO
- Obrigado pelo retorno sobre os erros de preview. Entendido: eram
  cópias antigas em cache. Pode considerar esse assunto fechado.
- Mas quero deixar claro o que preciso agora: a plataforma está em
  fase de atualização e melhoria de performance. Até aqui eu vinha
  usando outras fontes (GitHub e outro assistente de código) para
  gerar partes do projeto. A partir de agora o desenvolvimento
  acontece AQUI, direto com você.
- Entrei na área interna e quase não vi mudança visível. Responder
  "não alterei nada, está tudo ok" não resolve. Quero que você
  melhore ativamente a estrutura interna, seguindo este documento.
  Muita coisa vai ser mudada, recapitulada e refeita. É esperado.

2) RESPOSTA À SUA PERGUNTA SOBRE O BANCO DE DADOS
Pergunta: criar as partes que faltam (CRM, chaves de API, alertas de
fraude, configuração de pagamentos)?
Resposta: SIM, mas por etapas e com estas regras:
- Uma migração por área, nesta ordem: (a) CRM, (b) chaves de API,
  (c) alertas de fraude, (d) configuração de pagamentos por ÚLTIMO.
- Toda tabela com workspace_id e políticas de acesso (RLS) por
  workspace e por papel. Nenhuma tabela criada sem RLS.
- Chaves de API: guardar só o hash e um prefixo visível. O valor
  completo aparece UMA vez, na criação. Nunca em texto puro, nunca em log.
- Alertas de fraude: apenas sinalização para revisão humana. Nunca
  bloquear conta ou pedido automaticamente.
- Configuração de pagamentos: guardar apenas tokens de acesso dos
  provedores, criptografados. NUNCA CPF, documento, número de cartão
  ou dado bancário do usuário. Esse cadastro de identidade acontece
  dentro do Mercado Pago/Stripe, via OAuth.
- Tela correspondente aparece no menu como EM BREVE até a tabela, a
  lógica e a interface estarem prontas. Não mostrar tela decorativa
  fingindo estar ativa.
- Depois de cada migração, me diga o que foi criado e como testar.

3) COMO TRABALHAR
- Se /PROGRESS.md e /docs/REFORMA_COMPLETA.md existirem, leia antes de
  agir. Se não existirem, crie /docs/REFORMA_COMPLETA.md com este
  documento e um /PROGRESS.md com o status de cada bloco.
- Trabalhe UM BLOCO POR VEZ, na ordem da seção 12. Ao fim de cada
  bloco: o que mudou (telas e arquivos), como eu vejo a mudança, o que
  falta e o próximo passo.
- Nada é "concluído" só porque existe rota ou tela. Concluído =
  alcançável pelo menu, renderiza sem erro, mostra dado real OU estado
  vazio honesto, e funciona no celular e no notebook.
- Se alguma função depender de integração que o Lovable ativa pelo
  painel dele (banco, autenticação, e-mail, pagamentos, IA etc.),
  liste o NOME exato de cada integração e me diga onde ativar. Eu ativo.
- Se algo exigir credencial minha (Meta, Google, Mercado Pago, Stripe),
  explique em linguagem simples o que preciso fazer. Não simule conexão.

4) REGRAS INEGOCIÁVEIS (valem para tudo)
- Honestidade de dado: nenhum número inventado. Sem fonte conectada,
  mostrar estado de espera claro. Todo número abre "De onde vem este
  número" e carrega o rótulo OBSERVADO / ESTIMADO / DEMONSTRAÇÃO.
- Nada de promessa de venda garantida, indexação instantânea, clique
  mais barato que o leilão ou posição no Google.
- Campanhas e publicação somente por APIs oficiais. Sem scraping, sem
  tráfego falso, sem copiar criativo ou texto de terceiros.
- Ações com gasto de dinheiro ou envio em massa exigem confirmação
  humana. Mensagens a clientes só com consentimento (opt-in).
- Toda a interface em português (pt-BR), com camada de i18n por chave.

5) DESIGN INTERNO — MAIS PRETO, VERMELHO SÓ COMO ACENTO
- Área logada: fundo predominantemente preto carbono (#050508) e cinza
  muito escuro (#0D0E12). Nunca grandes áreas pintadas de vermelho.
- Vermelho (#FF0033 / #CC0000): só bordas, LED, ícone ativo, alerta,
  hover e pulso de evento real. Alerta âmbar #FF6600. Texto em branco
  ou cinza claro com contraste alto.
- O clima sinistro vem do MOVIMENTO e dos detalhes, não de pintar a
  tela de vermelho. A landing pública pode manter mais vermelho.

6) VIDA E MOVIMENTO (componentes reais, nunca imagem no lugar)
- Motor de efeitos único e reutilizável: LEDs correndo nas bordas,
  luzes apagando e acendendo (boot ao abrir cada seção, falhas
  ocasionais lentas), fumaça em partículas, faíscas e arcos elétricos.
- Fumaça com rodízio: aparece em seções e momentos diferentes, nunca
  sempre no mesmo lugar, nem repetitiva.
- Faíscas e choques SOMENTE em eventos reais (venda confirmada,
  automação executada, campanha enviada, bloqueio do Escudo, erro
  crítico). Efeitos ambientais nunca simulam venda ou métrica.
- Cada módulo tem assinatura própria: Radar = varredura circular;
  Globo = 3D com arcos de luz; Rastreamento = pulsos de fluxo;
  Ninja AI = núcleo neural; Editor = faíscas nos cortes; Campanhas =
  linhas de laser no envio; Vendas = faísca a cada venda.
- Som: opcional, DESLIGADO por padrão, botão na barra superior, só
  após interação do usuário, curto e baixo.
- Acessibilidade: no máximo 3 flashes por segundo, respeitar
  prefers-reduced-motion, controle Completo / Reduzido / Desligado.
- Performance: 60 FPS, animar só transform/opacity, WebGL sob demanda,
  pausar animação fora da tela e com a aba oculta.

7) ESTRUTURA E NAVEGAÇÃO
- Cada item do menu abre um ESPAÇO próprio com abas internas. Nada de
  módulos diferentes empilhados numa tela só.
- Menu agrupado por seção, com ícone: Visão Geral, Ninja AI, Radar de
  Mercado, Biblioteca de Anúncios, Campanhas, Criativos e Editor, Sites
  e SEO, Vendas, Dados e Métricas, Distribuição e Automação,
  Integrações, Segurança e Auditoria, Configurações, Ajuda.
- Barra superior: seletor de organização, período com comparação, busca
  global (Ctrl/Cmd+K), alertas, sincronização, botão de efeitos/som.
- Registro único de módulos (live / beta / soon) que alimenta menu,
  busca e rotas. Item "Em breve" abre página explicando o que fará.
- Visão Geral densa: faixa de KPIs com variação e mini-gráfico, ao
  menos 4 painéis grandes REAIS (globo 3D, núcleo animado, gráfico
  principal, feed de conversões ao vivo, radar, gauges, alertas),
  hierarquia assimétrica. Sem fonte: componente visível em espera.
- Configurações completas com "O que é isso?" em cada opção, valor
  recomendado e assistente de primeiros passos. Sou iniciante.

8) MODO CELULAR E MODO NOTEBOOK
- Layout responsivo real: nenhuma tela com rolagem horizontal da página.
- Opção em Configurações > Aparência: Modo de exibição Automático /
  Celular / Computador. O Automático se adapta sozinho.
- Celular: barra inferior com 5 atalhos (Visão geral, Campanhas, Radar,
  IA, Menu). O Menu abre a árvore completa em sanfona.
- Testar em ~390px e em tela larga e me mostrar o resultado.

9) CORREÇÃO URGENTE — BIBLIOTECA DE ANÚNCIOS
- Hoje não aparece nenhum anúncio e há botões sem função.
- Faça cada botão funcionar (importar, buscar, filtros, coleções,
  modelar). Se a API não retornar resultado, mostrar estado vazio
  explicativo, nunca tela em branco.
- "Modelar" = ANALISAR a estrutura do anúncio e da página (gatilho,
  oferta, formato) como referência e abrir o Editor para criar um
  criativo ORIGINAL. Não baixar nem reutilizar arquivo ou texto de
  terceiros.
- Mostrar índice de saturação por oferta (contagem de anúncios ativos,
  faixa de referência ~20 a 60, configurável) rotulado ESTIMATIVA.

10) FUNÇÕES PRINCIPAIS (resumo do que já definimos)
- Radar de Mercado e Globo 3D: ofertas em alta, estáveis e em baixa,
  infoproduto e produto físico, filtros, nota de oportunidade com fontes,
  datas comemorativas por país, baixa concorrência como sinal de
  oportunidade. O motor do C17 já existe; aprofunde a interface.
- Campanhas pagas: pré-qualificação de público e criativo ANTES de
  enviar (nota de qualidade PREVISTA, rotulada como previsão interna),
  envio via API oficial, otimização contínua dentro do teto de gasto.
  Nunca prometer pular o aprendizado do leilão.
- Publicação gratuita (aba dentro de Campanhas): sites com sitemap,
  Search Console e Indexing API; Merchant Center; YouTube; Perfil da
  Empresa. Texto fixo: "Publicar é grátis, mas o Google decide quando
  e onde mostrar. Resultados orgânicos levam tempo."
- Ninja AI: espaço próprio e botão flutuante em todas as telas,
  focada em vendas online, cita a fonte de cada número, ações viram
  cartões APLICAR com confirmação.
- Editor de vídeo e imagem: painel de gatilhos de atenção (gancho nos
  3 primeiros segundos, ritmo de corte, legenda, chamada para ação),
  como sugestões aplicáveis, nunca promessa de viralizar.
- Cofre inteligente de fotos e vídeos para anunciar.

11) PAGAMENTO — POR ÚLTIMO, COM PONTE TEMPORÁRIA
- Agora, só a ponte: aba Vendas > Conectores Externos, para cadastrar o
  link de checkout de plataformas que já uso (Hotmart, Eduzz, Kiwify,
  Monetizze, Braip etc.) por produto. O botão Comprar das páginas de
  venda aponta para esse link, com o rótulo "Checkout externo
  conectado".
- Ninja Pay de verdade fica para o fim: Mercado Pago (conta pessoal) e
  Stripe via OAuth, sem a plataforma tocar em CPF, documento ou cartão.
  Se o provedor pedir verificação adicional, mostrar o aviso com o
  link do provedor. Nunca contornar.
- Registrar também, como EM BREVE: conexão com redes de afiliados e
  marketplaces para vender por comissão.

12) ORDEM DE EXECUÇÃO (um bloco por vez)
B1 Menu, registro de módulos "Em breve", barra superior, modo celular
   e notebook
B2 Paleta interna (preto + acento vermelho) e correção de contraste
B3 Biblioteca de Anúncios funcionando
B4 Motor de efeitos (LED, fumaça com rodízio, faíscas, som opcional)
B5 Visão Geral densa com painéis reais
B6 Migrações do banco: CRM, depois chaves de API, depois alertas de
   fraude (seção 2)
B7 Radar e Globo aprofundados
B8 Campanhas e Publicação gratuita
B9 Ninja AI e Editor
B10 Configurações completas e assistente inicial
B11 Conectores de venda externa
B12 Funções novas, como EM BREVE no registro: rastreamento no servidor
   (Conversions API), previsão de LTV, teste A/B com significância,
   disputas e chargeback, consentimento LGPD/GDPR, multiconta, parceria
   com criadores, marketplaces, preço dinâmico por país, imposto por
   país, rótulo de conteúdo gerado por IA, API pública e webhooks
B13 Ninja Pay (Mercado Pago/Stripe) e migração de configuração de
   pagamentos

Comece pelo B1. Ao terminar, me diga: o  que mudou, como eu vejo no
celular e no notebook, o que depende de mim e o próximo passo.
