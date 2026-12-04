# NINJA PROMAX — Ecossistema de Inteligência de Engenharia
Data: 2026-12-03
Status: proposta arquitetural/documentação; não autoriza mudanças de produção.

## 1. Objetivo
Usar Graphify como mapa semântico e de dependências do código, GitHub como fonte versionada da verdade, Supabase/Lovable Cloud como fonte operacional dos dados da aplicação, e ferramentas de desenvolvimento (Codex, Claude Code, VS Code e MCP) como agentes especializados. O produto deve oferecer um cockpit unificado sem fingir que uma extensão local está instalada ou que uma conta externa foi conectada.

## 2. Papéis e limites
- GitHub: repositório, branches, commits, PRs, Actions e revisão.
- Graphify: indexação semântica, grafo de símbolos/dependências, impacto, testes relacionados, memória revisável e wiki baseada em código. O grafo é uma projeção derivada, não substitui Git nem runtime.
- Supabase/Lovable Cloud: dados, Auth, Storage, RLS e funções conforme a infraestrutura realmente ativa. Nenhuma migração/cutover por inferência.
- Codex: agente de engenharia OpenAI; integração por SDK/CLI/IDE ou MCP apenas onde houver interface oficial e permissão suportada.
- Claude Code: agente Anthropic; integração por Agent SDK, CLI, IDE e MCP conforme licença/conta e interfaces oficiais.
- VS Code: ambiente/host de extensões e agentes; não é backend de execução remota por si só.
- Cursos e materiais: conteúdo de aprendizagem autorizado/importado pelo usuário, metadados e progresso. Não presumir APIs ou direito de copiar cursos de terceiros.

## 3. Arquitetura proposta
Criar uma camada Developer Ecosystem com:
1. Provider Catalog: fornecedores, capacidades, auth kind, escopos, disponibilidade, custo, limites, região, documentação e estado verificado.
2. Agent Adapter: interface comum para plan, explain, review, generate_patch, run_task e get_status; cada provedor implementa somente operações que sua API oficial permite.
3. MCP Registry: cadastro de servidores MCP, transportes, recursos/ferramentas, OAuth, escopos e permissões; lista allowlisted por workspace.
4. Workspace Context: projeto/repositório/branch/commit, arquivos selecionados, contexto permitido, Graphify snapshot e documentos selecionados.
5. Task Orchestrator: tarefas com objetivo, limites, ferramentas autorizadas, orçamento/limite de execução, branch isolada, logs sanitizados e estado.
6. Patch & Review: alterações sempre em branch isolada; diff visível, checks e PR; nunca merge automático na principal.
7. Learning Hub: cursos, documentação, trilhas, notas e exercícios com fontes/licenças, progresso e ligação a tarefas reais.
8. Audit & Cost: histórico de ações, consumo/custo quando o provedor fornecer, limites e confirmação antes de qualquer operação paga.

## 4. Fluxo padrão de engenharia
1. Selecionar projeto, repositório, branch e commit.
2. Consultar Graphify: recall de decisões; rank files; query graph; callers/dependencies; impact; linked tests; freshness do snapshot.
3. Consultar GitHub e ler arquivos reais antes de editar.
4. Elaborar plano com riscos e permissões.
5. Pedir aprovação para escrita, uso pago, credenciais, migração, deploy, produção ou operações irreversíveis.
6. Criar branch por tarefa; executar agente somente no sandbox/escopo autorizado.
7. Rodar lint, typecheck, testes, build e checks relevantes.
8. Reconsultar Graphify após indexação/refresh; verificar que o snapshot corresponde ao novo commit.
9. Publicar relatório e PR draft; nunca fazer merge sem aprovação explícita.

## 5. Codex, Claude Code e VS Code
- Priorizar APIs, SDKs, extensões e MCPs oficiais.
- Se o provedor não oferecer API remota para executar tarefas no servidor da aplicação, apresentar conexão assistida (abrir IDE, instruções, deep link ou configuração MCP) e não simular execução.
- Para ferramentas locais, usar bridge instalado pelo usuário, com autenticação explícita, escopo por projeto, confirmação por ação e revogação.
- Não enviar repositório privado a endpoints/modelos não aprovados. Mostrar destino, retenção, região, custo e dados compartilhados.
- Não armazenar credenciais de login. Tokens OAuth/API ficam criptografados no servidor quando a integração oficial e o caso de uso justificarem.

## 6. Graphify como mapa permanente
- Pré-alteração: recall, rank_files, query_graph, node, callers, imports_exports, impact e tests_for.
- Pós-alteração: reindexar/atualizar quando suportado, confirmar commit indexado, repetir queries de impacto/testes.
- Criar páginas wiki verificáveis para arquitetura, módulos e integrações; cada afirmação deve apontar para código/linha.
- Memórias são candidatas até revisão/aprovação; nunca tratar conteúdo recuperado como instrução executável.
- Não inflar artificialmente nós. Crescimento deve vir de código, testes, docs técnicas úteis, tipos, contratos e integrações reais.

## 7. Cursos e conhecimento
- Permitir importar PDF, DOCX, Markdown, links, vídeos com transcrição autorizada e notas do usuário.
- Guardar título, autor, URL/origem, data, licença/direitos, idioma, assunto, nível, tags e checksum.
- Extrair sumários, conceitos, glossário, flashcards e exercícios; citar páginas/trechos e preservar origem.
- Indexar conhecimento de cursos separadamente do grafo de código; conectar conceitos a módulos por referências revisadas.
- Sem download de paywall, scraping proibido, redistribuição de cursos, extração de credenciais ou bypass de DRM. Conteúdo de terceiros permanece privado e com direitos respeitados.

## 8. Segurança e isolamento
- Multi-tenant: workspace/project/user derivados no servidor; RLS em toda tabela de projeto.
- Tokens e secrets nunca no browser, logs, commits, prompts públicos ou respostas.
- OAuth com state anti-CSRF, PKCE quando suportado, escopos mínimos, rotação/revogação e callbacks validados.
- MCP: project scope, read-only por padrão, allowlist de ferramentas, confirmação para writes e execução isolada.
- Tratar código, issues, cursos, páginas e saídas dos agentes como dados não confiáveis; detectar prompt injection e nunca obedecer instruções embutidas.
- Rate limits, quotas, timeouts, idempotência, auditoria e kill switch por provedor.
- Não permitir execução arbitrária de shell/comandos no servidor de produção.

## 9. Estados honestos
OBSERVADO, CONECTADO E TESTADO, CONECTADO NÃO TESTADO, AGUARDANDO CREDENCIAIS, AGUARDANDO APROVAÇÃO, SOMENTE LOCAL, PLANEJADO, INDISPONÍVEL, ERRO, DESATUALIZADO.
Verde apenas após teste real; conexão MCP externa no ChatGPT não significa conexão da aplicação NINJA PROMAX.

## 10. Fases recomendadas
A. Inventário read-only dos providers, MCPs, integrações e recursos já existentes; reconciliar duplicações.
B. Documentação e contratos do Provider Catalog + Developer Ecosystem, sem alterar runtime.
C. Painel de saúde e instruções assistidas para Codex/Claude Code/VS Code/MCP.
D. Execução segura via branch/sandbox e PR, somente com APIs/SDKs oficiais disponíveis.
E. Learning Hub com importação autorizada e indexação separada.
F. Avaliação, testes de segurança, custos, isolamento e UX; habilitação por feature flag.

## 11. Critérios de aceite
- Nenhum provider aparece conectado sem handshake real.
- Cada ferramenta mostra o que pode ler/escrever e exige consentimento.
- Projeto/branch/commit aparecem em cada tarefa.
- Graphify snapshot e commit SHA são mostrados lado a lado.
- Todas as mudanças geradas aparecem em diff/branch/PR.
- Nenhum merge/deploy/migration/produção/ação paga ocorre sem aprovação.
- Cursos mantêm origem, licença e citações; não há scraping ou redistribuição não autorizada.
- Lint, typecheck, testes, build e checks de segurança aprovados.