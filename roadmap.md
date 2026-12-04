# NINJA PROMAX — Roadmap

## Operação de Finalização Total — prompt-310, 04/12/2026
- [x] Central de pendências e ações do dono (`/pendencias`) com filtros e estado real.
- [x] Central GitHub de leitura (branches, PRs, Actions) no Centro de engenharia.
- [ ] Criar branch/PR pelo app — aguarda chave GitHub Nível 2 do dono.
- [ ] Cliente Graphify (OAuth/PKCE + MCP Streamable HTTP) — aguarda conta do dono no Graphify.
- [ ] Learning Hub e orquestração multiagente (tabelas novas).
- [ ] Inventário de PRs com decisão por PR (manter/atualizar/encerrar), sem merge.
- [ ] Avisos de segurança/desempenho do banco: proposta por política com testes, aplicar só com aprovação.

## Developer Ecosystem — prompt-309, 04/12/2026
- [x] Fase 1 — Inventário (`docs/auditoria-309/FASE1_INVENTARIO.md`): Cérebro, MCP próprio, registro de provedores, diagnóstico reaproveitados.
- [x] Fase 2 — Arquitetura e regras de estado (`docs/auditoria-309/FASE2_ARQUITETURA.md`).
- [x] Fase 3 — Central `/dev-ecosistema` no menu: 10 módulos com VERDE/AMARELO/VERMELHO/CINZA, agentes, papéis, MCP e fluxo antes/depois.
- [ ] Fase 4 — Graphify: aguarda conta do dono e token oficial para uso pelo servidor.
- [ ] Fase 5 — GitHub (branches, PR #19, Actions) e investigação dos avisos do banco de 03/12 — sem corrigir sem autorização.
- [ ] Fase 6 — Codex e Claude Code: aguarda escolha de chave oficial ou ponte local.
- [ ] Fase 7 — VS Code e MCP de terceiros.
- [ ] Fase 8 — Learning Hub (tabelas novas; materiais com origem e licença).
- [ ] Fase 9 — Sistema multiagente com registro de tarefas.
- [ ] Fase 10 — Testes, segurança e otimização.

## Inteligência comercial unificada — prompt-307, 03/12/2026
- [x] Fase 1 — Auditoria e mapa atual (`docs/auditoria-307/FASE1_MAPA_OFERTAS.md`).
- [x] Fase 2 — Ofertas reorganizada: Central de ofertas, Sazonalidade, Ninja Produtora, Minhas ofertas e Trip Angle no mesmo espaço; Visão Geral sem essas abas.
- [x] Fase 3 — Atualizar oportunidades (manual + automático opcional), Ver outras oportunidades sem repetir, selos de frescor, fontes que responderam e junção do mesmo produto visto por várias fontes.
- [ ] Fase 4 — Modelar oferta com Ninja AI e preencher campo a campo.
- [ ] Fase 5 — Biblioteca de ganchos por categoria (A–F) e estruturas de copy justificadas.
- [ ] Fase 6 — Entregáveis e bônus com status de produção.
- [x] Fase 7 — Biblioteca de 43 fichas (20 validados + 23 estratégicas HIPÓTESE) com os 40 nomes recebidos pesquisáveis (23 fichas, 8 aliases, 4 variações, 5 marcadores); aprovado pelo dono em 03/12/2026 (prompt-308). Fichas novas também no gerador de prompt; o ranking automático continua só nos 20 validados.
- [ ] Fase 8 — Prompts de vídeo e variações por ângulo/testes A/B.
- [ ] Fase 9 — Classificador de 16 tipos de produto e página por categoria.
- [ ] Fase 10 — Pontos de entrada únicos (Radar, Biblioteca, Visão Geral, Criativos, Página).
- [ ] Fase 11 — Regressão e documentação final.

## Operação Evolução Total — prompt-293, 01/12/2026
- [x] Bloco 1 — Ninja Produtora: catálogo híbrido 520+ oportunidades (OBSERVADO / HIPÓTESE / SUGESTÃO DE CRIAÇÃO) com paginação e deduplicação, filtros avançados + 9 filtros rápidos + presets locais, biblioteca de 16 ganchos + gerador original, ranking explicável TOP 5, avaliação automática de oferta/entregável e 12 estruturas de criativos de 6 etapas; sem migration, sem alterar produção nem publicar.
- [x] Bloco 2 + Integração Elite Exa AI — registro universal ampliado com `exa_ai`, adaptador oficial de servidor (`api.exa.ai/search` e `/contents`, `EXA_API_KEY`, cache 15 min, deduplicação, timeout 15s, teto 30/h, sanitização/prompt-injection), fallback automático por categoria, Painel de Controle em `/integrations`, pesquisa + TOP 5 explicável na Produtora e Radar, e contexto sob demanda na Ninja AI; status real `VERMELHO · AGUARDANDO CONFIGURAÇÃO DA FONTE` até configurar `EXA_API_KEY`.
- [x] Bloco 3 — Globo e Radar: comparação ganha Índice de demanda e Melhor oportunidade do Radar de Mercado (ESTIMADO, fonte e critérios), destaque "Lidera" só com 2+ números reais sem empate, países no endereço (`?paises=`), "Ver no globo" por coluna; painel do país lista as 3 melhores oportunidades com selo; 131 testes do Radar + navegador autenticado 1280/390 sem erros nem rolagem lateral. Globo 3D, fallback WebGL e camadas já existiam e foram preservados.
- [x] Bloco 4 — Distribuição gratuita: modo por canal (assistido com compositor oficial / manual; automático oficial segue planejado até haver OAuth aprovado), playbook e limite de caracteres por canal, rascunhos multicanal com link rastreado, calendário mensal (`?vista=calendario&mes=`) e painel de rastreio OBSERVADO; nada é publicado sozinho. 17 testes + navegador autenticado 1280/390 sem erros nem rolagem lateral.
- [x] Bloco 5 — Conectores Google Ads e Meta Ads: motor puro `ads-cross-intelligence.ts` e painel `CrossChannelAdsPanel` em `/campaigns` com status OAuth real (`/api/integrations/readiness` e `/connections`), comparação OBSERVADA Google × Meta e sincronização; contas reais aguardam autorização OAuth do dono em `/conexoes`.
- [x] Bloco 6 — Reforma visual e animação ninja 3D sob demanda: política `visual-performance-policy.ts`, preferência `scene3dOnDemand` (inicia leve), botão Ativar/Pausar cena 3D em Aparência/Efeitos e pausa automática em `prefers-reduced-motion`, aba oculta e canvas operacional.
- [x] Bloco 7 — Novas capacidades: suíte interativa em `/capacidades` (`advanced-capabilities.ts` + `AdvancedCapabilitiesLab`) com Offer Lab, Creative Intelligence, Profit Simulator, Campaign Guard, Source Health e Learning Loop, com selos ESTIMADO/MANUAL/status real.
- [x] Bloco 8 — Auditoria final, testes e matriz de conclusão em `docs/MATRIZ_CONCLUSAO_EVOLUCAO_TOTAL.md`; build OK, testes dirigidos passando e telas autenticadas 1280/390 conferidas (dependências externas do dono listadas).

## Expansão estrutural — prompt-290, 01/12/2026
- [x] Etapa inicial: inspeção dirigida e NINJA TURBO compacto beta com estações, responsabilidades e atividade real; 1.269 testes + navegação autenticada desktop/mobile; documentação de limites. Não certifica auditoria integral nem agentes executores.
- [ ] Reforma 3D por seção e escritório navegável: depende de etapas posteriores, modelo licenciado e referência visual (terceira imagem não anexada neste pedido); medir em aparelho físico.
- [ ] Orquestração durável de agentes/workflows: exige desenho incremental, revisão de permissões e autorização específica antes de persistência/execução operacional.
- [ ] Evergreen, Canva e produção multiformato: ampliar módulos existentes em etapas; recursos externos dependem de API, autorização e custo comprovados.
- [ ] Multiprovedor e migração: preservar adapters atuais; novas conexões e virada dependem de credenciais oficiais, backup validado e catálogo do destino.

## Continuidade — prompt-289, 01/12/2026
- [x] Corrigir adaptadores Google existentes reutilizando OAuth cifrado, autorização por projeto/provedor, propriedades reais e paginação; gateway atual preservado.
- [x] Revisar sete crons e worker legado; corrigir GET/POST e autenticação do worker, limite de 2 itens; nenhum job ativo alterado.
- [x] Executar 68 testes direcionados, suíte global (1.263), lint global e dirigido e telas autenticadas; registrar evidências sem certificar operação externa.
- [ ] Qualidade global: lint retornou 81 erros e 73 avisos em código legado; correção transversal precisa de rodada própria, sem silenciar regras.
- [ ] Crons: recuperação de itens presos, timeout de publicação e idempotência externa durável precisam de revisão adicional antes de certificar entrega.
- [ ] Migração: bloqueada por inventário atual do destino e backup restaurável validado; nenhuma virada autorizada.
- [ ] Webflow/Klaviyo/Canva e fontes externas: dependem de configuração oficial e PRs antigos acessíveis; não duplicar migration 0068 aplicada.
- [ ] Validar consultas Google e fluxos comerciais reais: dependem de contas/propriedades autorizadas e dados reais, sem gastos/publicação.

## Renovação OAuth segura — prompt-288, 01/12/2026
- [x] Lease atômica, timeout, classificação de falhas e retomada pelo agendador na `main`; testes A–L com banco simulado.
- [x] Aplicado no banco (`drizzle/migrations/0068_oauth_refresh_atomic_lease.sql`) com autorização do dono e validado no PostgreSQL real (transação revertida, 0 dados alterados) + 23/23 testes.
- [ ] PRs #8/#12/#14 e Issue #13: repositório privado, branches não sincronizam aqui; revisar quando estiverem na `main` ou acessíveis.
- [ ] Saída do Lovable Cloud: continua bloqueada por backup restaurável validado, inventário do destino e autorização de virada.

## Auditoria de independência — prompt-287, 30/11/2026
- [x] Mapear dependências, funções, ambiente e infraestrutura sem alterações operacionais; relatório e inventários em docs/auditoria-287.
- [x] Conferir HTML público externo somente leitura e 56 testes offline; entregar matriz/plano sem certificar Auth/dados externos.
- [ ] Comprovar operação externa integral: bloqueada por catálogo/acesso autorizado ao destino, backup restaurável e autorização para ambiente, adapters, credenciais, jobs e testes reais; nenhuma virada autorizada.

## Central de Autorizações — prompt-286, 30/11/2026
- [x] Reutilizar Fontes e Saúde com estados comprováveis, histórico sem números inventados e orientação oficial de autorização do Reddit.
- [x] Testar regras e navegação autenticada em computador/celular; documentar implementação e bloqueios do proprietário sem alterar conexões ou produção.
- [ ] Aprovação comercial Reddit e OAuth GA4: dependem do proprietário/provedores; nenhuma conexão nova autorizada neste pedido.

## Migração — plano aprovado para `piyqajwbrhewxisgkzgg`, 29/11/2026 00:05 UTC
- [x] Plano único aprovado pelo dono (29/11/2026): migrar diretamente para `piyqajwbrhewxisgkzgg`, sem criar projeto novo nem mexer na produção. Guia em `docs/migracao/PLANO_MIGRACAO_PIYQAJ.md`.
- [x] Origem reconferida somente leitura: 131 tabelas (41 com dados, 90 vazias, 131 RLS), 72 funções, 80 triggers, 269 políticas, 1 conta Auth; Storage tem 1 bucket do app (`creator-media`, privado, 3 arquivos, 4 políticas) e 1 bucket só do export (`database_export_27_11_26`, não migrar).
- [x] Script `docs/migracao/raio-x-destino.sql` (100% SELECT, sem dados pessoais) criado e testado na origem; substitui o conector externo do Supabase, que não pode ser ligado enquanto o Lovable Cloud está ativo.
- [ ] Etapa 1: conferir `happy-little-helper-014_261127.backup` em Downloads (aguarda Max colar a saída do `confer-backup.ps1`/`.sh`).
- [ ] Etapa 2: Raio-X do destino `piyqajwbrhewxisgkzgg` (aguarda Max rodar `raio-x-destino.sql` no SQL Editor e colar o JSON `raio_x`).
- [ ] Etapas 3–9: backup do destino, completar estrutura aditiva, importar dados, enviar 3 arquivos do `creator-media`, reconfigurar secrets/OAuth/6 crons, validar prévia e virada com autorização final.

## Migração — histórico (substituído), 28/11/2026 23:25 UTC
- [x] Verificador do `.backup` entregue pronto para o computador do dono: `confer-backup.ps1` (Windows), `confer-backup.sh` (Mac/Linux), `origem-tabelas.txt` e o guia `COMO_CONFERIR_BACKUP.md`; somente leitura, sem rede.
- [x] Verificador testado de ponta a ponta neste ambiente contra um archive real do schema public: 131 tabelas, 269 políticas, 250 FK, 131 RLS, 112 índices, 80 triggers, 72 funções; 131/131 na comparação, 0 faltando, 0 extras, saída idêntica no PowerShell 7.6.5 e no bash.
- [x] Roteiro anterior (`docs/migracao/GUIA_NOVO_PROJETO_E_RESTORE.md`) marcado como substituído pelo plano direto para `piyqajwbrhewxisgkzgg`.

## Operação Ninja — arquivos e continuidade, 27/11/2026 03:46 UTC
- [x] Verificar uploads e conexões disponíveis; os dois arquivos anunciados não aparecem, acesso de leitura ao destino não demonstrado.
- [x] Reutilizar auditoria sem repetir origem; preparar relatório de inspeção, comparação, integrações, custos, execução e testes.
- [ ] Inspecionar database_export e Criador Mídia: bloqueado por disponibilização privada dos arquivos.
- [ ] Comparar destino: bloqueado por acesso seguro de leitura ou inventário sanitizado atual.
- [ ] Restauração e testes isolados: dependem de projeto separado, compatibilidade e nova autorização; nenhuma alteração de produção autorizada.

## Operação Elite — preparação da migração, 27/11/2026
- [x] Esclarecer captura versus export, listar cinco relatórios e os 30 resultados nominais sem repetir auditoria.
- [x] Preparar roteiro operacional e manifesto de prontidão sem comandos destrutivos.
- [ ] Comparar destino: aguarda acesso seguro de leitura ou inventário sanitizado.
- [ ] Ambiente isolado ainda não existe (resposta do dono às 03:32 UTC); criação aguarda escolha/acesso do dono e aprovação de eventual custo.
- [ ] Inspecionar export e restaurar: aguarda arquivo privado, projeto isolado e autorização específica.

## Operação Elite — 27/11/2026, fase A somente leitura
- [x] Auditar origem acessível, destinos publicados, configurações, dependências e tarefas; destino privado permanece não verificado.
- [x] Documentar exportação oficial, recuperação, comparativo, Firebase e custos nos cinco relatórios solicitados, sem executar transferência.
- [x] Preparar ferramenta local de comparação/portão de qualidade com testes, sem alterar endpoints; última rodada: 30 testes selecionados passaram.
- [ ] Inventário ao vivo do destino e backup restaurado dependem de acesso autorizado e exportação do proprietário.
- [ ] Staging, Firebase real, transferência e cutover ficam para fases posteriores, com aprovação e backup.

## Pedido prompt-262 — conferir antes de Max testar
- [x] App.tsx/comando informado ausentes; seis testes preventivos passaram, sem criar global fictícia.
- [x] Conferir sete telas autenticadas em computador/celular: 14 vistas sem erros JS, redirecionamento ao login ou rolagem horizontal.
- [x] Suíte geral encontrou evidência ausente de creator/ai-factory; registrada com três tabelas existentes e regressão de leitura incompleta. Depois: 1.159 testes passaram, build OK e entrada relida no diagnóstico autenticado.
- [ ] Validação física de voz/Android e desempenho aguarda aparelho de Max; conexões/compra Stripe aguardam autorização/contas; vídeo por IA aguarda provedor gratuito. Não declarar 100%.

## Pedido prompt-228 — erro e referências complementares
- [x] Reconferência transversal: 1.012 arquivos executáveis/SQL lidos individualmente, zero comandos fictícios, seis testes preventivos passando; inventário docs/ATTACHED_228_SWEEP.tsv. Nenhuma correção adicional necessária, registros e permissões preservados.
- [x] Erro ausente no __root real; suíte inteira passou. Corrigidos salto de rotação, qualidade desatualizada após resize, contexto decorativo concorrente e desenho fora da tela.
- [x] Chromium autenticado: digitar/limpar, resize sem reload, perda de contexto/fallback, História→denso, reduced-motion; capturas e evidências em docs/BUGS_228.md. Referências analisadas, não inseridas como fundos.
- [ ] Auditoria exaustiva de todos os fluxos/dados externos e desempenho físico não comprovados; dependem de contas/autorização e aparelho, sem declarar todos os bugs eliminados.

## Pedido prompt-227 — Shadow Core (somente visual)
- [x] Reutilizar Three.js atual: núcleo mecânico, partículas, energia e visor Phantom abstrato; nenhuma reforma estrutural ou alteração de dados.
- [x] Integrar ambiente/chat e Visão Geral com prioridade aos canvases operacionais; otimização móvel, scroll, pausa e descarte.
- [x] Chromium autenticado desktop/celular: WebGL, movimento, scroll, digitação/histórico, fallback, 14 testes; evidências em PROGRESS.md.
- [ ] Desempenho/áudio físicos dependem do aparelho. Phantom articulado, volumetria física e ambientes completos por módulo não fazem parte da conclusão desta primeira criação; requerem modelo original/licenciado, não fornecido.

## Pedido prompt-226 — concluir com evidência
- [x] Conferir erro informado: App.tsx inexistente e executeAttachedConfig ausente do aplicativo; não criar global fictício.
- [x] Conferência transversal adicional: 1.010 arquivos executáveis/SQL lidos, zero violações e seis testes preventivos passando; tarefas/banco ao vivo não executados, registros preservados.
- [x] Leitura local de PDF textual e DOCX no chat: avisos parciais, arquivo sem texto rejeitado, envio aguarda leitura e cancelamento invalida resultados; 1.100 testes + conversa autenticada com resposta relida. Relatório docs/CONCLUSAO_226.md.
- [ ] Conclusão integral bloqueada por contas/autorização oficiais, compra Stripe, Android/voz física e fluxos ainda não implementados; preservar pendências anteriores, sem declarar 100%.

## Pedido prompt-225 — Immersive Command Experience
- [x] Inventário de rotas/abas + 164 vistas autenticadas; dinâmica sem ID e subetapas não exercitadas explicitadas em docs/IMMERSIVE_225_AUDITORIA.md.
- [x] Aplicar reforma transversal aos controles/painéis e ambientes existentes, preservando cores, fontes, dados, integrações, entrada aprovada e precisão dos editores.
- [x] Conferir telas internas em computador/celular, movimento reduzido e testes; atualizar progresso e decisões sem declarar fases não verificadas como concluídas.
- [ ] Cenas 3D específicas, logo/mascote, integrações e revisão de cada etapa: acompanhar cobertura real na auditoria; desempenho físico depende do aparelho.

## Pedido prompt-224 — parceiro PROMAX
- [x] Reformular conversa geral, contexto e ações; preservar fatos e ponte gratuita, sem exigir vendas/campanhas.
- [x] Compartilhar histórico visível entre chat e mascote e corrigir seleção/preferências de voz; Chromium real confirmou continuidade/lembrança e ajustes persistidos.
- [x] 43 testes e conversa autenticada (geral, negócio externo, TXT, imagem, link não lido); relatório docs/PROMAX_PARCEIRO_224.md classifica entrega como parcial.
- [ ] Voz audível/Android real depende do aparelho; TTS neural gratuito depende de provedor com voz/acesso/custo comprovados. Leitura de links depende de API oficial autorizada, nunca scraping. Memória durável segue planejada; anexos PDF textual/DOCX concluídos no prompt-226, não a Fábrica PDF profissional.

## Pedido prompt-223 — conferência para publicar e animação inicial
- [x] Conferir o erro Attached: símbolo ausente; testes preventivos passaram. Suíte completa identificou três abas sem evidência no diagnóstico, corrigidas com referências existentes.
- [x] História 3D inicia sem clique e progride automaticamente, cores ciano/rosa/amarelo/prata por tokens; controles de efeitos preservados.
- [x] Chromium autenticado: progresso automático, pular/reabrir/rolagem, 390 px sem overflow/erros; movimento reduzido mantém denso. Publicação não executada; limites em PROGRESS.md.

## Pedido prompt-222 — efeitos e ajuste rápido
- [x] Compartilhar Máxima/Otimizada/Desligada e intensidade entre entrada, barra superior e Aparência; /auth confirmou troca CSS/WebGL, intensidade persistida, fundo desligado, sem erro/overflow a 390 px.
- [ ] Novas cenas individuais e conclusão D3–D8 exigem revisão tela a tela; esta etapa preserva as cenas/emblemas existentes, não encerra os lotes.
- [ ] Validar desempenho em aparelho físico (depende do aparelho de Max); não declarar D3–D8 completos.

## D8 (briefing em docs/briefings/D8_ONDA3.md)
- [x] Lote A — Ninja AI (ver PROGRESS.md)
- [ ] Lote B — Sistema e Configurações (aguarda ok do Max)
- [ ] Lote C — Menu, celular e passada final (aguarda Lote B)

## Escolha do Max 17/11/2026 — concluir D7 antes de D8
- [x] Estabilizar LEDs clicáveis no Lote A e aplicar estados D3 em Fontes e saúde; seis vistas verificadas com animações ativas, 16 testes, globo intacto, nenhuma coleta executada.
- [x] Camada visual da gaveta: estilo global rebaixava janelas fixas; excluídas da regra, captura confirmou painel em 527–800 px, posição fixed, camada 50. Evidências restantes do D7 continuam abaixo.
- D8 adiado por escolha do Max. Conexões oficiais e aparelho físico continuam dependências externas, não conclusão automática.

## Reconferência transversal 17/11/2026 — TS2339 Attached
- [x] Relidos 996 arquivos executáveis/SQL, incluindo telas, controles, tarefas, rotinas compartilhadas e definições de banco: zero ocorrências; seis testes preventivos passaram. Inventário por arquivo em docs/TS2339_ATTACHED_RECHECK.md. Nenhuma correção fora do Lote A nem alteração de dados.

## Pedido 17/11/2026 — D7 (prompt-212), somente Lote A
- [x] Primeira aplicação Radar/Biblioteca: inventário de cinco vistas, componentes D3 existentes, controles preservados; 25 testes, celular e contraste no tema aprovado.
- [ ] Completar evidências de seis estados, anúncios reais (aguardam autorização oficial), token vencido (não invalidar credencial do dono), FPS antes/depois e validação física do celular. Lotes B/C aguardam avaliação do Max; não publicado.

## Pedido 17/11/2026 — avançar (prompt-211)
- [x] D6: atualização nos quatro resumos, origem/data visíveis e fontes parciais da atividade sem falso estado vazio; 12 testes, quatro atualizações e biblioteca conferidos autenticados, sem erros JS ou overflow no celular.
- Recuperação após falha real externa, demais pendências D6 e conexões seguem abaixo; não publicado nem declarada conclusão global nesta etapa.

## Pedido 17/11/2026 — concluir pendências (prompt-210)
- [x] Varredura transversal TS2339: 993 arquivos executáveis/migrações lidos, cobertura em docs/TS2339_ATTACHED_SWEEP.md; seis testes preventivos passaram. Nenhum comando encontrado.
- [x] D6 Lote A: cartões de oportunidades e biblioteca, plano diário legível, validação autenticada desktop/celular e contraste no tema aprovado (zero violações axe).
- [ ] D6 Lote A completo: seis estados de todos os painéis, indicadores por fonte e diagnóstico real; dados preenchidos aguardam registros do dono. Lotes B/C não iniciados nesta rodada.
- [ ] Conclusão global: dependente dos itens abertos abaixo, autorizações externas e testes em aparelho físico; não declarar 100% sem evidência.

## Pedido 15/11/2026 — áudio Android/PWA (prompt-201)
- [x] Conferência transversal documentada: chats/mascote/diagnóstico, editor de arquivos, APIs, PWA e busca em cron/SQL; corrigidos conflitos de captura, cancelamento e silêncio. 20 testes passaram; controle hands-free reexecutado.
- [x] Auditoria e correções: bloqueio HTTP confirmado (microphone=()), captura compartilhada, fala e limpeza. 19 testes passaram.
- [x] Central autenticada: gravação WebM 65.018 bytes, transcrição HTTP 200, mensagem de voz e resposta IA HTTP 200; controles iniciar/silenciar/retomar/encerrar conferidos. Sem voz instalada no Chromium: saída audível não comprovada.
- [ ] Verificar Chrome Android/Motorola, instalação standalone e reinício — depende do aparelho físico do Max.


## Pedido 15/11/2026 — avançar (prompt-200)
- [x] Gerar sugestão textual de entregável pela ponte privada gratuita, com fonte/selo, revisão antes de adicionar e sem substituir peças existentes.
- [x] 13 testes e fluxo autenticado: Groq gerou sugestão, adicionada somente ao rascunho local; peças anteriores e oferta preservadas entre etapas. Desktop/celular inspecionados, sem overflow ou erros JS. Build OK.
- Limites: sugestão não é produto validado; IA ainda pode pressupor recursos ausentes (ex.: vídeo de apoio). Max precisa revisar o conteúdo. Não salvo nem publicado nesta rodada; PDF, imagens e conclusão integral permanecem planejados.

## Pedido 15/11/2026 — Ninja Produtora integrada (prompt-199)
- [x] Melhorar a apresentação das cinco etapas, com ações coloridas e ícones.
- [x] Gerar/retomar oferta da ideia escolhida e manter oferta, entregável, criativos e página dentro da mesma sessão; rascunhos permanecem montados.
- [x] Sequência autenticada: Gerar oferta retomou a oferta existente; etapas 2–5 releram a mesma oferta, sem sair da Produtora. Computador/celular sem erros JS ou rolagem horizontal; 15 testes e build OK.
- Limites: geração de oferta nova e kit sugerido ainda não exercitados em dados reais nesta rodada; sugestão é rascunho baseado no texto, não produção completa por IA. Nada publicado.

## Pedido 15/11/2026 — agente de páginas pelo PROMAX (prompt-188)
- [x] Auditoria antes de código: chat, motor, IA, Creator, tabelas e políticas atuais; 25 testes existentes passaram. Relatório em docs/PROMAX_PAGINAS_E0.md.
- [x] Primeira entrega: criação/edição pelo chat, versões e prévia privada verificadas com Max; Groq respondeu, rascunho privado sem oferta real, versão 2 relida na prévia desktop/celular. 32 testes passaram; build OK.
- [ ] Completar geração profissional de copy/seções, seleção contextual mais ampla e edição natural avançada; implementação atual usa conteúdo explicitamente fornecido e IA escolhe composição.
- [ ] Publicação consentida e projeção pública implementadas, mas não verificadas no endereço publicado: depende de publicar atualização do aplicativo e página comercial real com direitos/condições/checkout comprovados.
- [ ] Confirmar duplicação, autorização permanente/revogação, limite diário, concorrência e fallback de rede end-to-end; mecanismos presentes, testes reais pendentes. Imagens gratuitas e integração ampliada ainda não implementadas.

## Pedido 15/11/2026 — forma correta de conectar cada serviço (prompt-187)
- [x] Reformar orientação e ações em todos os cartões, distinguindo conexão Lovable, login, chave segura, webhook, aprovação e serviço ainda não construído; autorizações existentes preservadas.
- [x] 34 testes e central autenticada conferidos: Meta/TikTok/catálogo; celular sem rolagem horizontal, zero erros JS; build OK.
- [ ] Concluir fluxos indisponíveis e conferir oficialmente cada serviço; consentimento e renovação real aguardam configuração/autorização do Max. Esta rodada conclui a orientação, não todas as integrações.

## Pedido 15/11/2026 — "se faltar mais pode ir finalizando" (prompt-186)
- [x] Orçamento e teto deixou de ser demonstração: tetos reais por campanha, salvos pelo servidor; 7 testes novos e suíte completa (959) passando; tela vista logada (sem campanhas no projeto). Salvar um teto de verdade não foi testado por não haver campanha real.

## A18 — Central de conexões (15/11/2026, prompt-185)
- [x] E0: diagnóstico em docs/A18_CONEXOES_E0.md; Meta sem preparo, prontidão HTTP 200, 27 testes e tela autenticada conferidos. Cobertura parcial; renovação/autorizações reais não verificadas. Parada nesta etapa.
- [ ] E1–E8: planejado; preservar conexões atuais, comprovar renovação e autorizações reais antes de declarar pronto. Preparo e autorização das contas dependem do Max.

## Pedido 15/11/2026 — conexões simplificadas (prompt-184)
- [x] Apresentação simplificada e 21 testes; tela autenticada e detalhes conferidos em desktop/celular.
- [ ] Confirmar login externo e retorno real — bloqueado por prontidão que não concluiu na observação; nenhum login elegível disponível.
- [ ] Login automático para serviços ainda sem fluxo — depende de suporte oficial e configuração/autorização do dono.

## Pedido 15/11/2026 — link publicado não abre (prompt-183)
- [x] Endereço oficial confirmado; página pública HTTP 200 sem erro JavaScript e /auth abrindo no celular sem rolagem horizontal. Não reproduzida indisponibilidade; login não testado nesta rodada.

## A15 — Fábrica de PDF (12/11/2026, prompt-181)
- [x] E0: auditoria documentada em docs/A15_PDF_E0.md, 21 testes e PDF local inspecionado; permissão/cota Cloudflare e fluxo autenticado não verificados. Parada nesta etapa.
- [x] Sumário clicável + marcadores (prompt-246) e fontes Noto embutidas com acentos (prompt-248); testados em PDF de exemplo, não dentro da tela da Fábrica.
- [ ] E1–E8 restantes: planejado após E0 — JSON validado, design, ilustrações, renderização, qualidade, versão interativa, kit e testes.

## Pedido 12/11/2026 — Drive de Pobre na Fábrica
- [x] Adicionar acesso ao site na fonte existente, mantendo coleta bloqueada e direitos desconhecidos; verificado com login em desktop/celular. Conteúdo externo não verificado.

Fonte de verdade: MASTER BLUEPRINT (PDF) + Adendo de Revisão 2.

## Expansão pedida em 24/10/2026 (prompts + 10 imagens de referência) — fases A→H do próprio documento, uma por vez
- [x] Fase A/B — registro de módulos, estados e busca global (já existiam: navigation-registry + Ctrl+K)
- [x] Fase C.1 — Command Center: visão executiva por canal, gráfico multissérie, desempenho por canal, campanhas com receita atribuída e leitura executiva por regras (só dados observados)
- [x] Fase C.2 — Radar de Mercado 360°: mapa de calor por país em faixas, direção das ofertas com nota, próximas datas comerciais, ofertas com maior nota e última rodada do motor (só dados calculados); painéis decorativos e botões falsos removidos
- [x] Fase D — Ninja Income Discovery: /oportunidades-renda (Radar › Oportunidades de renda) com cadastro, filtros, situação, checklist antifraude de 9 perguntas e aprovação bloqueada pelo banco quando há risco
- [x] Fase E.1 — NINJA Profit: /finance (Vendas › Lucro e custos) com demonstrativo do período (filtro da barra superior), custos fixos cadastráveis e rateados por dia, avisos do que ficou de fora (demo, outra moeda, produto sem custo)
- [x] Fase E.2 — Afiliados: /afiliados (Vendas › Afiliados) com cadastro validado, situação do parceiro, link de divulgação (?ref= lido pelo checkout), carência contra reembolso, liberação das vencidas e registro de pagamento feito por fora
- [x] Quality Gate (§18 do documento de 24/10, prioridade P0) — /diagnostico (Segurança e Auditoria › Diagnóstico do sistema): estado de cada tela com registros lidos no projeto, último registro e teste automático; Automações fechada como Em breve (tabelas de automação não existem)
- [x] Fase A/B (complemento) — Central de capacidades: /capacidades (Visão Geral › Central de capacidades), 56 funções com estado derivado das evidências das telas, busca por frase em português e ligação com Ctrl+K. Ainda sem: laboratório de testes A/B, referências visuais das imagens
- [x] Fase C.2 (complemento) — Globo do Radar: filtros por faixa e fonte, nomes dos países em português, lista completa como alternativa acessível ao 3D, países sem posição no mapa listados (nunca escondidos), animação pausa fora da tela
## Pedido de 01/11/2026 — conexões manuais (Stripe e outras) ficam para o fim; agora terminar o que não depende da Maria e reforçar a IA
- [x] Stripe: publicado e aviso de vendas (teste) apontado em 14/11 — falta a compra de teste do Max em /checkout
- [x] Ninja AI › Diagnósticos (/diagnostico-ia): IA lê só fatos numerados do projeto e cita a fonte de cada conclusão
- [x] Ninja AI › Recomendações (/recomendacoes-ia): cartões por regras fixas sobre dados reais; APLICAR salva teto de gasto ou cria alerta, só após confirmação, reconferido no servidor e auditado. Alertas voltou a listar (colunas que faltavam no banco)
- [x] Ninja AI › Conversa (/conversa-ia): uma conversa por pessoa e projeto, salva na conta; IA usa só os fatos numerados dos últimos 30 dias e cita cada um; a antiga tela virou Ninja AI › Sala de controle

- [x] Telas de demonstração apontadas pelo diagnóstico: nenhuma restante (Orçamento e teto real em 15/11)
- [ ] Fase E.3 — próximo: SEO · E.4 Content Factory · E.5 Funnel Lab
- [ ] Fase F — Automações e integrações · Fase G — Aprendizagem/UX · Fase H — Validação final

## NINJA PRODUCT FACTORY (pedido de 04/11/2026, prompt-62) — auditar, reaproveitar, depois criar
- [x] Auditoria (o que existe × o que falta) em docs/PRODUCT_FACTORY.md
- [x] Investigação do Drive de Pobre (acesso, robots, termos, direitos) — coleta automática bloqueada
- [x] Banco: candidatos, evidências de direitos, análises, produtos, versões, lançamentos, histórico de pesquisas (RLS por projeto)
- [x] Regras puras: direitos, decisão comercial, portão de lançamento, prontidão do PDF
- [x] Tela /fabrica (Caçador, Candidatos e direitos, Criar e lançar) com estados reais
- [x] PDF Intelligence: plano → capítulos (IA) → revisão → PDF exportado igual à prévia
- [x] Ligações: Radar/Google Ads/Search Console → análise; Viabilidade → margem; Vendas → produto; Campanhas → rascunho
- [x] Testes + PROGRESS.md + registro de módulos
- [ ] Ler PDFs enviados pela pessoa como referência (não iniciado)
- [ ] Exportar EPUB/DOCX (não iniciado)

## Missão Central (pedido de 24/10/2026: "tudo por completo, uma área de cada vez até 100%")
Ordem por impacto e dependência; cada área só avança quando a anterior estiver testada.
- [x] M1 Avaliar — Calculadora de margem (§12.2), Portão de Viabilidade/ROI Gate (§21) e Checklist de Validação de Produto (§9) com registro salvo por projeto (/viabilidade)
- [ ] M2 Radar — próximo: comparador de oportunidades (§8.6), calendário comercial (§8.7), fila de oportunidades (§33.1)
- [ ] M3 Ofertas — Ninja Offer Builder (§12) com verificação de alegações
- [ ] M4 Campanhas — assistente "Criar campanha" + travas de orçamento no servidor (§3.3, §13)
- [ ] M5 Vendas/CRM — Clientes (CRM), assinaturas, afiliados, conectores externos (§16, §17)
- [ ] M6 Ninja AI — diagnósticos e recomendações executáveis com confirmação (§19, §20)
- [ ] M7 Custos e independência — inventário de custos, modo econômico, exportação de dados (§24, §35)
- [ ] M8 Ajuda, acessibilidade e idiomas (§30–§32)

## Lacunas do Master Blueprint (análise de 02/11/2026 — docs/LACUNAS_BLUEPRINT_2026-11-02.md)
- [x] CRM / Clientes + Funil por etapas (D1) — 02/11/2026
- [x] Automações com aprovação humana (02/11) + Funis montados por você + Experimentos A/B — falta envio real de mensagens (depende de domínio de e-mail/WhatsApp)
- [ ] Aba Assinaturas
- [x] Chaves de API (02/11) — webhooks de saída ainda faltam
- [x] Convites e papéis (02/11)
- [x] Auditoria geral e alertas de fraude (02/11)
- [x] Fila de publicação dos seus canais + Mensagens do CRM (02/11) — falta custo detectado/resumo diário do Distribution Radar
- [ ] Telas ilustrativas: Orçamento e teto, Demanda/Palavras-chave
- [x] Criar campanha (rascunho + previsão; envio depende de conta de anúncios) — 02/11
- [ ] País do comprador no checkout; relatório financeiro para contador; exportação de dados
- [x] Ajuda, Contas conectadas, Registros de sincronização, Configurações → Segurança — 02/11/2026
- [ ] Pedido 02/11 (madrugada): desbloquear todo "Em breve" (vendas/pagamento por último) e informar a porcentagem a cada entrega
- [ ] Billing da plataforma (planos/limites), dashboard personalizável
- [x] Meus sites (verificação real; Search Console depende da conta Google) — 02/11
- [ ] Bloqueado pela usuária: publicar, Conectar Google, Meta/Google Ads, Stripe webhook + compra teste, Mercado Pago, domínio de e-mail

## Feito
- [x] Banco de dados (Lovable Cloud) com organizações, workspaces, projetos, papéis
- [x] Tabelas de negócio: produtos, campanhas, clientes, pedidos, eventos, integrações, alertas (RLS)
- [x] Login/cadastro por e-mail e Google
- [x] Landing page pública + Central de Comando protegida
- [x] Seis artes complementares do blueprint aplicadas aos módulos correspondentes

## Operação Geral (docs/OPERACAO_GERAL_B1_B13.md) — um bloco por vez
- [x] B1 Menu por espaços, registro live/beta/em breve com página explicativa, barra superior, modo celular/computador
- [ ] B2 Paleta interna (preto + acento vermelho) e contraste — próximo
- [x] B3 Biblioteca de Anúncios funcionando (busca automática aguarda autorização da Meta)
- [ ] B4 Motor de efeitos (LED, fumaça com rodízio, faíscas, som)
- [ ] B5 Visão Geral densa com painéis reais (unificar filtro de período)
- [ ] B6 Migrações: CRM → chaves de API → alertas de fraude
- [ ] B7 Radar e Globo · B8 Campanhas + Publicação gratuita · B9 Ninja AI + Editor
- [ ] B10 Configurações + assistente · B11 Conectores de venda externa · B12 Funções novas (EM BREVE) · B13 Ninja Pay
- [ ] Otimização de performance contínua em cada bloco (B1: pré-carregamento de telas, cache de consultas, pausa de animação com aba oculta)

## Em andamento
- [ ] Banco de dados incompleto: tabelas de CRM (crm_leads, crm_automation_workflows, contact_interactions, leads/automação), chaves de API (ninja_api_keys), antifraude/auditoria (ninja_fraud_alerts, ninja_security_audit), payment_provider_setups e infraestrutura C12 não existem no banco — aguarda aprovação para reconciliar
- [ ] Navegação real do app (sair, contexto de organização/projeto)
- [ ] CRUD real: produtos, campanhas, pedidos, integrações

## Próximo
- [x] Origem das vendas (/origem-vendas): vendas por fonte, campanha, conjunto, anúncio e termo; investimento/ROAS/resultado por campanha com gastos do período; gerador de link com UTM (Meta e Google)
- [ ] NINJA TRACK: endpoint público de eventos, UTMs, visitor/session
- [ ] NINJA ATTRIBUTION: modelos first/last/linear/position/time decay
- [ ] NINJA PROFIT + relatórios
- [ ] Módulo 48 — NINJA PAY GLOBAL: detecção de país, tabela payment_routing_rules, adapters Mercado Pago/Stripe, preço em moeda local, fallback manual
- [ ] Módulo 47 — NINJA CREATOR STUDIO: editor de imagem/vídeo, page builder, widget de prova social (só a partir de pedidos reais)
- [ ] Módulo 49 — NINJA AI STRATEGIST: assistente com contexto do produto e das métricas reais, diretriz de honestidade obrigatória
- [x] C17 — Motor de inteligência global (nota de oportunidade, índice por país, rodada horária)
- [ ] Conectar Search Console / Keyword Planner / YouTube / Reddit / Trends ao motor (aguarda credenciais)
- [ ] Automação, CRM, membros, afiliados, antifraude, API/webhooks
- [x] Radar: fonte global de buscas do Google sem documentos — Google Trends 'Em alta agora' (02/11)
- [x] Radar: volume de busca por produto via Planejador do Google Ads (conexão da Lovable, 20 países, semanal) (02/11)
- [x] Pesquisa de demanda real (/demand-finder) e previsão do Google nos rascunhos de campanha; Radar do Planejador em 38 países (02/11)
- [x] Search Console: painel de buscas em Meus sites + verificação guiada; site publicado verificado e sitemap enviado (02/11)

## Rodada 2026-11-04 (verificação total pós Google Ads + Analytics)
- [x] Webhook genérico + Kiwify + Hotmart (gerar URL, evento de teste, desativar, assinatura, duplicatas)
- [x] Página Testar conexões (/diagnostico/conexoes)
- [x] Google Analytics: cartão honesto (contagem de visitas configurada; leitura pendente)
- [ ] Avisos de venda (Kiwify/Hotmart) virarem pedidos em Vendas — próximo passo
- [ ] Ligar leitura de relatórios do Google Analytics — depende da dona escolher "Read analytics insights" na conexão
- [ ] Conferir telas logadas no navegador — depende de saber com qual conta entrar
- [ ] Meta, TikTok, Mercado Livre, Merchant Center, Telegram, e-mail — dependem de chaves/conexões da dona

## Master Expansion Elite V1 (prompt-64)
- [x] Parte 3 — Mascote PROMAX (arrastável, estados, dicas por espaço, liga com a conversa) + cor própria por espaço no menu
- [ ] Parte 4 — Globo 3D mais realista: A3 preparo feito (imagens, iso_num, fronteiras, hook); aguarda A3b (componente + troca visual + aceite)
- [ ] Parte 2 — Ninja AI multimodal (arquivos, projetos de conversa, memória, voz)
- [ ] Partes 5–16 — aguardam escolha de ordem pelo usuário

## A8 — Cérebro do Projeto: Ninja AI lendo o GitHub (pedido de 09/11/2026, prompt-119; repo maxlopes35000-coder/happy-little-helper-014, Nível 2, Groq + Cloudflare)
- [x] E0 auditoria só leitura
- [x] E1 conexão segura (teste real aguarda a chave do Max) (chave guardada cifrada, testar leitura, prova de recusa no Nível 1, validade, revogar, registro de uso)
- [x] E2 redação, exclusões, indexação incremental (busca por texto, sem vetores)
- [x] E3 ferramentas (respostas reais aguardam chaves Groq/Cloudflare), caixa "Plataforma (GitHub)", mascote; webhook = planejado
- [x] E4 CLAUDE.md/AGENTS.md + docs/cerebro/*
- [x] E5 testes + PROGRESS.md
- Planejado (não fazer): Nível 3 (Pull Request), provedor premium pago

## A9 — Saúde da plataforma (2026-11-10)
- [x] E0 auditoria, E2 auditoria do banco, cartões das fontes, painel, avisos sem repetição
- [ ] Formulário seguro + coletas Monitor/Sentry/Vercel/Railway/Cloudflare/Stripe restrita — aguarda as chaves do Max
- [ ] Auditoria agendada, resumo na Visão Geral, teto de gasto digitado

## Design por fileira (pedido 10/11/2026, prompt-136: "faça por fileira até concluir tudo")
- [x] 1. Visão Geral (/dashboard): textos pequenos legíveis, vermelho único #FF4D4D, símbolo "$" solto corrigido
- [ ] 2. Menu e navegação
- [ ] 3. Radar / globo 3D (A3b)
- [ ] 4. Chat da Ninja e mascote
- [ ] 5. Demais telas, uma por vez, na ordem do menu

## D2 — Interior denso e motivador (prompt-138)
- [x] F0 auditoria (docs/TEMAS_AUDITORIA.md)
- [x] F1 tokens semânticos como apelidos das cores atuais (sem mudança visual)
- [x] F2 decidido: sem tema turquesa; cores de briefings viram as da plataforma
- [x] F3 PainelComando e Metrica (números da Visão Geral) — Radar planejado
- [ ] F4 Hoje no comando · F5 Visão Geral densa · F6 testes

- [x] A19 Sazonalidade (núcleo) — restos planejados em PROGRESS.md
- [x] A20 Oferta (núcleo)
- [x] A21 Página da oferta (núcleo)
- [x] A22 Quiz e rastreio · [x] A23 Entregável (etapa 1) · [x] A24 Criativos (etapa 1) · A25 — aguardando

## Global Intelligence (prompt-238)
- [x] F0 auditoria do Globo
- [x] F1.1 movimento natural, zoom, foco, nuvens, "Ver no globo"
- [~] F1.2 feito: poder de compra e pessoas online (Banco Mundial). Concorrência/queda/baixa cobertura aguardam fonte oficial
- [~] F1.3 cartão do país com contexto e fonte feito; evidências de concorrência aguardam conexão
- [x] F1.4 comparação com moeda, idioma e fuso (cadastro, MANUAL); barreiras aguardam fonte oficial
- [ ] F2+ Opportunity Intelligence e demais fases
- [~] PROMAX AI Factory: F motores grátis e G integração feitas (18/11); C Image (grátis via Cloudflare, provada em 18/11) e D Studio feitas, E Video bloqueada (sem IA grátis de vídeo; créditos Lovable proibidos), F infra própria, G integração, H verificação (B Brain feita)

- [~] Migração/infra: verificador do arquivo de export pronto e testado (scripts/verify-dump.sh + docs/migracao/validacao-pos-restauracao.sql); falta o arquivo oficial (Max não encontra "Export data") e o projeto isolado de destino.
