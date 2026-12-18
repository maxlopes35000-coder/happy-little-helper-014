# NINJA PROMAX — auditoria de independência

**30/11/2026 UTC · prompt-287 · somente leitura operacional**

Código auditado: `dbcd37a2f46e4e7a3394bcd0430a88fa38b08a09`. Repositório informado pelo proprietário: `maxlopes35000-coder/happy-little-helper-014`. Hospedagem externa existente: `https://happy-little-helper-014.vercel.app`. Destino: backend independente já existente, região sa-east-1 informada pelo proprietário. Nenhum projeto novo foi criado.

## 1. Resultado executivo

**INDEPENDÊNCIA NÃO CONCLUÍDA.** A Vercel entrega HTML das páginas `/` e `/auth` com HTTP 200. Isso comprova disponibilidade pública dessas páginas, **não** comprova login, consultas, armazenamento, execução de funções, versão publicada ou isolamento da Lovable Cloud.

Existem três bloqueios concretos no código:

1. **Conectores Google continuam no gateway Lovable:** Ads, Search Console, GA4 e verificação de credenciais usam `connector-gateway.lovable.dev` e `LOVABLE_API_KEY`. Levar o código para Vercel não substitui esses serviços. Credenciais de conector não equivalem a OAuth direto do Google.
2. **Risco de alvos mistos:** `vite.config.ts` injeta o backend original quando faltam variáveis públicas; o cliente gerado tem fallback externo; os clientes de servidor usam variáveis próprias. O modo Google considera a variável pública, não o endereço final resolvido pelo cliente. Falta comprovar que navegador, servidor, Auth e MCP apontam para o mesmo destino em cada ambiente.
3. **Cron Vercel incompatível:** `vercel.json` agenda `/api/organic-publication/worker`, mas a rota só define `POST`; Vercel Cron chama `GET`. As seis rotas `/api/public/cron/*` não estão nesse arquivo. Não executei nenhuma tarefa nem alterei agendas.

O catálogo da origem foi reconferido por SELECT. O destino não foi consultado por um canal administrativo autorizado nesta rodada. **Não há evidência suficiente para dizer que toda a aplicação funciona exclusivamente fora da Lovable.**

## 2. Método, cobertura e limites

- Leitura de configuração, clientes, login, middleware, MCP, IA, conectores, crons, webhooks e pacote de migração existente.
- Varredura estática de **740 arquivos**, excluindo testes, árvore de rotas gerada e tipos gerados: **1.404 referências diretas classificadas**, **239 entradas de funções/rotas**, **795 referências literais a tabelas/RPCs** e **68 nomes de variáveis**. São contagens de referências, não recursos únicos nem funções testadas.
- Grafo conservador de imports literais locais para dependências indiretas. Comentários podem gerar referências; imports computados, chamadas construídas dinamicamente e funções não exportadas não são enumerados integralmente. Uma dependência transitiva é exposição potencial, não prova de chamada em execução.
- GET de `/` e `/auth` nas duas hospedagens, sem sessão e sem chamadas deliberadas a endpoints de tarefas, pagamentos ou geração IA.
- Duas consultas SELECT sanitizadas na origem: catálogo agregado e contagens Auth/Storage. Não consultei usuários individuais, tokens, valores de segredos, conteúdo de arquivos ou banco de destino.
- Nenhuma auditoria atual de permissões da conta Vercel/GitHub, deploy logs, env remoto, escopos OAuth, faturas, políticas de Auth ou execução de Edge Functions. Esses itens permanecem não verificados.

### Artefatos desta auditoria

| Arquivo | Conteúdo |
|---|---|
| `manifesto.json` | HEAD, cobertura estática e resultados HTTP |
| `dependencias-diretas.csv` | Arquivo/linha/categoria de dependência; sem trechos que possam conter chaves |
| `funcoes-e-rotas.csv` | Símbolos exportados/rotas e categorias diretas/transitivas |
| `referencias-backend.csv` | Chamadas literais `.from()` e `.rpc()` por arquivo/linha |
| `variaveis-ambiente.csv` | Nomes e locais de leitura; nunca valores |
| `VALIDACAO.md` | Testes executados, evidências e limitações |

O inventário é mapa de revisão, não executor de migração. Identificadores públicos internos do backend e dados pessoais não são reproduzidos neste relatório.

## 3. Matriz de dependências

**VERDE:** o teste descrito foi observado, apenas naquele escopo. **AMARELO:** preparação ou evidência parcial, funcionamento externo não verificado. **VERMELHO:** bloqueio concreto ou dependência operacional obrigatória ainda não substituída. Nenhuma linha verde abaixo certifica o SaaS inteiro.

| Dependência/escopo | Estado | Evidência | Próximo gate |
|---|---|---|---|
| Vercel, HTML `/` e `/auth` | VERDE — somente HTTP/HTML | 200, títulos NINJA PROMAX observados nesta rodada | Login e funções reais no destino; confirmar versão |
| Origem, HTML `/` e `/auth` | VERDE — somente HTTP/HTML | 200; catálogo original continua acessível | Manter disponível, não desligar |
| GitHub como fonte oficial | AMARELO | Histórico Git local e código versionado; repo informado | Confirmar branch/commit do deploy externo sem mudar sincronização |
| Preset Vercel | AMARELO | `vite.config.ts` usa Nitro `vercel` quando `VERCEL` está presente | Build externo, SSR, assets e funções na mesma revisão |
| Wrapper de build Lovable | AMARELO | `@lovable.dev/vite-tanstack-config` + MCP plugin | Dependência de pacote não é cobrança por chamada; portabilidade deve ser testada |
| Banco, RLS, funções e dados externos | AMARELO — NÃO VERIFICADO | Catálogo externo/equivalência indisponíveis | Comparação semântica e integridade, não só totais |
| Alvo único navegador/servidor/Auth | VERMELHO — gate aberto | Fallbacks diferentes e env públicos/privados separados | Confirmar alvo efetivo; ausência de env externo deve bloquear homologação |
| E-mail/senha e recuperação | AMARELO | Cliente padrão e URLs configuráveis existem | Conta real, renovação, logout e recuperação no destino; sem alterar usuários agora |
| Google login | AMARELO | Modo nativo externo implementado | OAuth/callbacks e destino efetivo comprovados; configuração depende de autorização |
| Search Console, GA4, Ads | VERMELHO — dependência Lovable | URLs gateway e headers no servidor | Adaptadores oficiais diretos + OAuth próprio e testes reais |
| Fontes e Saúde/Central de Autorizações | AMARELO | Central existe; verificação de algumas conexões usa gateway | Readiness direto por provedor, sem verde por chave presente |
| IA texto, imagem, transcrição | AMARELO | Groq/Cloudflare em rotas próprias; sem gateway Lovable nesses caminhos revisados | Credenciais, modelos, limites e resultados reais na Vercel; não gerar nesta auditoria |
| Cérebro GitHub | AMARELO | GitHub API + índice privado + cifra no servidor | Preservar chave de cifra por canal seguro ou reconectar com autorização |
| Storage privado e mídia | AMARELO | Origem tem 3 arquivos; clientes usam backend | Binários, hashes, caminhos, URLs antigas e acesso isolado no destino |
| Crons Vercel | VERMELHO — incompatibilidade | Worker POST-only agendado como GET; seis public/cron ausentes | Métodos/agendas/segredos/cotas + execução única, após autorização |
| Stripe/inbound webhooks e checkout | AMARELO | Rotas próprias e guardrails existentes | Testes autorizados de assinatura, valor/moeda, replay e leitura do pedido |
| MCP/OAuth | AMARELO | SDK, issuer derivado do project ref, cliente com token usuário | Issuer/audience/PKCE, isolamento e cabeçalhos de chave opaca |
| Edge Function legada | AMARELO — histórico | Pasta `supabase/functions/payment-webhook` ainda existe | Inventário do que está de fato implantado e chamado; não apagar fonte legada |
| Assets hospedados fora da Vercel | AMARELO | Ponteiros/URLs no repositório | Inventariar hospedagem/licenças e testar carregamento; código no Git não copia mídia |
| Backup e rollback sem perda | AMARELO — NÃO VERIFICADO | Inventários e verificador existem | Backup restaurável, binários e reconciliação de escritas pós-virada |

## 4. Banco, relacionamentos, segurança e Storage

### Origem reconferida às 13:07:15 UTC

| Objeto | OBSERVADO na origem | Destino externo |
|---|---:|---|
| Tabelas `public` / RLS habilitada | 131 / 131 | NÃO VERIFICADO |
| Views `public` | 1 | NÃO VERIFICADO |
| Funções `public` / `private` | 72 / 5 | NÃO VERIFICADO |
| Triggers `public` / Auth não internos | 80 / 1 | NÃO VERIFICADO |
| Políticas `public` / Storage | 269 / 4 | NÃO VERIFICADO |
| FKs `public` / índices `public` | 250 / 287 | NÃO VERIFICADO |
| Contas Auth | 1 | NÃO VERIFICADO |
| Buckets / bucket privado `creator-media` | 2 / 1 | NÃO VERIFICADO |
| Objetos `creator-media` / bytes | 3 / 2.009.538 | NÃO VERIFICADO |

RLS habilitada não prova isolamento correto. Algumas tabelas internas ficam sem política para sessões comuns; isso é fail-closed, não defeito a corrigir automaticamente.

### Mapas nominais e definições já existentes

- `docs/migracao/pacote-piyqaj/01_INVENTARIO_E_COMPARACAO.md`: 131 tabelas, níveis topológicos, colunas, FKs, políticas/triggers por tabela e 77 funções nomeadas. **As contagens de linhas são histórico da leitura daquele arquivo, não foram atualizadas nesta auditoria.** Os números do destino informados anteriormente não são evidência atual.
- `docs/auditoria-elite/origem-catalogo-estrutural.txt`: catálogo estrutural histórico sanitizado.
- `docs/auditoria-elite/origem-politicas-metadados.txt` e `origem-triggers.txt`: metadados históricos de permissões e triggers.
- `docs/migracao/pacote-piyqaj/sql/05_chaves_estrangeiras.sql`: definições candidatas de FKs; dependências Auth e autorreferências exigem carga ordenada.
- `sql/06_funcoes.sql`, `07_triggers.sql`, `08_rls_politicas.sql`, `09_storage.sql`: material candidato, **não autorizado para execução**. `06_funcoes.sql` usa `CREATE OR REPLACE FUNCTION`: pode sobrescrever assinatura existente. O rótulo antigo “100% aditivo” não elimina esse risco.
- `drizzle/migrations/meta/_journal.json`: 68 entradas. SQLs fora do journal e pasta legada `supabase/migrations/` não devem ser aplicados integralmente no destino.

Os totais atuais coincidem com a origem histórica nesses objetos; isso **não** comprova igualdade de corpos, defaults, grants, índices, dados ou destino. Não transferir Auth por cópia genérica de tabelas gerenciadas; preservar UUIDs, vínculos e fluxo oficial aprovado. Não usar desativação de triggers/RLS como atalho.

Storage deve ser validado separadamente do banco: preservar binários, caminhos, MIME, checksums e acesso privado. O bucket temporário de exportação não é mídia funcional do aplicativo. Backups/hashes de senha/credenciais não devem entrar no GitHub ou chat.

## 5. Arquivos e serviços a adaptar ou validar

**Nenhum destes arquivos de runtime foi alterado nesta rodada.** Clientes gerados são somente inspeção: qualquer ajuste futuro deve respeitar o mecanismo de geração/configuração, não editar manualmente.

| Arquivo/grupo | Trabalho futuro necessário |
|---|---|
| `vite.config.ts`, `src/config/public-backend.ts` | Manter origem; validar preset externo e impor gate de env completo na homologação externa; evitar fallback silencioso |
| `src/integrations/supabase/{client.ts,client.server.ts,auth-middleware.ts,auth-attacher.ts}`; `src/start.ts` | Confirmar mesmo alvo efetivo; preservar bearer, verificação do usuário e CSRF; configurar sem editar gerados |
| `src/lib/auth-provider-mode.ts`, `src/components/entry/LoginPanel.tsx` | Confirmar resolução de modo/alvo, callback e retorno após sessão; padrão sem env pode divergir do fallback externo do cliente |
| `src/integrations/supabase/previewAuthStorage.ts` | Fora do editor usa armazenamento local; testar renovação, restrição de cookies/storage e ausência de dependência do broker |
| `src/lib/first-party-analytics.server.ts` | Substituir transporte gateway por Search Console/GA4 oficiais; preservar propriedade explícita, paginação, cache, quotas e estados honestos |
| `src/lib/search-console.server.ts` | Retirar dependência operacional gateway do coletor legado com o mesmo contrato de erro/proveniência |
| `src/lib/google-ads.functions.ts`, `google-ads-research.server.ts`; `src/services/radar/collectors.ts` | OAuth/credenciais oficiais do Ads e revisão do collector; sem envio de campanhas/gasto sem aprovação |
| `src/services/integration-readiness.server.ts` | Verificação direta oficial; não transportar `verify_credentials` Lovable como se fosse API do provedor |
| `src/services/integration-accounts.server.ts`, `src/routes/api/integrations/*` | Conferir apps OAuth, callbacks, refresh tokens, cifra e scopes; credenciais não migram com código |
| `vercel.json`, `src/routes/api/organic-publication/worker.ts`, `src/routes/api/public/cron/*`, `src/lib/cron-auth.server.ts` | Corrigir plano GET/POST, escolher agendador autorizado e garantir um executor; não ativar agendas agora |
| `src/config/public-site-url.ts` e consumidores | Configurar URL pública por ambiente quando autorizado; fallback publicado fica intacto; não usar domínio ainda não adquirido |
| `src/lib/mcp/{index.ts,supabase.ts}`, `src/routes/mcp.ts`, rota well-known | Validar issuer e token no mesmo backend, aceitação de chave opaca e isolamento; SDK não prova autonomia |
| `src/lib/free-ai.server.ts`, `creator-ai.server.ts`, `project-brain.server.ts` | Credenciais externas/cifra, modelos e limites por ambiente; evitar erro bruto com informação privada; testes reais só aprovados |
| `src/routes/api/public/webhooks/*`, serviços de pagamentos e checkout | Migrar URL/configuração depois dos gates; verificar assinatura/replay e financeiro fail-closed |
| `creator-media` e referências em `creator_assets`, projetos e documentos | Copiar binários somente com autorização; revisar URLs absolutas/signed URLs e preservar caminhos |
| `.github/workflows/*`, em especial `c16-database-backup.yml` | Confirmar segredos/runs/retenção por canal seguro; workflow legado não prova export/restore Cloud |

O CSV `funcoes-e-rotas.csv` amplia esse mapa para símbolos e rotas com dependências transitivas. Chamadas via `supabaseAdmin` dependem do **backend configurado**, não obrigatoriamente de uma API proprietária Lovable; ainda exigem configuração e testes reais. Funções puras/PDF/editor no navegador são portáveis no código, mas não foram todos exercitados nesta rodada.

## 6. Variáveis por ambiente — somente nomes

### Browser/build, públicas

- `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`: definir o mesmo destino explicitamente em build externo. Chave pública não concede acesso sem RLS.
- `VITE_AUTH_PROVIDER_MODE`: escolher modo externo somente no ambiente autorizado.
- `VITE_PUBLIC_SITE_URL`: origem HTTPS daquele ambiente; nunca domínio hipotético.
- `VITE_LOVABLE_CONNECTOR_GOOGLE_ANALYTICS_API_KEY`: caminho legado de Measurement ID; **não** inserir token OAuth/segredo aqui. Tracking ≠ leitura GA4.

### Servidor da hospedagem externa

- Obrigatórios para dados/Auth: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`; operações privilegiadas precisam da credencial de serviço **do destino**, armazenada no servidor. A credencial equivalente da Lovable Cloud não está disponível ao proprietário e não deve ser solicitada.
- Origem pública e jobs: `PUBLIC_SITE_URL`, `CRON_SECRET` ou `NINJA_INTEGRATION_CRON_SECRET`. `LOVABLE_CRON_SECRET` e sua anterior são compatibilidade da origem; não replicar automaticamente.
- Cifra: `NINJA_INTEGRATION_ENCRYPTION_KEY`. A presença de linhas cifradas não comprova que podem ser decifradas no destino. Se a chave original não puder ser portada por canal seguro, reconectar/reemitir mediante autorização; nunca inventar uma chave compatível.
- IA revisada: `GROQ_API_KEY`, `GROQ_MODEL`, `GROQ_LIGHT_MODEL`, `GROQ_VISION_MODEL`, `GROQ_WHISPER_MODEL`; `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_AI_MODEL`, `CLOUDFLARE_VISION_MODEL`. Modelos opcionais em código não autorizam habilitar outro provedor ou enviar código privado.
- Pagamentos quando aprovados: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`; nomes de Mercado Pago/Zypher e outros constam no CSV. Não configurar nem testar cobrança real agora.
- Google direto: apps OAuth/client ID/client secret/refresh tokens e escopos por produto; Ads também exige acesso de desenvolvedor/conta. **Não há prova de transporte direto completo para GSC/GA4/Ads só porque esses nomes ou callbacks existem.**
- Demais provedores: segredos oficiais conforme o adapter e permissões. `LOVABLE_API_KEY` + `GOOGLE_*_API_KEY` usados pelo gateway atual não devem ser confundidos com credenciais diretas.

### GitHub Actions / pipelines

`SUPABASE_DB_URL`, `BACKUP_ENCRYPTION_KEY` aparecem no workflow histórico. Valores e disponibilidade não foram inspecionados. Não executar dump completo nem workflow de restauração nesta rodada; exportação oficial e validação local são separados.

O CSV enumera leituras literais; algumas chaves vêm de nomes calculados/configuração, portanto a lista não é um `.env` pronto. `DEV` é flag do Vite, não segredo. Não preencher valores a partir deste relatório; nunca usar prefixo `VITE_` para segredos.

## 7. Migração em etapas e gates objetivos

| Etapa | Ação planejada | Aprovação/teste para avançar |
|---|---|---|
| 0 — preservar | Manter origem, repositório e destino existentes intactos | Inventário de ambientes, responsáveis e versão; nenhuma virada implícita |
| 1 — comparação read-only | Obter catálogo sanitizado do destino e cotejar definições | Tabelas/colunas/defaults, grants/RLS, funções/corpos, triggers, FKs, Auth/Storage e conflitos nomeados; discrepâncias resolvidas |
| 2 — recuperação | Validar export local e mídia; planejar ensaio isolado sem criar projeto agora | Restore autorizado e comprovado, checksums e recovery funcional; backup do destino atual antes de escrita |
| 3 — adapters/ambiente | Preparar branch e credenciais próprias; substituir gateways | Zero gateway Lovable nos caminhos autorizados; alvo browser/servidor/Auth/MCP único; env ausente bloqueia teste externo |
| 4 — schema/dados/Auth/Storage | Aplicar somente diff revisado, com autorização específica | Preservação de objetos extras, UUIDs, contagens e conteúdo; FKs válidas; testes allow/deny RLS; todos os arquivos verificados |
| 5 — homologação existente | Deploy de teste autorizado na hospedagem já existente, sem trocar produção | Mesma revisão Git; SSR/assets; login/renovação/logout/recuperação; funções e leituras reais de módulos |
| 6 — operações | Exercitar jobs, IA e webhooks aprovados, com dados mínimos e controle financeiro | Assinaturas inválidas rejeitadas, replay sem duplicação, pedido lê valor/moeda corretos; cron executa uma vez; GSC/GA4 propriedade explícita e quota/cache; MCP isolamento |
| 7 — cutover | Janela aprovada; alterar URLs externas/agendas só nesse momento | Todos os gates anteriores + autorização explícita; monitoramento/reconciliação e responsável por rollback |
| 8 — retenção | Manter origem até período de estabilidade aprovado | Evidência de ausência de chamadas obrigatórias à Lovable e recuperação testada; desligamento exige outra autorização |

**Rollback não é apenas voltar a URL.** Se houve novas escritas no destino, retornar à origem sem reconciliá-las pode perder pedidos, registros e arquivos. Planejar congelamento controlado/reconciliação por IDs, deduplicação de webhooks, continuidade de sessões e suspensão de um dos agendadores. Não ativar dois consumidores operacionais simultaneamente. Nenhum rollback/cutover foi executado.

### Operações que exigem aprovação do proprietário

- Acesso administrativo autorizado ao destino e configuração de apps/escopos OAuth.
- Qualquer escrita de schema/dados, manipulação de Auth/usuários/Storage/RLS/funções/triggers ou transferência de chaves cifradas.
- Segredos na Vercel, alteração de workflows, agendas, callbacks/webhooks e deploy externo.
- Geração IA, chamadas com custos, campanhas, pagamentos e testes comerciais reais.
- Domínio/DNS/canônico, cutover, rollback operacional, billing e desligamento de infraestrutura.

Nenhuma dessas aprovações decorre automaticamente do pedido de auditoria.

## 8. Custos e conclusão

Sair da hospedagem Lovable não remove gateways, hospedagem de mídia ou recursos Cloud ainda usados. Código de IA sem gateway Lovable não prova tarifa zero do provedor. Vercel, banco externo, Storage, tráfego, OAuth/integrações e IA têm limites/custos próprios; planos e contas não foram auditados financeiramente. Não prometer operação ilimitada/grátis ou ausência total de créditos com base em build/HTTP.

**Comprovado fora da Lovable:** entrega pública de HTML na Vercel. **Preparado no código, não comprovado fora:** preset, cliente configurável, modo Google externo, bearer/CSRF, autenticador de jobs e provedores próprios de IA. **Ainda dependente da Lovable nos caminhos atuais:** gateways Ads/GSC/GA4 e verificação de credenciais; fallback público para a origem e hospedagem de recursos ainda precisam revisão.

Testes e limitações da rodada: `VALIDACAO.md`. Documentação preserva o histórico e corrige a interpretação de relatórios antigos: “implementado e testado localmente” não significa “independente em produção”.

### Erro informado pela mensagem automática

`src/pages/Index.tsx` não existe no projeto atual. A propriedade textual apresentada no TS2339 não foi encontrada em `src`. A raiz real é TanStack Start, não `src/pages`. O sinal automático de compilação registrou **build OK às 13:06:50 UTC**, antes desta documentação. Nenhuma propriedade fictícia foi adicionada a `Window`; nenhum arquivo de runtime foi alterado para simular uma correção.

## Adendo de verificação de código — 07/12/2026

A observação de incompatibilidade de método HTTP para o cron orgânico, acima, é **histórica** e não descreve o HEAD atual da branch auditada nesta rodada:

- `vercel.json` agora agenda `/api/public/cron/organic-publication` e `/api/public/cron/global-intelligence`; não agenda mais `/api/organic-publication/worker`.
- A rota antiga `/api/organic-publication/worker` expõe GET e POST e usa `authenticateAnyCronRequest`.
- As seis rotas `/api/public/cron/*` verificadas (global-intelligence, ninja-vigia, organic-publication, project-brain, radar-collect e search-console) expõem GET e POST e usam o autenticador compartilhado.
- **Limite atual:** só duas das seis rotas públicas estão listadas em `vercel.json`. Não inferir que as outras quatro são executadas por Vercel Cron; elas podem depender de outro agendador. Não alterei agendas nem executei jobs.
- Esta é validação estática do código da branch, não confirmação de execução em produção, autenticação real ou conclusão de deploy.

A dependência dos conectores Google do gateway Lovable continua sendo um bloqueio separado de independência e não foi alterada nesta rodada.

