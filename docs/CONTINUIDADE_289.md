# NINJA PROMAX — Continuidade 289, 01/12/2026 UTC

## Estado e escopo

Entrega **parcial com implementação**, não certificação de independência nem finalização de todos os módulos.
Base desta rodada: `a2a6df25de52b81a7e9276727ccf028ac661575f`.
Código validado e salvo: `ceb1ddeb3c41028166862cde8947027f8141b584`.
A string TS2339 relatada não existe no aplicativo e `src/App.tsx` não existe; nenhuma propriedade fictícia de Window foi criada.

Não houve execução de SQL, migration, restauração, mudanças de Auth/Storage/RLS/secrets/conectores/agendamentos/billing/domínio, campanha, mensagem, deploy, merge ou cutover nesta rodada. Login de verificação reutilizou a única conta existente; nenhum usuário de teste criado. A leitura de telas pode registrar preferências locais e fazer as consultas de prontidão já existentes; não equivale a auditoria de ausência de toda escrita interna do aplicativo.

## Implementado e testado offline

1. **Reutilizados, não duplicados**, os adaptadores próprios `google-ads.server.ts` e `google-analytics-search-console.server.ts`, expostos pelo endpoint autenticado existente `/api/integrations/google/sync`.
2. Google Ads direto agora exige `GOOGLE_ADS_DEVELOPER_TOKEN`, além de OAuth, valida ID da conta com consulta oficial e retorna moeda/fuso; corrige `LAST_<n>_DAYS` inventado para intervalo `BETWEEN`; expõe cursor oficial. Não executa mutate nem cria campanhas.
3. GA4 lista propriedades pela Admin API com até 20 páginas de 200, recusa inventário incompleto/cíclico e propriedade não retornada; permite descoberta sem propriedade padrão. Consulta Data API usa `keyEvents` e declara a equivalência do campo legado conversions.
4. Search Console lista `/sites` antes de qualquer consulta, exclui propriedades não verificadas, exige escolha quando há múltiplas e usa somente o identificador exato retornado. Alvo inválido ou sem cobertura não desvia para outra propriedade. Usa dados finais, janela encerrada dois dias antes e paginação 100 linhas com limite de cursor 50.000; a API não promete inventário integral de consultas.
5. Token cifrado só é lido após permissão de gestão do projeto; adaptadores exigem também provedor correspondente e estado elegível. Releitura após renovação mantém projeto/provedor; conexão pendente não entrega token. Lease aplicada na rodada anterior permanece inalterada.
6. Transporte Google com timeout 12 segundos incluindo leitura JSON, redirecionamento manual, HTTP/status preservado, Retry-After numérico ou data interpretado e erros sanitizados. Não há retry automático; 403/429 interrompem a chamada. **Cooldown compartilhado entre workers não foi implementado**; chamadores devem respeitar Retry-After.
7. Cache GA4/Search Console de 15 minutos por usuário/projeto/conexão/propriedade/janela/cursor, deduplicação em voo e revalidação de autorização/propriedade antes de cache hit. Cache é local ao worker, não snapshot durável; reinício/escala podem perder cache. Nenhuma tabela criada.
8. Entrada do endpoint validada com Zod: UUIDs, provedores conhecidos, dias inteiros, IDs e cursors limitados; campos extras como token são recusados. Falha de autorização/consulta não grava erro em conexão escolhida pelo cliente; resposta não expõe erro bruto.
9. Worker legado `/api/organic-publication/worker`, já referenciado no `vercel.json`, aceita GET e POST com o autenticador compartilhado constante; limite 2 itens e resposta no-store. **Não foi invocado autenticado**, pois pode publicar material real.

### Dependências preservadas, ainda não resolvidas

- Pesquisa/planejador (`google-ads.functions.ts`, coletor Radar), Search Console de Meus Sites e Central de primeira parte continuam usando gateway. Nenhum fallback tenta chamada direta com chave de conector; essas chaves não são tokens Google.
- Esta rodada torna o caminho direto mais seguro, **não substitui automaticamente os caminhos atuais**; faltam conexão OAuth própria, escolha de propriedade/conta na Central e teste real antes de troca.
- Webflow, Klaviyo e Canva não foram adicionados ao OAuth sem verificar contratos/PRs e credenciais. PRs #8/#12/#14 e Issue #13 não foram acessados nesta rodada. `0068_oauth_refresh_atomic_lease.sql` é a única entrada 0068 no journal local; não foi duplicada nem reaplicada. Compatibilidade com SQL de PR privado segue não verificada.
- World Bank já tem coletor oficial existente. IBGE, BCB, GDELT, Reddit e marketplaces não receberam novas coletas nesta rodada; nenhum dado ou credencial foi inventado.

## Crons: revisão estática, sem alteração operacional

| Caminho | Contrato local | Evidência/limite |
| --- | --- | --- |
| `/api/cron/ads-control` | GET/POST, autenticador compartilhado | Não executado: pode aplicar controle de campanha. |
| `/api/organic-publication/worker` | GET/POST corrigido, compartilhado, max 2 | Três testes simulados; job de produção não alterado. |
| `/api/public/cron/organic-publication` | GET/POST, compartilhado, max 2 | Claim condicional no status evita dupla aquisição; exatamente uma publicação externa não comprovada. |
| `/api/public/cron/radar-collect` | GET/POST, compartilhado, budget 2,5 s/max 3 passos | Coletas reais e concorrência não executadas. |
| `/api/public/cron/search-console` | GET/POST, compartilhado, até 5 sites | Mantém gateway e snapshots diários; batch só interrompe por mensagem de pausa, 403 exige revisão. |
| `/api/public/cron/project-brain` | GET/POST, compartilhado, até 3 projetos | Indexação real não executada. |
| `/api/public/cron/ninja-vigia` | GET/POST, compartilhado | Não executado; alterações automáticas existentes preservadas. |
| `/api/public/cron/global-intelligence` | GET/POST, compartilhado | Motor real não executado. |

`vercel.json` permanece byte-inalterado: agenda só ads-control diário e worker orgânico diário. Não comprova os seis crons públicos externos. Não consultamos inventário ao vivo dos agendamentos nesta rodada.

Pendências técnicas encontradas no executor orgânico existente: item processando pode ficar preso após queda; chamada externa não tem timeout comum; upload carrega mídia integral em memória; publicar e falhar na persistência pode duplicar uma ação na retomada. Precisam de revisão com contrato de idempotência do provedor, limites de mídia e recuperação persistente, sem prometer exactly-once.

## Validações e SHA

Todas as validações abaixo usam o conteúdo de runtime salvo em `ceb1ddeb3c41028166862cde8947027f8141b584`; testes ocorreram antes do commit com os mesmos arquivos, seguido apenas de documentação. SHA não representa execução no destino independente.

| Validação | Comando/evidência | Resultado |
| --- | --- | --- |
| Direcionados | `bunx vitest run src/routes/api/organic-publication/-worker.test.ts src/services/google-analytics-search-console.test.ts src/services/google-ads.test.ts src/services/google-read-http.server.test.ts src/services/google-sync-input.test.ts src/services/integration-accounts.server.test.ts src/services/integration-refresh-concurrency.test.ts src/services/oauth-refresh-lease.test.ts src/services/intelligence/first-party-collectors.test.ts src/lib/cron-auth.server.test.ts tests/attached-command-guard.test.ts --maxWorkers=2` | 68/68 em 11 arquivos, última execução 02:32:33 UTC. |
| Global | `bunx vitest run --maxWorkers=2` | 1.263/1.263 em 220 arquivos, 17,13 s, início 02:29:30 UTC; sem falhas/pulados reportados. |
| Lint global | `bun run lint` | **Falhou**, 81 erros + 73 avisos; não silenciamos regras nem declaramos gate verde. |
| Lint dirigido | `bunx eslint` nos 11 arquivos novos/refeitos de Google, entrada e worker (incluindo seus testes) | Exit 0. Não substitui lint global. |
| Build | Harness automático, não comando manual | Última entrada observada 02:32:19 UTC: `build OK`. |
| TypeScript | Verificação automática do ambiente | Não foi executado typecheck separado; política do ambiente proíbe build/typecheck manual. Não declarar comando TypeScript standalone aprovado. |
| Diff | `git diff --check` | Exit 0. |
| Chromium | Scripts privados temporários em `/tmp/browser/prompt-289` | Sessão da única conta existente; seis telas reais abertas, sem erro JavaScript ou overflow horizontal; consultas inválidas 401 sem sessão/400 com sessão. |

Observação inicial `/automations` retornou 404 por caminho incorreto do teste; arquivo real é `/automation`, reaberto e verificado com título e h1 corretos. Não criamos rota duplicada.

Telas: `/radar?aba=fontes`, `/conexoes`, `/campaigns`, `/commerce`, `/fabrica`, `/automation`. Radar e Automações aguardados até término de loading; a Central mostrou dados existentes, sem produzir novas métricas. Radar conferido também em 390×844, desktop 1280×800. Layout atual continua com efeitos 3D e mascote; esta rodada não fez reforma visual. Fluxo de login por senha/OAuth, consulta direta Google com conta/propriedade real, compra, produção de PDF, criação de campanha e execução de automação **não verificados**. Navegação autenticada não prova esses fluxos.

Todas as páginas de conteúdo têm head próprio ou `contentHead`; exceção detectada `_authenticated/route.tsx` é layout, não página de conteúdo. Index tem título/descrição/OG/Twitter próprios. Nenhuma mudança SEO.

## Lista objetiva de pendências e ações do Max

### Disponível no código, sem dependência de nova conta
- Consultas diretas Google corrigidas, validação, proteção de token, paginação e falha segura, testes offline acima.
- Contrato HTTP do worker legado corrigido, sem ativação de job novo.
- Lease OAuth previamente aplicada preservada sem duplicação.

### Ainda falta na implementação ou certificação
- Substituir caminhos de gateway por integração própria selecionável, com validação real antes da troca.
- Cooldown/cache duráveis e observabilidade persistente de consultas, recuperação/idempotência dos jobs orgânicos.
- Reconciliar OAuth Webflow/Klaviyo/Canva, novas fontes oficiais e corrigir lint legado.
- Comparação atual de origem/destino, backup restaurado, Auth/Storage/RLS/funções e operação externa: **não verificados nesta rodada**; export não foi recebido/aberto nem restaurado.
- Testes reais dos fluxos de negócio e em aparelho físico; não declarar 100%.

### Dependem do Max/provedor/ambiente
1. Para Google próprio: configurar projeto OAuth oficial e retorno do app, autorizar contas; Google Ads também precisa de developer token aprovado pelo Google. Usar campos seguros, nunca chat/Git. GA4 precisa autorização de leitura, não só Measurement ID. Escolher conta/propriedade explicitamente.
2. Disponibilizar os PRs/SQL antigos para reconciliação, sem importar migration 0068 sobre a existente.
3. Para migração: enviar só inventário sanitizado atual do destino e resumo do verificador local do backup, conforme pacote existente; não enviar backup com usuários/dados/segredos no chat. Validar restauração privada antes de autorizar qualquer virada.
4. Aprovar especificamente mudanças de credenciais/jobs/destino e publicação quando forem necessárias; nenhuma dessas aprovações é presumida por este pedido.
5. Reddit: aprovação oficial antes de automação; marketplaces/Canva/Webflow/Klaviyo: acesso e escopos oficiais válidos, sem contratar plano automaticamente.
6. Testes comerciais/voz/celular real dependem de dados e aparelho; esta rodada não realiza gasto, campanha, mensagem ou compra.

Fontes oficiais consultadas: https://developers.google.com/google-ads/api/rest/auth (OAuth + developer-token obrigatório); https://developers.google.com/google-ads/api/rest/common/search (paginação oficial Search). Não são evidência de credenciais reais do projeto.
