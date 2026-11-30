# OAuth Webflow, Klaviyo e Canva — implementação inicial

Status: implementação em branch isolada, ainda não mesclada nem publicada.  
Branch: `feat/oauth-webflow-klaviyo-canva`

## O que foi implementado

- Inclusão de Webflow, Klaviyo e Canva no contrato central `OAUTH_PROVIDERS`.
- Inclusão dos três provedores no allowlist do endpoint de início OAuth.
- Inclusão no Centro de Integrações, com categorias próprias para Sites e Criação.
- PKCE S256 para Klaviyo; PKCE `s256` conforme exemplo oficial da Canva.
- Persistência criptografada do verifier PKCE usando o vault existente.
- Token exchange Webflow com credenciais no body; Klaviyo e Canva com HTTP Basic.
- Refresh HTTP Basic para Klaviyo e Canva, com suporte à rotação do refresh token pelo mecanismo existente.
- Probes de identidade:
  - Webflow: `GET https://api.webflow.com/v2/sites`; conexão só é aceita se houver ao menos um site com ID.
  - Klaviyo: `GET https://a.klaviyo.com/api/accounts`; envia header `revision` e exige um account ID.
  - Canva: `GET https://api.canva.com/rest/v1/users/me`; exige `team_user.user_id`.
- Nenhuma permissão de escrita é solicitada; não há publicação, edição, envio de campanha ou alteração de ativos nesta fase.

## Contratos e limites por provedor

### Webflow
- OAuth: `https://webflow.com/oauth/authorize`
- Token: `https://api.webflow.com/oauth/access_token`
- Escopo inicial: `sites:read`
- Credenciais no body; sem PKCE e sem refresh automático nesta implementação.
- Probe: lista sites; zero sites ou ausência de ID faz a conexão falhar de forma segura.

### Klaviyo
- OAuth: `https://www.klaviyo.com/oauth/authorize`
- Token e refresh: `https://a.klaviyo.com/oauth/token`
- PKCE S256 e HTTP Basic.
- Escopos read-only: `accounts:read campaigns:read flows:read forms:read lists:read metrics:read profiles:read segments:read`.
- Revision default: `2026-07-15`, substituível por `KLAVIYO_API_REVISION`.
- Refresh token rotativo é persistido criptografado pelo vault existente.

### Canva
- App esperado: Public ou Private, user-scoped. Não usar Service App nesta integração inicial.
- OAuth: `https://www.canva.com/api/oauth/authorize`
- Token: `https://api.canva.com/rest/v1/oauth/token`
- PKCE S256 conforme o parâmetro normativo da documentação Canva e HTTP Basic.
- Refresh token suportado para apps Public/Private; cada refresh token é de uso único e rotacionado, e o novo token é persistido criptografado.
- Escopos read-only: `profile:read asset:read design:meta:read folder:read`.
- O endpoint documenta validade atual de 4 horas e retorna refresh token no fluxo authorization-code de apps Public/Private. O provider usa o fluxo de refresh e persiste o refresh token rotacionado. O fluxo client_credentials de Service Apps não retorna refresh token e não é usado nesta integração.

## Variáveis de ambiente

Configurar somente no cofre de secrets do ambiente de hospedagem, nunca no GitHub, navegador, logs ou chat:

- `WEBFLOW_CLIENT_ID`
- `WEBFLOW_CLIENT_SECRET`
- `KLAVIYO_CLIENT_ID`
- `KLAVIYO_CLIENT_SECRET`
- `KLAVIYO_API_REVISION` (opcional; default `2026-07-15`)
- `CANVA_CLIENT_ID`
- `CANVA_CLIENT_SECRET`

A callback é `/api/integrations/oauth/callback`. Registrar o endereço absoluto apenas depois da aprovação e publicação do código no ambiente correto. Não registrar callback de preview como se fosse produção.

## Segurança

- Reutiliza o motor B3 existente: state hash, state de uso único, verificação de membership/role, vault AES-256-GCM, auditoria e acesso a tokens por projeto.
- O verifier PKCE é criptografado no armazenamento e nunca é enviado ao browser.
- Client secrets e access tokens ficam somente no servidor.
- Falhas dos probes não resultam em status conectado.
- Nenhuma migration foi criada: `provider_id` já é texto no schema atual.
- Nenhum secret foi consultado, copiado ou gravado.
- Nenhum app externo foi criado ou configurado nesta fase.

## Validação executada em sandbox isolado

O runner temporário Vercel Sandbox recebeu somente os arquivos necessários para validar o motor OAuth e seus testes; não recebeu secrets nem dados de produção.

Comandos executados:
- `bunx vitest run src/services/integration-accounts.server.test.ts src/services/third-party-oauth-providers.test.ts src/services/third-party-oauth-pkce.test.ts src/services/third-party-oauth-http.test.ts --reporter=dot`
- `bunx tsc --noEmit -p tsconfig.json` em um tsconfig temporário focado nos módulos OAuth, testes, catálogo e rota de início.

Resultado observado:
- 4 arquivos de teste aprovados.
- 17 testes aprovados na execução anterior à correção de refresh Canva.
- Um teste adicional de refresh rotativo do Canva foi escrito após essa execução e ainda está pendente de runner.
- TypeScript focado nos arquivos acima aprovado.
- Testes RED foram observados antes da implementação: 6 falhas mostrando os três providers ausentes e PKCE não iniciado; depois da implementação, GREEN.
- Não foram executados a suíte inteira do projeto, lint global ou build global, pois o sandbox continha somente o subconjunto necessário para o teste focado. Não declarar esses gates como aprovados.

## Ainda não implementado

- Coletores/sincronização de campanhas, métricas, designs ou assets.
- UI de navegação dos dados importados de cada provedor.
- Reautorização assistida do Canva quando o refresh token for revogado ou inválido.
- Execução de OAuth real com apps registrados e credenciais do usuário.
- Testes E2E contra contas reais.

## Fontes oficiais

- Webflow OAuth: https://developers.webflow.com/data/reference/oauth-app
- Webflow scopes: https://developers.webflow.com/data/reference/scopes
- Webflow list sites: https://developers.webflow.com/data/reference/sites/list
- Klaviyo OAuth: https://developers.klaviyo.com/en/docs/set_up_oauth
- Klaviyo scopes: https://developers.klaviyo.com/en/docs/authenticate_
- Canva authentication: https://www.canva.dev/docs/apps/rest-apis/authentication/
- Canva generate access token: https://www.canva.dev/docs/apps/rest-apis/reference/authentication/generate-access-token/ (authorization-code e refresh_token; refresh token rotativo)
- Canva current user: https://www.canva.dev/docs/apps/rest-apis/reference/users/users-me/


## Serialização do refresh OAuth — implementação em revisão

A branch dependente `fix/oauth-refresh-atomic-lease` adiciona a migration `0068_oauth_refresh_atomic_lease.sql` e altera `refreshIntegrationConnection()` para:

- adquirir uma lease por RPC transacional antes de descriptografar ou enviar o refresh token ao provedor;
- impedir uma segunda execução enquanto a lease estiver ativa;
- usar lease de 60 segundos (limitada no banco entre 30 e 120 segundos) e timeout de 25 segundos na chamada HTTP;
- persistir access token e refresh token rotacionado somente quando o mesmo proprietário ainda detiver a lease;
- liberar a lease em sucesso, falha e caminhos de erro, com recuperação automática após expiração;
- não incluir tokens nos logs nem nos metadados de auditoria.

A migration está somente no GitHub, em branch/PR de revisão. **Não foi aplicada ao banco remoto.** A implementação ainda requer execução de testes reais de concorrência em PostgreSQL/Supabase, testes do serviço, TypeScript, lint e build antes de ser considerada pronta. O CI do repositório permanece bloqueado antes dos steps por problema de runner/billing previamente observado.
