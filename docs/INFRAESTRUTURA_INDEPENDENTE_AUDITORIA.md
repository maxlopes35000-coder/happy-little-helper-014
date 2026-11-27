# NINJA PROMAX — Operação Elite: auditoria de infraestrutura

**Data:** 27/11/2026 UTC. **Escopo:** fase A, leitura da origem e código, observação das publicações, preparação local. **Estado geral: AMARELO.** Não é migração concluída nem auditoria funcional integral.

## Evidências atuais

Consultas SELECT na origem às 03:18–03:24 UTC; catálogo em `docs/auditoria-elite/`. Não foram lidos hashes de usuários, credenciais ou conteúdo privado para os relatórios.

| Item | Origem histórica informada | Origem OBSERVADA agora | Destino histórico informado | Destino agora |
|---|---:|---:|---:|---|
| Tabelas públicas | 131 | 131 | 82 | NÃO VERIFICADO |
| Tabelas com RLS | 131 | 131 | 82 | NÃO VERIFICADO |
| Migrações registradas | 68 | 68 (Drizzle) | não informado | NÃO VERIFICADO |
| Usuários Auth | 1 | 1 | 1 | NÃO VERIFICADO |
| Buckets | 1 | 1, privado | 0 | NÃO VERIFICADO |
| Objetos Storage | 3 | 3 | 0 | NÃO VERIFICADO |
| Funções SQL públicas | 72 | 72 | 18 | NÃO VERIFICADO |
| Tarefas agendadas | 6 | 6 listadas, ativas | 1 | NÃO VERIFICADO |
| Fontes Radar | 24 | 24 | não informado | NÃO VERIFICADO |
| Coleções Radar | 565 | 580 | não informado | NÃO VERIFICADO |
| Países | 250 | 250 | não informado | NÃO VERIFICADO |
| Datas Radar | 501 | 502 | não informado | NÃO VERIFICADO |
| Sinais Radar | 14.980 | 15.327 | não informado | NÃO VERIFICADO |

Outros totais observados: **1.566 colunas, 131 PKs, 250 FKs, 782 constraints, 287 índices, 269 políticas públicas, 92 triggers não internos em public/auth/storage, quatro enums**. Todas as tabelas públicas têm RLS, mas isso não comprova isolamento correto.

Extensões observadas: pg_cron 1.6.4, pg_net 0.20.4, pg_stat_statements 1.11, pgcrypto 1.3, plpgsql 1.0, supabase_vault 0.3.1, uuid-ossp 1.1. O bucket `creator-media` é privado, limite configurado 200 MiB, três objetos; conteúdo binário e downloads não verificados.

Contagens exatas de negócio às 03:24 UTC: customers/orders/campaigns/products/creator_projects/product_builds/production_briefs/factory_memory_items/factory_image_runs/automation_rules = 0; creator_assets = 2; seo_pages = 2; sales_page_versions = 3; ninja_ai_chat_messages = 77. Zero registros não comprova CRUD funcionando. Estatísticas `n_live_tup` também foram lidas, mas NÃO são contagens exatas: diversas tabelas retornaram zero com estatísticas não analisadas. Não usar essas estimativas para reconciliar dados.

## Qual backend está em uso?

| Ambiente | Evidência | Conclusão e limite |
|---|---|---|
| Desenvolvimento Lovable | Variáveis browser/server classificadas como origem; requests autenticados de dashboard/diagnóstico/infraestrutura à origem | **OBSERVADO: origem Cloud**. Não é staging isolado |
| Publicação Lovable | `/auth` HTTP 200; bundle carregado declara URL da origem e conserva fallback do destino | **Configuração browser da origem observada**. Sessão publicada, backend server e fluxo completo não testados |
| Publicação Vercel | `/auth` HTTP 200; bundle contém endereço fallback do destino; página visualmente diferente | **Destino referenciado no bundle**. Não comprova que todas as chamadas usam destino; ambiente server e login não verificados |
| Staging | Branch independente existe e registro GitHub de Preview da Vercel | Preview de código não comprova banco isolado; **NÃO VERIFICADO** |

Não existe evidência suficiente para afirmar que origem e destino são equivalentes. Não houve troca de endpoint.

## Divergências de configuração

1. `src/config/public-backend.ts` preenche silenciosamente as variáveis ausentes com a origem; preenchimento campo a campo pode misturar projetos quando configuração parcial é fornecida.
2. `src/integrations/supabase/client.ts` é gerado e contém fallback do destino, mas prioriza variáveis browser/server. Não foi editado.
3. `supabase/config.toml` aponta ao destino, enquanto runtime do sandbox usa origem. Arquivo gerado, preservado.
4. `drizzle.config.ts` usa `LOVABLE_DB_MIGRATION_URL`; presença dessa variável não constatada neste sandbox. Não executar ferramenta de migração até declarar alvo.
5. `vite.config.ts` escolhe preset Vercel por `VERCEL`, Railway por `RAILWAY_ENVIRONMENT`, Cloudflare pelo wrapper; backend não recebe declaração explícita dev/staging/prod.
6. MCP usa `VITE_SUPABASE_PROJECT_ID` como issuer e runtime server para consultas. Divergência browser/server pode quebrar token/audience. Discovery confia em headers encaminhados com premissa de hospedagem Lovable; revisar confiança atrás da Vercel antes de transferir.
7. `vercel.json` possui dois crons antigos: ads-control e organic-publication/worker. Este worker só aceita POST, enquanto Vercel Cron chama GET. Não corrigido/desativado nesta fase, pois pode mudar automações de produção.
8. A tabela de histórico atual é `drizzle.__drizzle_migrations` (68 registros). `supabase_migrations.schema_migrations` não existe na origem. Inspeção oficial de reconciliação respondeu que há revisões demais para estabelecer histórico único; nenhuma reparação aplicada.
9. Há **90 arquivos SQL em drizzle/migrations e 23 em supabase/migrations** (113 arquivos nesses diretórios), 68 entradas no journal. Arquivos SQL não equivalem a migrações aplicadas. A busca recursiva mais ampla contou 179 arquivos, incluindo subdiretórios/metadados; não confundir com 179 migrações SQL.

## GitHub e Vercel

Branch informada confirmada pela API GitHub: `infra/independencia-cloud-2026-11-18`, commit `a7269c3b`, sem proteção de branch no retorno. Checkout Lovable atual: `main`, base `70a1561c`.

GitHub registra Vercel Production em 26/11/2026 16:59:21 UTC para `70a1561c`; registra Preview em 18/11 para branch independente. Isso comprova integração GitHub/Vercel, não sucesso funcional ou configuração de banco. Nenhuma branch foi trocada nem mesclada.

**Atenção:** salvar commits no repositório pode disparar publicação automática já configurada na Vercel. Esta fase não chamou ferramenta de publicação nem alterou esse vínculo; não é possível garantir que o pipeline existente não reconstrua a publicação ao sincronizar código. Para exigir janela sem reconstruções, o dono precisa controlar essa automação antes da fase de alterações runtime.

## Segurança: achados, não correções cegas

Linter: **65 achados de segurança/configuração** (7 informativos, 58 avisos), mais recomendações de desempenho separadas. Categorias: sete tabelas RLS sem política, pg_net em public, 23 funções definer com permissão anon, 34 com permissão authenticated. Há 129 recomendações de FKs sem índice no relatório de desempenho.

- Tabelas sem política incluem segredos/estados internos: bloqueio intencional de usuário em vários casos; NÃO abrir RLS para remover aviso.
- As 23 funções anon sinalizadas são triggers: não podem ser invocadas normalmente como RPC fora do contexto de trigger. Revisão de privilégios é necessária, mas o aviso não demonstra acesso anônimo a segredos.
- A única função definer pública não-trigger executável por anon encontrada é `sales_page_track`, destinada a eventos públicos de páginas publicadas. Validar seus limites antes de mudar grant.
- Funções autenticadas exigem revisão das verificações internas de papel/projeto; não revogar cegamente, pois poderia quebrar operações existentes.
- `creator_assets_storage_path_scope` está `NOT VALID`; novas escritas podem ser protegidas, mas linhas antigas não foram integralmente validadas. Não executar VALIDATE antes de revisão dos registros.
- Chaves administrativas presentes apenas como variáveis server; valores não exibidos. Fontes gratuitas configuradas não comprovam que a conta do provedor está no plano grátis.

## Qualidade por capacidade (não por existência de código)

VERDE = capacidade específica funcionando e testada; AMARELO = parcial/dependência ou validação incompleta; VERMELHO = ausente/quebrado. Não aplicar verde ao módulo inteiro por uma leitura.

| Capacidade | Estado | Evidência / pendência |
|---|---|---|
| Leitura do catálogo da origem | VERDE | SELECT reais, contagens e metadados preservados |
| Abertura autenticada dashboard/Radar/diagnóstico/infraestrutura | VERDE para abertura somente | Chromium na conta existente, quatro HTTP 200, sem erros JS; screenshot inspecionada |
| Login e logout completos | AMARELO | Sessão autorizada restaurada; senha, logout e recuperação não exercitados |
| RLS/CRUD dos módulos | AMARELO | Catálogo lido; testes multi-identidade e escritas somente no futuro staging |
| Storage | AMARELO | Bucket/contagem; arquivos não baixados/restaurados |
| Campanhas/CRM/vendas/automações | AMARELO | Código/tabelas presentes; sem operações reais nesta fase |
| APIs e funções de negócio | AMARELO | Mapa estrutural; contratos e cargas reais pendentes |
| Radar e globo | AMARELO como módulo completo | Abertura autenticada, dados reais contados; coleta/scores/camada inteira não reexecutados |
| Firebase push | VERMELHO | Conector disponível, nenhuma conexão Firebase cadastrada |
| Backup restaurável confirmado | VERMELHO | Nenhum arquivo exportado/restaurado nesta fase |
| Migração/cutover | VERMELHO | Não executados; bloqueados por backup, comparação e autorização |

Nenhum envio, geração IA, compra, upload, exclusão ou mudança de permissões executado. Demais módulos permanecem preservados, não revalidados integralmente nesta rodada.

## Implementado com segurança nesta fase

- Auditoria local `bun scripts/infra-audit.ts`: imprime somente rótulos de alvos, acusa ausência de declaração esperada, retorna código 2 quando há pendência; não conecta ou altera serviços.
- Regras puras `infrastructure-audit.ts`: qualidade por evidência, divergência de backend, contagens sem preencher ausências e bloqueios de cutover.
- 16 testes novos; **30 testes selecionados passaram** na última rodada em quatro arquivos, incluindo backend, navegação e proteção de comandos fictícios.
- Nenhum import dessas regras foi adicionado ao runtime: não mudam páginas, login ou endpoints de produção.
- Todos os content routes TSX examinados possuem head; único arquivo sem head é layout `_authenticated/route.tsx`, não página de conteúdo. Metadados não modificados.

## O que exige participação do dono

1. Captura da tela de Configurações da origem, sem credenciais, para localizar a exportação na sua interface. Resposta recebida: pode enviar; captura ainda não recebida.
2. Iniciar exportação oficial e guardar o arquivo fora do projeto/GitHub; baixar os arquivos privados do Storage em local seguro. Não enviar export Auth no chat nem versionar hashes.
3. Autorizar acesso somente leitura ao destino por meio seguro ou fornecer inventário SEM dados/segredos; não substituir conexão Cloud apenas para auditar destino.
4. Confirmar ambiente staging isolado e autorização de restauração nele; nunca restaurar sobre o destino existente sem backup próprio.
5. Fornecer acesso autorizado à configuração Vercel e, na fase Firebase, completar cartão seguro de conexão. Não pedir chaves em mensagens.

Próxima etapa: validar caminho de exportação, inventário ao vivo do destino e restauração isolada; depois preparar mudanças runtime explícitas e reversíveis. Relatórios complementares nos quatro documentos obrigatórios.
