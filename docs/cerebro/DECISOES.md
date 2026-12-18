# Decisões (datadas, mais nova no topo)

## 2026-12-04 — Developer Ecosystem (prompt-309)
- Central nova reaproveita Cérebro, MCP, registro de provedores e diagnóstico; nenhum serviço duplicado e nenhuma tabela nova nesta etapa.
- Estado VERDE só com código + teste + conexão verificada; chave presente ou MCP conectado em outro assistente nunca vira "conectado".
- Codex, Claude Code, VS Code e Graphify ficam "assistidos": rodam no computador/conta do dono; o app não os alcança sem ponte oficial autorizada.

## 2026-12-03 — Blocos 5 a 8 (Operação Evolução Total, prompt-300)
- Inteligência cruzada Google Ads × Meta Ads (`src/services/ads-cross-intelligence.ts`) só compara registros `OBSERVADO`, não elege líder em empate e exibe `AGUARDANDO CONEXÃO` com requisitos reais quando faltam contas OAuth.
- Cena Ninja 3D (`src/services/visual-performance-policy.ts` + `scene3dOnDemand`) inicia leve por padrão na sessão, só carrega WebGL sob demanda ou quando o usuário desativa o modo sob demanda, e respeita obrigatoriamente `prefers-reduced-motion`, aba oculta e canvas operacional visível.
- As 6 novas capacidades (`Offer Lab`, `Creative Intelligence`, `Profit Simulator`, `Campaign Guard`, `Source Health`, `Learning Loop`) ficam centralizadas em `/capacidades` sobre funções puras testadas (`src/services/advanced-capabilities.ts`), sempre separando simulações (`ESTIMADO`) de leituras reais do projeto.

## 2026-12-01 — Bloco 3 (Globo e Radar) (prompt-295)
- Comparação de países passa a ler o Radar de Mercado pré-calculado (geo_demand_index / opportunity_scores) como ESTIMADO, sem recalcular no navegador; ausência de leitura = AGUARDANDO CONEXÃO, leitura sem linha = INDISPONÍVEL, nunca zero.
- "Lidera" só quando 2+ países têm número real e o maior é único; ofertas próprias e tamanho de lista de vídeos não entram — não é recomendação de compra.
- Países comparados ficam no endereço (`?aba=comparar&paises=`, máx. 3) para links compartilháveis a partir do painel do globo.

## 2026-12-01 — Bloco 2 (Inteligência Multifonte) + Integração Elite Exa AI (prompt-294)
- Exa AI integrada como provedor complementar (`exa_ai`) sobre a API oficial v2 (`https://api.exa.ai/search` e `/contents`, header `x-api-key`), reutilizando `UNIVERSAL_PROVIDER_REGISTRY` e `ProviderEfficiencyCache` (TTL 15 min + deduplicação em voo) com teto local de 30 consultas/hora e timeout de 15s.
- Regra de honestidade: sem `EXA_API_KEY` no servidor, a UI exibe `VERMELHO · AGUARDANDO CONFIGURAÇÃO DA FONTE` e ativa fallback automático para as fontes existentes; status `VERDE` só ocorre após chave válida + teste autenticado + pesquisa real validada; saldos/créditos nunca são inventados.
- Texto externo retornado pela Exa passa por sanitização HTML, bloqueio de URLs privadas/locais e detecção de prompt injection, sendo injetado na Ninja AI estritamente como DADO com citação `[EXA-N]`, sem consumir créditos de IA da Lovable.

## 2026-12-01 — Operação Evolução Total (Bloco 1 — Ninja Produtora)
- Catálogo híbrido de 520+ oportunidades construído de forma determinística e pura (`src/services/producer-catalog.ts`) mesclando registros reais de `market_radar_offers` (`OBSERVADO`) e `offer_ideas` (`HIPÓTESE`) com modelos criativos (`SUGESTÃO DE CRIAÇÃO`), sem jamais rotular sugestões como produtos comprovadamente vendidos e sem alterar o banco de dados.
- Filtro rápido "Baixa concorrência observada" exige evidência real de saturação vinda do Radar; itens sem evidência ficam como `sem_evidencia`. Presets de filtros ficam em `localStorage` por projeto para evitar DDL nesta etapa.
- Ranking usa obrigatoriamente o título `TOP 5 OPORTUNIDADES ANALISADAS PELO NINJA PROMAX` com pontuação explicável e separação entre evidência observada e estimativa.
- Qualidade automática de oferta e entregável (`src/services/producer-hooks.ts`) reutiliza `hasFakeClaim` e `buyerReview`, e exibe explicitamente formatos de exportação reais (PDF disponível; EPUB/DOCX planejados).

## 2026-12-01 — expansão 290, NINJA TURBO compacto
- Entrega incremental: escritório beta é navegação/atividade sobre módulos existentes; contratos de agentes não são executores, permissões ou runs reais. Sem métricas de agentes trabalhando nem autonomia comercial.
- Reutilizar activity-load com origem/UTC e cobertura parcial/limitada; leitura falha não significa zero eventos. Escritório compacto não monta ambiente mecânico repetido nem mascote flutuante; demais cenas/chat preservados.
- Persistência nova exige comparação com entidades existentes, desenho de estado/idempotência/consentimento e autorização de migration; nenhuma tabela duplicada/DDL aplicado nesta etapa. Guias raiz preservados por orçamento, regra técnica registrada em src/services/AGENTS.md.
- Auditoria local é parcial, não revalidação do destino/serviços. Catálogos estáticos não provam conexão. Escritório 3D, Canva, agentes executores, evergreen/multiformato e migração seguem explicitamente planejados.

## 2026-11-30 — Auditoria de independência, prompt-287
- GET 200 de HTML na Vercel comprova somente disponibilidade dessas páginas, nunca Auth/dados/isolamento externo; gateways Google seguem dependência Lovable e alvos browser/servidor devem ser provados por ambiente.
- Pacote SQL histórico é candidato de revisão, não autorização: CREATE OR REPLACE pode sobrescrever função existente; rollback após novas escritas exige reconciliação, não apenas troca de URL. Relatório e inventários sanitizados em docs/auditoria-287; nenhuma mudança operacional.

## 2026-11-27 — Arquivos e comparação sem evidência presumida
- Nome de pacote informado não confirma recebimento, formato, integridade ou compatibilidade; listar bloqueios e distinguir arquivo legível de cobertura comparada e recuperação funcional testada.
- Reutilizar catálogo anterior com seu UTC; destino informado e região não comprovam acesso ou isolamento. Preparação documental não altera runtime; sem executor de restore nesta etapa.

## 2026-11-27 — Pacote operacional de migração
- Reusar evidência da fase A sem repetir consultas; separar resultado dos testes unitários de validação pós-restore. Manifesto é registro documental, nunca executor nem configuração do runtime.
- Não criar restore script genérico antes de conhecer formato exportado e compatibilidade do projeto isolado; acesso de leitura ao destino não concede permissão de restauração/cutover.

## 2026-11-27 — Operação Elite, preparação sem cutover
- Inventário e ferramenta offline são evidência de preparação, nunca autorização de migração; origem preservada, destino histórico não considerado equivalente. Transferência exige export oficial restaurado em ambiente isolado, Storage/Auth verificados, comparação semântica e consentimento específico.
- Não editar clientes/configuração gerados nem fallback runtime na fase somente leitura; registrar risco de alvos mistos e exigir declaração por ambiente antes de mudança futura. Regras puras não são importadas por páginas/servidor.
- Catálogo e contagens não são cópia restaurável. Export oficial do produto contém Auth/hashes; binários Storage e configurações são separados e não entram no GitHub/chat. Workflow legado não comprova recuperação.
- Firebase é complementar; FCM usa conexão segura aprovada posteriormente. Crashlytics Web está em preview; não instalar Analytics duplicado nem considerar cotas grátis ilimitadas.
- Não corrigir avisos RLS/grants cegamente: tabelas internas sem política são fail-closed, triggers definer não são RPC normais. Revisão com testes em staging precede migração/permissões.
- Pipeline Vercel já vinculado ao GitHub pode reconstruir ao salvar código; não chamar publicação nem trocar vínculo sem autorização. Evidências e bloqueios nos cinco relatórios, decisões de módulos nos guias locais; raiz preservada por orçamento.

## 2026-11-18 — prompt-262, verificação para testes
- Reutilizar diagnóstico existente para AI Factory: três fontes privadas reais e testes existentes; não criar tabelas nem considerar fases bloqueadas concluídas por haver registros.
- Erro em arquivo inexistente não autoriza criar propriedade Window fictícia. Abertura autenticada de 14 vistas é evidência de abertura, não teste integral, voz física ou aprovação para gastos/publicação.

## 2026-11-17 — prompt-228, correções visuais
- Reconferência do erro abrange leitura integral de todas as árvores executáveis e SQL com inventário individual docs/ATTACHED_228_SWEEP.tsv; nenhuma violação. Não criar substituto global nem confundir definições lidas com execução de tarefas/banco ao vivo; preservar registros encerrados e configurações.
- Ângulo integra velocidade por delta, nunca tempo total × velocidade atual; transição de atividade não pode saltar orientação. Breakpoint móvel é assinado e recria renderer adaptado.
- Ambient renderer é descartado quando palco/globo/editor operacional visível existe, não apenas escondido; palco compartilhado suspende desenho fora do viewport. Evidência em docs/BUGS_228.md, regras locais atualizadas.
- Testes inteiros passando não comprovam auditoria exaustiva de todos os fluxos nem permitem criar propriedades Window ausentes. Referências são inspiração, não autorização para copiar imagens/personagens ou reformar telas.

## 2026-11-17 — prompt-227, núcleo visual sem reforma
- Reutilizar o renderer Three.js lazy existente em vez de instalar infraestrutura R3F concorrente. Regras puras de movimento em shadow-core-motion.ts, motor compartilhado shadow-core-scene.ts entre ambiente e História. Tokens originais e interação nativa preservados.
- Pausar desenho ambiental quando canvas operacional estiver visível; celular recebe menos partículas/segmentos e FPS limitado. Fallback é estático e explicitamente não WebGL; motion reduzido e efeitos desligados preservados.
- Phantom desta rodada é visor abstrato procedural, não personagem licenciado/modelado/articulado; não declarar combate nem cinematografia completa implementados. Evidência e limites em PROGRESS.md. Guias raiz preservados por orçamento; regra de profundidade em src/lib/AGENTS.md atualizada.

## 2026-11-17 — prompt-226, anexos e conclusão honesta
- Reconferência de comandos fictícios abrange todos os arquivos executáveis/SQL, incluindo implementações alternativas de telas e tarefas; nenhuma ocorrência encontrada. Preservar registros encerrados e distinguir leitura das definições de execução ao vivo; inventário em docs/ATTACHED_226_SWEEP.tsv.
- PDF.js/fflate carregam apenas após seleção de documento no navegador; PDF somente texto e DOCX somente word/document.xml. Não executar conteúdo, macros/HTML, ler links nem enviar o binário para outro serviço. Limitar ZIP/XML e rotular escopo parcial; texto segue o chat privado existente após envio explícito.
- Envio espera leitura; limpar/cancelar invalida resultados atrasados. Limite combinado inclui aviso no próprio texto para não fingir análise integral. OCR e análise de imagens internas não implementados.
- Pedido “100%” não autoriza gastos, publicação, campanhas ou compra real e não transforma pendências em prontas; tarefas externas permanecem bloqueadas, demais módulos permanecem parciais. Testes/evidências em docs/CONCLUSAO_226.md; guias raiz preservados por orçamento, decisão técnica local em src/lib/AGENTS.md.

## 2026-11-17 — prompt-225, Immersive Design System
- Camada visual fica restrita ao AppShell, preservando entrada aprovada, dados, RLS e comandos comerciais. Cores alternativas do briefing não substituem tokens originais.
- Three.js decorativo carrega somente desktop/alta, com descarte e pausa; não coexistir com globo, história ou editor. Editor sem transform/animação decorativa de precisão.
- Reforma transversal não significa fases 1–16 concluídas; cobertura e pendências documentadas em docs/IMMERSIVE_225_AUDITORIA.md. Guias raiz não alterados por orçamento; regra local em src/lib/AGENTS.md.

## 2026-11-17 — prompt-224, PROMAX parceiro
- PROMAX existente separa conversa geral/informal, fatos privados e ações: ausência/falha de dados operacionais não bloqueia conhecimento geral; erro do histórico ainda bloqueia para não fingir continuidade. Contexto privado preserva ponte gratuita Groq/Cloudflare e execução de páginas autorizada.
- Histórico de usuário/projeto é único; evento local solicita releitura autenticada entre canais, sem transportar conteúdo. Memória recente ampliada de 16 a 40; não afirmar recuperação de todo o passado.
- Voz usa identificação conservadora do nome e pt-BR prioritário; nenhuma feminina/desconhecida automática e nenhuma substituição silenciosa de voz manual ausente. Preferências locais compartilhadas e teste de reprodução sem confundir pitch/gênero. Sem TTS pago ou nova assinatura.
- Sem scraping/pretensão de leitura de links; conteúdo externo via texto/imagem. Memória durável, PDF/DOCX, TTS neural gratuito e Android físico continuam pendentes. Evidências/limites em docs/PROMAX_PARCEIRO_224.md; guias raiz idênticos e sem alteração por limite de tamanho.

## 2026-11-17 — prompt-223, reprodução automática e conferência
- Visão Geral inicia a História a cada visita com efeitos Máxima; escolhas antigas de painel denso não suprimem a abertura. Otimizada, Desligada e movimento reduzido mantêm painel denso. A cena avança sem rolar a página, pausa oculta/fora da tela e devolve controle à rolagem quando a pessoa intervém.
- Núcleo prata com anéis ciano/rosa/amarelo lê tokens existentes de seção; nenhuma nova paleta global. Limite de tamanho dos guias raiz impede nova regra; detalhe técnico em src/cenas/AGENTS.md, guias raiz idênticos.
- Suíte completa revelou evidências ausentes de três abas novas da Visão Geral; adicionadas somente tabelas/testes existentes ao diagnóstico, sem alterar dados, permissões ou declarar conclusão comercial.
- Publicação de teste não equivale a lançamento aprovado: PDF profissional, conexões oficiais, compra Stripe, lotes D6–D8 e aparelho físico continuam com lacunas registradas.

## 2026-11-17 — prompt-222, intensidade e Otimizada
- Uma preferência local compartilhada controla os efeitos em entrada, barra superior e Aparência. Otimizada reutiliza reduced e usa CSS estático na entrada, descartando WebGL; intensidade afeta somente o fundo decorativo, nunca dados ou texto. Nenhuma declaração de conclusão D3–D8 ou publicação.

## 2026-11-17 — D8 Lote A (Ninja AI)
- Contexto da tela vai em campo `screen` separado; texto salvo nunca carrega "(Tela atual: …)"; histórico antigo limpo só na exibição. Sem fila real de IA, a tela mostra "Sem IA grátis livre agora" (Led espera) em vez de inventar posição/hora. Selo ganhou o tipo "HIPÓTESE DA IA".

## 2026-11-17 — D7 antes do D8
- Portais fixed são excluídos da regra de posicionamento do body, assim como no AppShell; evita gavetas fora da tela sem modificar ações, permissões ou dados.
- Por escolha do Max, continuar D7; D8 adiado. Na apresentação D7, LED clicável não herda animação de escala do ponto decorativo legado, preservando o alvo de toque. Estado conectado exige data válida de coleta para sinal verde; regra pura sourceIndicator testada. Não executar coletas ou alterar credenciais para validar apresentação.

## 2026-11-17 — Reconferência do erro Attached
- Não inventar propriedade Window para um símbolo ausente. Relidos 996 arquivos com resultado individual documentado: nenhuma ocorrência; seis testes preventivos passaram. Não ampliar o escopo visual D7 nem alterar registros, permissões, configurações ou dados de exemplo. Definições SQL lidas não comprovam execução do banco ao vivo.

## 2026-11-17 — D7 Lote A, apresentação apenas
- Reutilizar os componentes D3 existentes nas rotas Radar/Biblioteca e nas ofertas, sem componentes paralelos, sem alterar o interior do globo ou os contratos de leitura/escrita.
- Preservar preto/prata do Radar e rosa da Biblioteca através dos tokens existentes; não adotar a paleta alternativa do briefing. Dados ausentes mantêm traço/selo; saturação continua referência estimada, não demanda ou lucro.
- Publicação, Lotes B/C e conclusão 100% não executados; limitações de estados, dados reais, token vencido, temas alternativos e FPS explicitadas no relatório. Falha de rede no teste foi interceptação local, sem invalidar autorização do dono.

## 2026-11-15 — Áudio Android/PWA
- Conferência transversal: apenas um owner de captura ativo por vez; hooks inativos não cancelam a fala de outra tela, e encerrar hands-free aborta transcrição pendente. Editor de arquivos tem contrato distinto e permanece sem alteração de provedores/custos ou dados históricos. Inventário de código e limites em docs/AUDIO_ANDROID_AUDITORIA.md.
- Permissão real de captura somente na própria origem: microphone=(self); câmera/localização não liberadas. PWA não declara permissões Android nativas. Estado de API e reprodução não equivale a som audível.
- Chat/mascote usam gravação completa e transcrição existente Groq/Cloudflare; serviço compartilhado deduplica pedido, protege stream ativo do timer e libera no encerramento. Reprodução resolve no fim, com fila/cancelamento e erros visíveis; primeiro retorno sem histórico não é descartado.
- Sem offline pedido: conservar instalação e substituir worker antigo por limpeza do cache ninja-promax-shell-v1; nunca limpar caches alheios nem mudar start_url. Nenhum worker novo registrado. Regra arquitetural existente nos dois guias raiz atualizada; nota de áudio em src/lib/AGENTS.md por limite dos guias do dono.
- 19 testes e fluxo autenticado sintético captura→transcrição→chat comprovados; controles hands-free desktop conferidos. Android físico, voz audível e atualização instalada permanecem pendentes, não equivalentes à emulação.


## 2026-11-15 — Produtora: sugestão privada de entregável
- suggestDeliverableKit reaproveita a ponte grátis e confere can_write_project no servidor; devolve sugestão validada sem escrever no banco. Aceitar adiciona uma peça textual com fonte/selo à mesma oferta, sem apagar o kit. Salvar segue ação separada existente.
- 13 testes e geração Groq autenticada verificados; alternância de etapas preservou rascunho. Nenhum salvamento ou publicação de teste. Conteúdo continua hipótese: recursos presumidos pela IA precisam de revisão, e não são prova de completude.
- Guias raiz estão no limite; mantidos AGENTS.md/CLAUDE.md idênticos, sem condensar regras do dono. Detalhe técnico registrado no guia de src/lib.

## 2026-11-15 — PROMAX páginas, primeira entrega
- Executor restrito em sales-pages.server.ts integrado ao chat existente antes da resposta comum; conteúdo JSON validado, textos escapados por React, IA privada pela ponte única apenas para composição nesta entrega. Não alegar geração estratégica completa.
- seo_pages mantém exportação histórica, documento/versionamento de vendas protegidos por trigger; versões/operações privadas, publicação por função server-only que revalida permissão e consentimento. Projeção pública sem tenant/rascunhos; edição mantém versão pública anterior. Owner controla consentimento permanente; remoção de página remove projeção.
- Rascunho privado de teste criado/editado no chat autenticado, Groq respondeu e versão 2 relida na prévia; 32 testes passaram. Nenhuma página comercial publicada. Publicação anônima no endereço real, contingência de rede e demais testes da missão permanecem pendentes.
- AGENTS.md/CLAUDE.md atualizados juntos para substituir proibição absoluta de ações pelo executor somente de páginas; sem mudar restrições financeiras, GitHub ou provedores.

## 2026-11-15 — PROMAX páginas E0 (prompt-188)
- Auditoria primeiro, sem substituir chat, mascote, provedores ou integrações. A execução de páginas é uma extensão proposta: o chat atual explicitamente não age. Nenhuma página foi criada ou publicada nesta etapa.
- Proposta para revisão: aproveitar seo_pages como registro da página, manter documentos/versões/operações privados e expor somente a versão publicável aprovada; não abrir leitura anônima dos rascunhos ou do catálogo de produtos.
- IA privada pela ponte existente Groq/Cloudflare, contingência determinística independente de chaves. Creator usa gateway e não serve como caminho de imagens grátis. Preservar identidade original e regras comerciais; publicação automática só com consentimento explícito e revogável do dono.
- 25 testes existentes passaram e esquema/políticas foram consultados sem alteração. Testes reais de criação/edição/publicação e provedores permanecem planejados. Não registrada regra estrutural em AGENTS.md/CLAUDE.md: nenhuma arquitetura implementada e guia está no limite de tamanho.

## 2026-11-15 — preparo por método (prompt-187)
- connection-method.ts decide a orientação e elegibilidade de consentimento na interface a partir do preparo real; ConnectionMethodGuide é compartilhado pelos cartões e catálogo. Preservar autorizações gerenciadas, não transformar todos os serviços em entrada de chave, nem oferecer consentimento TikTok Marketing pelo fluxo de perfil não validado.
- Credenciais próprias são orientadas aos Segredos do projeto na Lovable; nenhum valor é coletado nesta reforma. Autorizações e renovação externa permanecem não verificadas. 34 testes e inspeção autenticada Meta/TikTok/catálogo/celular, build OK; não declarar A18 concluída.
- Regra estrutural não adicionada ao AGENTS.md por limite de tamanho; CLAUDE.md permanece idêntico ao guia, sem condensar regras do dono.

## 2026-11-15 — A18 E0
- Diagnóstico antes de reconstruir: apresentação não substitui preparo e consentimento. Preservar Google ligado e Cérebro existente; nenhuma nova conexão ou autorização nesta etapa.
- Conector do dono e conector por usuário não são equivalentes; disponibilidade de perfil/conteúdo não comprova Marketing API. Renovação documentada não equivale a renovação real testada. Relatório em `docs/A18_CONEXOES_E0.md`; E1–E8 planejados e parada ao fim de E0.
- Não adotar Edge Functions do anexo: manter arquitetura TanStack Start existente. Não houve decisão estrutural nova nem mudança de código de aplicativo.

## 2026-11-15 — conexões simplificadas (prompt-184)
- Cartões e catálogo compartilham a elegibilidade do canStartLogin baseada no servidor; controles operacionais ficam sob detalhes, sem remover funcionalidades. Retorno OAuth existente preservado; query de sucesso nunca equivale a conexão verificada.
- Não construir autorização fictícia nem usar GitHub para conseguir acesso a contas de outras plataformas. Login externo e confirmação final permanecem não verificados nesta rodada; leitura de prontidão não terminou durante a observação.

## 2026-11-15 — link publicado (prompt-183)
- Diagnóstico somente leitura: endereço oficial e página pública responderam normalmente, inclusive `/auth` no celular. Não republicar nem alterar login sem reproduzir a falha; não adicionar símbolo Window inexistente. Entrada autenticada e aparelho do dono não verificados.

## 2026-11-12 — A15 E0 Fábrica de PDF
- Executar primeiro auditoria e parar, preservando produtos, versões, armazenamento e funções existentes; relatório em `docs/A15_PDF_E0.md`.
- Via C gera PDF real, mas fontes não embutidas e sumário sem links/marcadores; A15 permanece planejada. Vias A/B não testadas; documentação oficial não prova permissão ou gratuidade da conta.
- Não executar geração de imagens do Creator para A15: caminho auditado usa gateway, incompatível com custo solicitado. Sem mudança estrutural nesta etapa.

## 2026-11-12 — Drive de Pobre na Fábrica
- Acesso pela fonte existente em Caçador, em nova aba isolada; endereço reutilizado de product-sources.ts. Não incorporar nem coletar o site, nem mudar os bloqueios de direitos.
- Verificado com conta do Max em desktop/celular e 8 testes de direitos; conteúdo e disponibilidade do site externo não verificados.

## 2026-11-10 — Saúde da plataforma (A9)
- **Tela própria `/infraestrutura`** (menu Visão Geral), ao lado da `/diagnostico` existente — não substitui nada.
- **Auditoria do banco pelo servidor:** a função que lê o catálogo só roda com a chave do servidor, depois de conferir que quem pede é Owner. Nunca corrige; só mostra o que fazer.
- **Tabelas só do servidor** (`*_secrets`, `*_oauth_states`, `*_idempotency`, `*_webhook_events`, `*_engine_runs`) com proteção sem regra contam como "trancada de propósito", não como problema.
- **Aviso só quando muda:** um aviso por mudança real de estado, nunca a cada leitura; primeira leitura limpa não avisa.
- **Coletores externos ficaram planejados:** sem chave não há o que ler, e nenhum cartão fica verde sem leitura real.

## 2026-11-09 — Cérebro do Projeto (A8)
- **Repositório confirmado pelo dono:** `maxlopes35000-coder/happy-little-helper-014`.
- **Nível escolhido:** 2 (ler + anotar issues, sempre com cartão de confirmação mostrando o texto exato). Nível 3 (propor código por Pull Request) fica **planejado**: a Lovable publica na branch principal e uma proteção de branch pode atrapalhar a sincronização — só decidir depois de testar numa cópia.
- **Chave do GitHub:** fine-grained, só este repositório, 90 dias; guardada cifrada (AES-256-GCM) numa tabela sem acesso de usuário, não em segredo global, para permitir "Revogar" pela tela. Por quê: o pedido exige apagar pela plataforma e nunca mostrar a chave.
- **Busca por texto do Postgres** (português + simples), sem vetores. Por quê: grátis, privada e suficiente para achar arquivos; vetores só se não bastar e depois de perguntar.
- **Provedores privados:** Groq e Cloudflare (escolha do dono: os dois). Código do repositório nunca vai para GitHub Models nem para o gateway da Lovable. Sem eles: "indisponível agora". Groq usa `openai/gpt-oss-120b` (o Llama 3.3 não está liberado na conta); Cloudflare usa Llama 3.3 70B.
- **Indexação em partes** (35 arquivos por chamada; a tela continua sozinha; agendamento a cada 30 min). Por quê: limite de chamadas por execução no servidor.
- **Prova do Nível 1 sem criar nada:** pedido de issue com corpo vazio — 403 = recusado, 422 = teria permissão.
- **Webhook do GitHub:** planejado (precisa de segredo compartilhado; a leitura a cada 30 min já cobre).
- **CLAUDE.md = cópia de AGENTS.md** (o AGENTS.md já existia com regras técnicas; o guia foi colocado no topo, sem apagar nada).
- **Chat sem créditos Lovable:** a dona escolheu que o chat responda só por GitHub → Groq → Cloudflare; a IA da Lovable foi retirada do chat.

## 10/11/2026 — A10 E1: ponte única de IA grátis
Todo texto de IA passa por `src/lib/free-ai.server.ts`; ordem e privacidade decididas por regras puras em `src/services/free-ai-router.ts`. A IA da Lovable deixou de responder diagnóstico, Product Factory, tradução e chat. GitHub Models saiu (serviço encerrado em 30/07/2026, informado pelo dono). Provedores bônus só ligam com chave E nome de modelo salvos.

## 10/11/2026 — D1 Entrada cinematográfica
- `/` e `/auth` usam o mesmo componente de entrada (src/components/entry); a apresentação antiga foi para `/sobre`. Cena three.js e gsap só por import() dinâmico na entrada. Paleta/fonte originais da plataforma por decisão do Max.

- 10/11/2026 · A11: as IAs resolvem sozinhas só ações leves e reversíveis (reagendar coleta do globo, com limite). Banco, código e chaves vão para o Caixa Ninja; o dono escolhe "Assumir o risco" (executa ação conhecida ou abre tarefa no GitHub) ou "Mandar para a Lovable" (texto pronto). Dinheiro e apagar dados ficam sempre bloqueados.
- A13 etapa 1: semáforo regional puro em src/services/radar/region-light.ts; o globo pinta países via canvas sobre a esfera, sem marcador por país.

- 11/11/2026 A13b: estados do Brasil com malha IBGE simplificada servida localmente (IBGE fora do ar a partir do servidor); procura por estado via Google Ads em lotes, sem gasto.

- 11/11/2026 A13c: cidades escolhidas pelo usuário (máx. 6) em vez de varrer todos os municípios — cada cidade é uma consulta ao Google.

- 11/11/2026 A14: globo troca cor por país por barrinha por item (globe-bars.ts); ambos interruptores desligados = globo limpo.

- 14/11/2026 — Aviso de vendas do Stripe: atualizado o aviso existente (URL + 4 eventos) em vez de criar outro, para não precisar ver nem copiar uma nova assinatura secreta.

## 15/11/2026 — Orçamento e teto
- Teto diário compara com o orçamento diário (gasto do dia não é registrado); teto total compara com o gasto registrado. Salvar não altera a plataforma de anúncios. Campanhas DEMONSTRAÇÃO ficam fora da contagem.

- 15/11/2026 · A19: datas sazonais calculadas por código, nunca pela IA; perfil de gosto é contagem explicável (OK/NÃO OK peso 2, 👍/👎 peso 1, mínimo 5 amostras), sem treinar modelo; ideias levam selo HIPÓTESE DA IA ou MOLDE e preço ESTIMADO.
- 15/11/2026 · A20: plano de oferta fica em offer_plans (separado de offers do checkout, que não muda); calculadora pura em centavos × pontos-base, arredonda só no fim; IA nunca escreve prova, depoimento, número de vendas nem escassez; MOLDE = campos vazios.
- 15/11/2026 · A21: página nasce da oferta reaproveitando seo_pages/sales_page_save (sem tabela nova); porteiro puro em offer-to-page.ts bloqueia a publicação no servidor.

- A23: atividades por código com gabarito conferido; contagem do kit recalculada sempre e usada pelo porteiro da página (a página nunca promete mais que o kit).

- A24: frase da imagem por código; resultado de anúncio digitado é sempre MANUAL (trigger); vencedor só com amostra mínima.

- 15/11/2026 · Produtora: cinco etapas na mesma sessão, uma oferta selecionada; reaproveita editores e funções existentes, sem tabelas novas, publicação ou gasto automático. Sugestão de kit só copia texto da oferta e é rascunho, não produto comprovado.

- D3 Lote A: acento por seção via data-secao + src/lib/design/secoes.ts; ações nunca escondidas no hover (teste sem-acao-escondida).

- 16/11/2026 · D5: emblemas de seção são CSS 3D (sem WebGL) para não pesar em todas as telas; só a Visão Geral carrega three.js.

- 17/11/2026 · D6: resumos da biblioteca/oportunidades reutilizam leituras existentes do projeto; plano diário é sugestão ESTIMADA, nunca missão concluída ou comprovação de resultado. Nenhuma linha de demonstração criada para validar aparência.
- 17/11/2026 · TS2339: comandos Attached ausentes não recebem globals fictícias; teste preventivo varre fonte executável e SQL. Inventário estático não equivale a verificar cada fluxo funcionando.
- 17/11/2026 · D6: atualização nos resumos só repete a leitura existente; nota do Radar é ESTIMADA com fonte/data, e fontes de atividade com falha permanecem não verificadas, sem falso vazio total. Recuperação após falha externa ainda não comprovada. Guias raiz mantidos: orçamento de tamanho impede nova regra; nenhuma arquitetura nova introduzida.

- 17/11/2026: animações estilo Igloo só no modo Máxima, desktop para mira/inclinação; títulos sempre terminam no texto real em ≤0,6s (nunca escondem dados).

- 17/11/2026 — Globo F1: giro por tempo (nunca por rolagem), velocidade escolhida pelo usuário e guardada no navegador; nuvens são enfeite e podem ser desligadas; "Ver no globo" só seleciona o país via `?pais=`.
- 17/11/2026: camadas de contexto do Globo usam só a última linha do Banco Mundial por país; valor ausente esconde o ponto.

- 2026-11-17: Sumário do PDF vira link interno e também marcador (outline) a partir das mesmas entradas — uma só fonte para número de página, link e marcador.

- 18/11/2026 — PDFs dos produtos embutem fontes Noto (OFL) pré-cortadas para latim; o subset do pdf-lib foi descartado porque apagava letras. Sem fontes, recua para as padrão.

- 18/11/2026 — PROMAX AI Factory começa pela Fase B (Brain) só com planejamento e memória, sem gerar mídia nem custo; regras puras em src/services/promax-factory.ts; editar um brief aprovado volta para rascunho e cria nova versão.
- 18/11/2026 — PROMAX Image reaproveita /api/creator/image (mesmo modelo, mesma checagem de projeto) e salva no Cofre de mídia; histórico em factory_image_runs. Uma imagem por clique para controlar custo.

- 2026-11-18: versão interativa da Fábrica é um HTML offline (não página hospedada) para o comprador abrir sem conta e sem rastreamento.
- 2026-11-18: sem voz masculina identificável, o PROMAX fala com a melhor voz pt do aparelho e avisa que o gênero não é confirmado, em vez de ficar mudo.

- 2026-11-27 — A verificação do arquivo de export é feita offline por `scripts/verify-dump.sh` (`pg_restore --list` + comparação com `docs/auditoria-elite/origem-tabelas.txt`); nada é restaurado sem autorização específica. A cópia completa das contas de login só vem da exportação oficial, porque a conexão desta sessão não lê o schema auth.

- 28/11/2026 — A conferência do arquivo de export é feita pelo dono no próprio computador com `confer-backup.ps1`/`confer-backup.sh`; eles comparam com a mesma `docs/auditoria-elite/origem-tabelas.txt` usada por `scripts/verify-dump.sh`, para os dois resultados serem comparáveis.
- 28/11/2026 — A restauração vai para um projeto NOVO e vazio na conta do dono; o destino atual (82 tabelas, 1 conta) fica intocado, porque restaurar sobre dados existentes poderia conflitar.
- 29/11/2026 — Decisão atualizada pelo dono: não criar projeto novo ("ninja-teste"); migrar o NINJA PROMAX diretamente para o projeto independente existente `piyqajwbrhewxisgkzgg` em etapas aditivas após backup do destino (`docs/migracao/PLANO_MIGRACAO_PIYQAJ.md`). Como o conector externo Supabase não funciona junto ao Lovable Cloud, o raio-X do destino usa `docs/migracao/raio-x-destino.sql` (somente leitura, sem dados pessoais).
- 30/11/2026 — Desacoplamento seguro de código para independência: Google OAuth alterna automaticamente entre Lovable Cloud e OAuth nativo (`src/lib/auth-provider-mode.ts`), crons aceitam `LOVABLE_CRON_SECRET`, `CRON_SECRET` e `NINJA_INTEGRATION_CRON_SECRET` via WebCrypto em `GET`/`POST` (`src/lib/cron-auth.server.ts`), e URLs públicas de webhook/páginas aceitam `VITE_PUBLIC_SITE_URL`/`PUBLIC_SITE_URL`, preservando integralmente a produção atual.
- 30/11/2026 — Inteligência Comercial Multi-Fonte (Etapas 1–3): catálogo universal de provedores (`src/services/intelligence/provider-architecture.ts`) e motor puro de cruzamento (`src/services/intelligence/cross-source-engine.ts`) operam em módulos isolados sobre `radar_signals`/`radar_dates` já existentes (cache de 10 min no cliente, zero alteração de schema); nenhuma fonte fica "conectada e funcionando" sem coleta real fresca e linhas observadas, e toda recomendação separa fatos observados, estimativas, confiança, riscos epistemológicos e próxima ação.
- 30/11/2026 — Inteligência Comercial (Fases 4–6): ciclo de vida e filtros avançados do Radar (`radar-advanced-filters.ts`), camada de Inteligência Competitiva somente leitura sobre `ad_reference_items`/`market_radar_offers`/`radar_products` (`competitive-intelligence.ts` + aba Concorrência no `/radar`) e motor de cache/deduplicação/telemetria de cotas (`cache-efficiency.ts`) entregues em módulos isolados sem alteração de schema, sem scraping e sem conversão automática de moedas.
- 30/11/2026 — Primeira parte (Search Console & GA4), provedores externos fail-closed e domínio definitivo: coletores sob demanda em `src/services/intelligence/first-party-collectors.ts` + `src/lib/first-party-analytics.{server,functions}.ts` com cache TTL 15 min e deduplicação; Search Console exige seleção explícita quando há múltiplas propriedades verificadas; GA4 distingue Measurement ID (navegador) de OAuth Data API; Similarweb/Ahrefs/OpenSEO/vidIQ permanecem em modo assistido sem assumir conexões do ChatGPT; origem pública centralizada em `src/config/public-site-url.ts` preservando o domínio atual até compra/aprovação de `ninjapromaxhq.com`.
- 30/11/2026 — Central de Autorizações reutiliza Fontes e Saúde e consultas existentes; configuração não comprova acesso, contagem ausente é INDISPONÍVEL e Reddit segue aprovação-bloqueado. Testes 39/39 e fluxo autenticado em computador/celular confirmados; aprovação Reddit, OAuth GA4, consulta Search Console e dispositivo físico permanecem pendentes. Nenhuma conexão ou configuração externa alterada.
- 01/12/2026 — Renovação OAuth com lease atômica: só o worker que ganha `ninja_claim_integration_refresh` lê o refresh token e chama o provedor; grava apenas com a lease ainda sua; `invalid_grant` apaga o token e exige reconectar; erros temporários voltam com backoff (máx. 8). Aplicado no banco em `drizzle/migrations/0068_oauth_refresh_atomic_lease.sql` com autorização do dono e validado no PostgreSQL real (transação revertida) + 23/23 testes.

- 01/12/2026 — Prompt-289: corrigir adaptadores Google próprios existentes, não duplicar; validar projeto/provedor/estado e conta/propriedade oficial antes de leitura/cache; Ads precisa developer-token. Gateway atual preservado até autorização e teste real. Worker legado aceita GET/POST com autenticador compartilhado e max 2, sem mudar agendamentos. Código `ceb1ddeb3c41028166862cde8947027f8141b584`; 68 testes direcionados/1.263 globais; lint global falhou, independência e migração não certificadas. Relatório `docs/CONTINUIDADE_289.md`.

## 03/12/2026 — Bloco 4: distribuição gratuita
- Modo por canal decidido em `src/services/distribution-channels.ts` (puro): assistido abre só compositores oficiais; sem link oficial o motivo aparece; nenhum canal é marcado como automático sem OAuth aprovado. Calendário/visão ficam no endereço; o app nunca publica sozinho.

## 03/12/2026 — Inteligência Criativa, Ofertas e Arquitetura de Páginas (prompt-301)
- A camada central `NINJA CREATIVE & OFFER INTELLIGENCE ENGINE` vive em módulos puros (`creative-formats-20.ts`, `creative-offer-engine.ts`, `sales-page-architect.ts`) reutilizando as tabelas já existentes (`products`, `campaigns`, `creator_projects`, `seo_pages`) sem novas migrations.
- Modo A cria rascunhos privados via `createDraftSalesPageFromBlueprint` (verificando `can_write_project` e o gatekeeper comercial; nunca publica sozinho). Modo B gera prompt autocontido de 24 itens sem credenciais. O PROMAX recebe o resumo desse contexto pela ponte gratuita, sem créditos IA Lovable.

## 03/12/2026 — Operação Zero Erros (prompt-305)
- Arquivos .tsx exportam só componentes; hooks, funções e variantes ficam em .ts irmãos. Nenhuma regra de lint foi desligada; `.oj-cache` (cache de build) saiu do lint.

## 03/12/2026 — Orçamento de tamanho C16 (prompt-306)
- Decisão do dono: nunca remover arquivos, texturas ou recursos da plataforma para reduzir MB. O teto padrão de `scripts/c16-performance-budget.ts` subiu de 12 MiB para 150 MiB (`src/services/c16-budget-policy.ts`), com expansão opcional via `C16_MAX_BUNDLE_MB` e aviso antecipado em 85% do limite.

## 03/12/2026 — Ofertas e frescor de oportunidades (prompt-307)
- Sazonalidade, Ninja Produtora e Minhas ofertas pertencem ao espaço Ofertas (mesmas rotas); `/ofertas` virou Central com atalhos e contagens reais, Trip Angle em `?aba=trip-angle`.
- Frescor e repetição são regras puras em `src/services/opportunity-freshness.ts`: só OBSERVADO com data pode ser ATUALIZADO (≤72 h); modelos e ideias ficam AGUARDANDO FONTE; o mesmo produto (nome+país ou URL normalizada) vira uma oportunidade só.

## 03/12/2026 — Organização dos 40 formatos (prompt-308)
- O dono aprovou a organização proposta no prompt-302: 43 fichas canônicas (20 validados + 23 estratégicas) e os 17 nomes restantes como outros nomes, variações ou marcadores — os 60 nomes continuam pesquisáveis sem virar 60 entradas artificiais.
- Fichas estratégicas ficam fora do ranking automático (`recommendCreativeFormats`) até haver resultado de teste próprio; são exibidas como HIPÓTESE.

## 04/12/2026 — Pendências e Central GitHub (prompt-310)
- Pendências do dono vivem em `src/services/owner-actions.ts` (puro): VERDE só quando o teste real de conexão diz conectado ou o nível do GitHub confirma; ações manuais ficam AMARELAS e construções ausentes VERMELHAS — a tela nunca marca algo como feito sem evidência.
- Central GitHub é somente leitura (`getGithubCentral`, Owner): estados de PR/Actions/branch decididos em `src/services/github-central.ts`; PR em cálculo é "desconhecido", nunca "pronto"; merge e publicação não existem no app.

## 04/12/2026 — Graphify e especialistas (prompt-311)
- Uma só implementação do Graphify: o cliente vem do PR #26; a principal só traz o contrato de estados/evidência. Verde só após leitura autenticada com índice do último commit.
- Especialistas sem executor real ficam "assistidos"; resposta em texto não conclui tarefa.

## 07/12/2026 — Sessão única e leitura honesta do Radar
- Rotas e server functions validam sessão pelo mesmo contrato: chave publicável + `getClaims`, com cliente escopado ao usuário. Service-role não decide autorização de leitura; RLS (`is_org_member`/`can_access_project`) é a autoridade.
- Telas que chamam `/api/integrations/readiness` renovam o token antes e repetem uma vez após 401; `session_expired` é distinto de `invalid_session`. Nenhuma tela trata falha de leitura como lista vazia.
- Radar: `radar_products` vazia é estado vazio verdadeiro (com cadastro manual); erro de sessão/permissão aparece como erro com código seguro, nunca como "nenhum produto".

## 08/12/2026 — Central de Disparo lê o que é do dono

- Campanhas e contatos vêm direto de `dispatch_campaigns`/`dispatch_targets` pelo cliente publicável (RLS `user_id = auth.uid()`); a tela não depende de uma ação `list_campaigns` que a Edge Function não oferece.
- O limite (`daily_cap`) é aplicado no cliente a cada disparo; o que passa do limite continua `queued`, nunca é descartado. Disparar de novo e reenfileirar falhas exigem confirmação porque podem duplicar contatos.
- Leitura de `dispatch_accounts` é restrita a `channel, status, last_checked_at`; `config` (tokens) nunca vai para a tela.
- Regras puras de limite/lote em `src/features/dispatch/plan.ts`; a Edge Function agora conta os envios do dia (UTC) e reduz o lote ao `daily_cap` (ação `list_campaigns` incluída) — o código vale a partir do próximo redeploy.

## 08/12/2026 — Sessão Disparadora Ninja: assistente, não robô

- A plataforma não publica sozinha: a fila (`disparadora_sessions`/`disparadora_items`) é montada no app e a extensão assistente abre o compositor oficial e copia a descrição; o dono escolhe a mídia e confirma o publicar. Cada resultado vira `disparadora_runs`.
- A extensão usa o login já existente no app (token da sessão) + chave publicável; o RLS `user_id = auth.uid()` limita a leitura/escrita ao dono. A service key nunca vai ao navegador nem à extensão. Sem login automático, sem clique automático, sem scraping e sem pedido de entrada em grupo.
- Intervalo entre aberturas é sorteado entre o mínimo e o máximo da sessão e persistido no navegador; "Liberar agora" exige confirmação. Pausar/retomar/parar reflete no app; reabrir a volta preserva o histórico.
- Verdade por canal (matriz em `src/services/publishing-capabilities.ts`): Instagram, Página do Facebook e YouTube têm API oficial e podem rodar no servidor quando o dono conectar o app; TikTok público depende de auditoria; Kwai não tem API orgânica aberta; grupos do Facebook não têm API desde 22/04/2024. Enquanto não houver credencial real, o estado é "aguardando conexão", nunca "conectado".
- Publicar com o notebook desligado só é possível pelo caminho oficial no servidor; a extensão exige o navegador aberto. Nada foi declarado conectado sem teste real.
- Grupos do Facebook: o fluxo "buscar por nicho → pedir entrada → escolher os aceitos" é manual; `organic_groups.join_status` registra o que o dono fez na própria conta e o plano só agenda grupos `member`/`accepted`. A API de grupos não existe desde 22/04/2024, então o app não busca, não entra e não publica sozinho.
