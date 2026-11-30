# NINJA PROMAX — PROMPT ÚNICO DE REFORMA TOTAL (VERSÃO CONSOLIDADA)

Este documento é a referência permanente da reforma do Command Center. Ele substitui prompts de reforma anteriores em caso de conflito.

## 0) COMO TRABALHAR
- Ler `/PROGRESS.md` antes de agir e atualizar ao final de cada bloco.
- Trabalhar UM bloco por vez, na ordem da seção 16, e reportar antes de avançar.
- Nada é 🟢 apenas porque existe rota/tela. 🟢 exige alcance pelo menu, renderização sem erro e dado real ou estado vazio honesto.
- Não reescrever áreas já verdes sem necessidade.

## 1) OBJETIVO E DIAGNÓSTICO
Transformar a versão básica atual em uma plataforma profissional de gestão de marketing, com navegação organizada e componentes funcionais reais. Referências visuais servem apenas como padrão de composição; não copiar marcas, cores ou elementos protegidos.

## 2) IDIOMA — pt-BR
Toda interface visível deve estar em português: títulos, botões, rótulos, placeholders, tooltips, erros, sucessos, estados vazios, aria-labels, título da aba e meta tags. Rótulos de origem: OBSERVADO / ESTIMADO / DEMONSTRAÇÃO. Podem permanecer marcas, nomes de módulos NINJA e siglas como ROAS, CPA, CPC e CTR. Formatos brasileiros: R$ 1.234,56, dd/mm/aaaa, 24h; moeda/formato acompanham o país. Criar i18n por chaves, pt-BR padrão, sem texto fixo visível dentro de componentes. Imagens com texto em inglês devem ser listadas no relatório.

## 3) PRINCÍPIO CENTRAL DA NAVEGAÇÃO
Cada item do menu abre um ESPAÇO próprio com abas internas. Visão Geral mostra apenas resumos com links. Três níveis: barra lateral → abas do espaço → conteúdo. Qualquer função fica a no máximo dois cliques do menu. Espaços carregam sob demanda e lembram a última aba. Top bar fixa com organização/espaço/conta, período/comparação, busca global e Ctrl/Cmd+K, alertas, sincronização, efeitos/som e usuário. Mobile: cinco atalhos inferiores (Visão geral, Campanhas, Radar, IA, Menu); Menu abre a árvore completa.

## 4) ANATOMIA PADRÃO DE UM ESPAÇO
Cabeçalho com título, breadcrumb, ação principal e ajuda. Abas. Barra de filtros, filtros salvos, período/comparação, visualização, exportação e notas. KPIs, gráfico multissérie e tabela densa configurável. Recomendações com Aplicar/Visualizar/Dispensar; qualquer ação que envolva dinheiro/dado externo pede confirmação. Estados: aguardando fonte, com dado, erro. Métricas têm explicação e selo OBSERVADO/ESTIMADO/DEMONSTRAÇÃO.

## 5) MAPA COMPLETO DO MENU
1. Visão Geral: Resumo, Alertas, Recomendações, Atividade recente.
2. Ninja AI: Conversa, Diagnósticos, Recomendações, Histórico, Base de conhecimento, Ajustes da IA.
3. Radar de Mercado: Globo de mercados, Radar de infoprodutos, Radar de produtos físicos, Ofertas sazonais e datas, Oportunidades, Comparar países, Descoberta de nicho.
4. Biblioteca de Anúncios: Em alta, Validados, Por país, Por categoria, Coleções salvas, Modelar (referência).
5. Campanhas: Visão geral, Meta, Google, TikTok, Bing, Criar campanha, Conjuntos e grupos, Anúncios, Públicos, Orçamento e teto de gasto, Amplificador de mídia, Publicação gratuita, Histórico de alterações.
6. Criativos e Editor: Editor de vídeo, Editor de imagem, Páginas de venda, Modelos, Biblioteca de arquivos, Projetos.
7. Sites e SEO: Meus sites, Criar site, Domínios, SEO e indexação, Palavras-chave (volume real), Idiomas.
8. Vendas: Produtos, Ofertas, Checkout, Pedidos, Clientes, Assinaturas, Reembolsos, Afiliados, Área de membros, Pagamentos globais.
9. Dados e Métricas: Rastreamento, Eventos, UTMs e pixels, Atribuição, Funil, Lucro, Relatórios, Qualidade dos dados.
10. Distribuição e Automação: Canais próprios, Fila de publicação, Calendário, CRM, Automações, Mensagens a clientes (somente opt-in).
11. Integrações: Todas as fontes, Conectar nova, Contas conectadas, Webhooks, Chaves de API, Plugins, Registros de sincronização.
12. Segurança e Auditoria: Escudo, Papéis e permissões, Equipe, Auditoria, Antifraude, Sessões.
13. Configurações.
14. Ajuda: Primeiros passos, Central de ajuda com glossário, Novidades e Em breve, Suporte.

## 6) REGISTRO DE MÓDULOS E EM BREVE
Um arquivo de configuração, por exemplo `/config/modules.ts`, deve registrar cada módulo/aba com id, nome, grupo, status live|beta|soon, descrição, ordem e critérios de conclusão. Menu, dashboard, busca e rotas devem ler somente desse registro. Item soon aparece com cadeado e selo EM BREVE e abre página explicativa, sem tela vazia ou dado falso.

## 7) CENTRAL DE INTEGRAÇÕES
Uma linha por fonte: Meta Ads, Google Ads, TikTok Ads, Bing Ads, Google Analytics, Search Console, Stripe, Mercado Pago, webhooks etc. Exibir status, contas, escopos, última sincronização, frescor, volume, rótulo de origem e ações Conectar/Reautorizar/Desconectar. Registro de sincronização com erros legíveis. Todo número abre “De onde vem este número”, com fonte, período, coleta e rótulo. Nada conectado sem OAuth concluído de verdade.

## 8) CONFIGURAÇÕES COMPLETAS
A Conta e perfil; B Organização e espaços; C Equipe e permissões; D Plano e faturamento da plataforma separado da verba de anúncios; E Integrações; F Domínios e sites; G Rastreamento e pixels; H Financeiro e metas; I Alertas e notificações; J Ninja AI; K Aparência e efeitos; L Idioma, moeda e formatos; M Segurança da conta; N Privacidade e dados/LGPD; O Legal; P Zona avançada. Cada opção deve ter “O que é isso?”, valor recomendado e aviso quando afeta dinheiro/segurança. Busca interna. Assistente inicial persistente com progresso.

## 9) NINJA AI
Espaço próprio em conversa de tela cheia, painel lateral de dados/fontes e botão flutuante global. Foco em vendas online e negócios. Sugestões rápidas. Toda resposta numérica cita fonte clicável. Sem dado, declarar ausência e o que conectar. Ações viram cartões Aplicar com confirmação. Sem promessa de resultado ou conselho financeiro/fiscal regulado. Histórico, favoritos e exportação. Limites do provedor tratados com mensagem clara.

## 10) VISÃO GERAL E PAINÉIS GRANDES
Visão Geral densa com pelo menos quatro componentes reais: globo 3D de mercados com React Three Fiber e fallback 2D apenas se WebGL falhar; núcleo central com velocidade ligada à atividade real; gráfico de receita/ROI com comparação e eventos; feed de conversões reais; radar de oportunidades; anéis de indicadores; terminal de missão; alertas. Composição assimétrica, 2–3 painéis de destaque e demais médios/pequenos. Fullscreen. Mobile first. Sem fonte, estado de espera honesto; nunca preencher com dados falsos sem DEMONSTRAÇÃO.

## 11) REGRAS DOS ESPAÇOS PRINCIPAIS
Radar cruza calendário por país, demanda e oportunidades com fonte. Biblioteca de Anúncios usa apenas sinais públicos; Modelar é referência para criar original. Campanhas publicam somente por APIs oficiais e conta conectada, com confirmação e limites. Publicação gratuita reúne: Sites/SEO e Search Console, Merchant Center para produtos físicos, YouTube orgânico e Perfil da Empresa quando houver endereço local. Mostrar conta, status, última publicação e resultados reais com origem. Não prometer indexação instantânea. Texto obrigatório: “Publicar é grátis, mas o Google decide quando e onde mostrar. Resultados orgânicos levam tempo.” Indexing API não tem garantia geral para páginas comuns. Sem conta conectada, mostrar fluxo completo em espera. Não implementar modo treino/rascunho de campanha.

## 12) IDENTIDADE CYBER-NINJA VIVA
Motor reutilizável de efeitos reais: LEDs, fumaça, faíscas e som. Fundo #050508, LEDs #FF0033/#CC0000, alerta #FF6600, texto crítico branco, cantos diagonais, tipografia monoespaçada militar. Faíscas/choques somente em eventos reais: venda confirmada, automação ativada, campanha enviada, bloqueio do Escudo, erro crítico. Assinaturas por módulo para Track, Data, Atribuição, Radar, Globo, Vendas, Shield, Ninja AI, Editor e Campanhas. Menu com transição de comporta e LED ativo. Som via Web Audio API desligado por padrão, somente após interação, curto e sem loop.

## 13) RESTRIÇÕES
Efeitos de evento somente em eventos reais; atmosfera nunca simula venda/métrica/processamento. Respeitar estados honestos. Máximo de 3 flashes/s, prefers-reduced-motion e modos Completo/Reduzido/Desligado salvos. Performance alvo 60 FPS, WebGL sob demanda, pausa fora da tela/aba oculta e limite de partículas. Nunca inventar dados ou marcar live sem critérios. Nunca imagem no lugar de componente funcional.

## 14) DECISÃO PENDENTE DO DONO
Não remover nem adicionar nada relacionado a “geradores de imagem” até instrução explícita, pois ainda não está definido se a intenção é remover banners/imagens decorativas ou uma função de geração.

## 15) CRITÉRIOS DE ACEITAÇÃO
- zero texto fixo em inglês visível, exceto marcas/módulos/siglas permitidos;
- menu completo lido do registro com status;
- cada item abre espaço próprio;
- busca global encontra itens;
- cada Em Breve tem página explicativa;
- Configurações A–P e assistente persistente;
- Central de Integrações transparente e painel “De onde vem este número”;
- Ninja AI próprio, botão flutuante e fontes;
- Visão Geral com 4+ painéis reais;
- Publicação gratuita com as quatro vias e texto obrigatório;
- nenhuma imagem estática no lugar de componente;
- mobile testado com drawer completo.

## 16) ORDEM DE EXECUÇÃO
B0: i18n pt-BR + tradução das telas atuais.
B1: registro de módulos + menu completo + espaço + drawer.
B2: Configurações A–P + assistente.
B3: Central de Integrações.
B4: motor de efeitos.
B5: Visão Geral densa com painéis.
B6: espaços nesta ordem: Ninja AI, Radar, Biblioteca, Campanhas (com Publicação gratuita), Editor, Vendas, Dados, Sites e SEO, Distribuição, Segurança.

## RELATÓRIO POR BLOCO
Status Real 🟢/🟡/🔴 por item, o que falta, prints das telas alteradas, lista de imagens com texto em inglês no B0 e próximo passo exato registrado em `/PROGRESS.md`.


## REFERÊNCIA DE ARQUITETURA — GOOGLE ADS (BENCHMARK, NÃO CÓPIA)

A plataforma NINJA PROMAX deve usar a estrutura operacional do Google Ads como **referência de profundidade e organização**, sem copiar marca, interface, textos ou elementos protegidos. A documentação oficial do Google Ads descreve uma arquitetura com navegação hierárquica, gerenciamento de campanhas, públicos/palavras-chave/conteúdo, medição, planejamento, relatórios/análise, lances, públicos, segurança de marca e faturamento. Também há busca global, filtros, criação, experimentos, insights, editor de relatórios, painéis, diagnóstico e ferramentas de planejamento. A PROMAX deve absorver esse princípio de profundidade e elevar para um Command Center unificado de marketing, vendas, dados, IA, comércio, automação e inteligência global.

### Padrão PROMAX 1000x
- Cada área deve ser um espaço operacional próprio, com navegação clara e funções executáveis — não apenas cards decorativos.
- Campanhas devem ter ciclo completo: objetivo → tipo → orçamento → estratégia → segmentação → grupos/conjuntos → criativos → publicação → monitoramento → diagnóstico → otimização → histórico.
- Métricas devem permitir filtros, comparação de períodos, detalhamento e rastreabilidade da origem do número.
- Planejamento deve incluir palavras-chave, mercado, oportunidades, orçamento, cenários e previsões apenas quando houver dados suficientes, sempre separando OBSERVADO/ESTIMADO/DEMONSTRAÇÃO.
- Relatórios devem permitir visão executiva, análise detalhada, painéis configuráveis, exportação e drill-down.
- Públicos, tracking, atribuição, conversões e CRM devem conversar com campanhas e vendas em vez de ficarem isolados.
- IA deve atuar como camada operacional sobre dados reais, com recomendações, diagnóstico e ações confirmáveis — nunca inventar métricas.
- Orçamento, pagamentos, limites de gasto, segurança e ações externas devem possuir controles e confirmações próprios.
- O diferencial da PROMAX será integrar o que no Google Ads é centrado em mídia paga com vendas, checkout, produtos, afiliados, CRM, conteúdo, SEO, distribuição orgânica, inteligência de mercado, lucro e automação em uma única arquitetura.
- “1000x” significa **muito mais abrangente e integrado em escopo e operação**, não prometer superioridade objetiva de performance sobre outra plataforma.

### Benchmark funcional adotado
A referência oficial consultada em 27/09/2026 confirma a existência de gerenciamento de campanhas, seleção/gerenciamento de público, medição, planejamento, relatórios/análise, lances, gerenciamento de públicos, brand safety e faturamento, além de busca, filtros e criação. A estrutura de campanhas também varia por objetivos e tipos, incluindo Pesquisa, Performance Max, Geração de Demanda, Vídeo e Shopping. Essas referências serão usadas para enriquecer o desenho da PROMAX, preservando sua arquitetura própria. 


## 2026-09-28 — INSTRUÇÃO CONSOLIDADA DO DONO
A especificação integral fornecida na conversa em 2026-09-28 é a referência operacional desta reforma. Ela exige execução incremental B0→B1→B2→B3→B4→B5→B6, auditoria real das 210 seções do Master Blueprint e atualizações pós-blueprint, classificação 🟢/🟡/🔴 com evidência, honestidade de dados, pt-BR/i18n, espaços próprios, componentes vivos, integrações transparentes e fechamento por bloco antes de avançar. A execução deve usar o estado real do repositório; nunca declarar funcionalidade apenas pela existência de rota, tela ou arquivo.

### Ordem imediata
1. Concluir B0 e seus gates.
2. Registrar em /PROGRESS.md o status real e o próximo passo.
3. Só então iniciar B1.
4. Não executar B2+ antecipadamente.
5. Após cada bloco, validar qualidade/CI disponível e atualizar /PROGRESS.md.

### Regras adicionais confirmadas
- Não alterar a decisão pendente sobre geradores de imagem até instrução explícita.
- Não inventar métricas, conexões OAuth, resultados de anúncios, pagamentos ou indexação.
- Ações financeiras/externas exigem confirmação do usuário.
- Componentes funcionais devem ser HTML/SVG/Canvas/WebGL/React Three Fiber conforme o caso, nunca imagem estática como substituto.
- Manter a identidade Cyber-Ninja V2 e acessibilidade/performance/reduced-motion.


## 17) C16 — PORTÃO FINAL DE PRODUÇÃO (2026-10-06)

C16 é o bloqueio final antes de qualquer lançamento público. `READY_TO_LAUNCH` só pode ser marcado quando todos os blocos C1–C16 e os 210 itens da Parte B estiverem 🟢 com evidência observável. Existência de código, rota, workflow ou checklist não é evidência suficiente.

- Gate automatizado: `.github/workflows/c16-production-gate.yml`.
- Backup diário criptografado: `.github/workflows/c16-database-backup.yml`; exige `SUPABASE_DB_URL` e `BACKUP_ENCRYPTION_KEY`; deve ter artifact observado, checksum verificado e restauração em banco isolado.
- Testes críticos: `tests/c16/release-gates.test.ts`; contratos locais não substituem E2E real.
- Performance budget: `scripts/c16-performance-budget.ts`; o limite do build não substitui RUM/LCP/INP em dispositivo real.
- Procedimentos: `docs/C16_PRODUCTION_RELEASE.md`.
- Cross-check: `docs/C16_FINAL_210_CHECKLIST.md`.
- Documentação de design/produto/assets: `docs/DESIGN_SYSTEM.md`, `docs/PRODUCT.md`, `docs/C16_DOCUMENTATION_INDEX.md`.
- Status, evidências e próximo passo exato: `PROGRESS.md`.

### Critérios de bloqueio obrigatórios
1. Qualquer bloco C1–C16 ou módulo dos 210 itens 🟡/🔴 bloqueia lançamento.
2. Backup não fica 🟢 até execução real e restauração de teste.
3. Deployment não fica 🟢 sem CI verde no commit candidato e smoke test do deployment.
4. Migrações destrutivas exigem backup e plano de contingência; migration já aplicada não deve ser reescrita para simular rollback.
5. Breaking changes da API exigem nova versão e aviso; V1 não pode ser quebrada silenciosamente.
6. Nenhuma métrica/conexão/provider pode ser marcada como real sem evidência da origem.

## 18) PREPARAÇÃO TÉCNICA OFFLINE — MIGRAÇÃO PARA `piyqajwbrhewxisgkzgg` (2026-11-30)
- **Escopo executado:** preparação 100% offline e somente leitura em `docs/migracao/pacote-piyqaj/` (documentação técnica, 10 scripts SQL aditivos/idempotentes por fase e 7 scripts de verificação somente leitura).
- **Estado verificado na origem (Lovable Cloud):** 131 tabelas `public` (41 com dados, 90 vazias, 131 RLS, 1.551 colunas) + 1 view `radar_globe_points` (`security_invoker=true`, 15 colunas — total 1.566 colunas), 4 enums, schema auxiliar `private` (5 funções), 72 funções `public`, 80 triggers `public` + 1 trigger `auth`, 269 políticas `public` + 4 `storage.objects`, 250 FKs (8 níveis topológicos, 0 ciclos; 10 FKs para `auth.users`), 287 índices, 357 CHECKs, 1 conta Auth e bucket privado `creator-media` (3 arquivos).
- **Estado preservado:** nenhuma migração SQL executada; nenhum dado inserido, atualizado ou removido; Auth, Storage, secrets, OAuth, endpoints, domínio e produção no Lovable Cloud permanecem intactos.
- **Status da migração:** **EM PREPARAÇÃO (não concluída)** — aguarda validação local de `database_export` / `Criador Mídia`, diagnóstico somente leitura no destino (`verificacao/07_relatorio_divergencias.sql`), backup prévio do destino e autorização explícita para cada fase.
