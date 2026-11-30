# Design — OAuth próprio para Webflow, Klaviyo e Canva no NINJA PROMAX

Data: 30/11/2026

## Intenção

Permitir que um usuário autorizado conecte suas próprias contas Webflow, Klaviyo e Canva diretamente ao NINJA PROMAX, reaproveitando a Central de Integrações B3 já existente. O resultado esperado é conexão por projeto, escopos mínimos, token guardado exclusivamente no servidor, identidade da conta validada por chamada oficial e status honesto na Central.

A autorização das ferramentas dentro do ChatGPT é separada e não fornece tokens nem credenciais ao aplicativo.

## Estado atual encontrado no código

- O motor `src/services/integration-accounts.server.ts` já implementa state hash/expiração/consumo único, armazenamento AES-256-GCM, callback central, refresh, auditoria e leitura de token com autorização por projeto.
- `OAuthProviderId` e `OAUTH_PROVIDERS` incluem Meta, Google, TikTok e GitHub, mas ainda não Webflow, Klaviyo ou Canva.
- O fluxo atual PKCE guarda um verifier criptografado, mas não gera nem envia `code_challenge`; por isso não atende Klaviyo e Canva.
- O token exchange atual envia client_id/client_secret no corpo e não suporta autenticação HTTP Basic exigida por Klaviyo e Canva.
- A identidade externa é específica apenas para Google, TikTok, GitHub e Meta; os três provedores novos precisam de probes reais.
- A tabela `integration_connections` usa `provider_id text`, portanto não há enum SQL conhecido que exija migração para novos IDs. A migration original já armazena `code_verifier_ciphertext`.
- A rota OAuth start tem uma lista explícita de providers permitidos; precisa ser atualizada junto ao tipo/registry.
- O readiness só considera conexões persistidas para providers presentes em `INTEGRATIONS`.

## Objetivos

1. Adicionar providers `webflow`, `klaviyo` e `canva` ao contrato OAuth existente.
2. Gerar PKCE S256 correto para Klaviyo e Canva, com verifier aleatório entre 43 e 128 caracteres, guardado criptografado e nunca exposto.
3. Suportar estratégias de autenticação de token endpoint: form body para providers que exigem isso e HTTP Basic para Klaviyo/Canva.
4. Implementar troca e refresh por provider sem presumir que todos devolvem refresh token; rotação segura quando fornecido.
5. Validar identidade por endpoints oficiais antes de persistir status `connected`.
6. Incluir cards no registry e readiness fail-closed.
7. Começar com leitura apenas; ações de escrita, publicação, envio e campanhas ficam fora deste primeiro release.

## Não objetivos

- Não importar para o app tokens dos conectores do ChatGPT.
- Não criar projetos duplicados em Webflow, Canva ou Klaviyo.
- Não criar designs, campanhas, flows, posts ou sites automaticamente.
- Não fazer deploy, merge, alteração em produção, migration remota ou gravação de secrets.
- Não integrar Metricool por API direta nesta fase: a documentação oficial informa API apenas nos planos Advanced/Custom, não Free/Starter.
- Não integrar Higgsfield por API nesta fase: requer API key própria, cuja disponibilidade/custo e escopo comercial precisam ser confirmados primeiro.
- Não habilitar Canva Service App sem aprovação explícita de custos/créditos; priorizar app public/private user-scoped.

## Abordagens consideradas

1. **Reaproveitar o motor OAuth B3 existente (recomendado):** adicionar capacidades por provider ao contrato central, mantendo isolamento, vault, auditoria, refresh e readiness já implementados. Menor duplicação e menor risco de estados divergentes.
2. Criar um serviço OAuth separado para cada fornecedor: aumenta duplicação e cria diferentes padrões de segurança, refresh e desconexão; rejeitado.
3. Usar tokens MCP do ChatGPT dentro do aplicativo: tecnicamente não são transferíveis nem disponibilizados ao servidor do produto; rejeitado.

## Decisões técnicas propostas

### Webflow
- OAuth Authorization Code.
- Authorization: `https://webflow.com/oauth/authorize`.
- Token endpoint: `https://api.webflow.com/oauth/access_token`.
- Primeiro escopo: `sites:read`; adicionar CMS/pages scopes somente quando houver caso de uso aprovado.
- Probe: `GET https://api.webflow.com/v2/sites`; exige `sites:read`. Persistir identidade usando um site/workspace retornado. Se a conta autorizar, mas não tiver site acessível, não marcar como conectado sem identidade estável.
- Refresh: tratar como não suportado até confirmar contrato oficial atual; reautorização quando expirado/revogado.

### Klaviyo
- OAuth Authorization Code + PKCE S256.
- Authorization: `https://www.klaviyo.com/oauth/authorize`.
- Token/refresh: `https://a.klaviyo.com/oauth/token`; usar `Authorization: Basic base64(client_id:client_secret)`, body form-urlencoded e `code_verifier` no grant authorization_code.
- Scopes iniciais read-only: `accounts:read campaigns:read flows:read forms:read lists:read metrics:read profiles:read segments:read`.
- Probe: `GET https://a.klaviyo.com/api/accounts`, com Bearer token, Accept JSON e revision header documentado. Exigir pelo menos uma conta retornada; identidade é o account ID.
- Refresh token: suportar grant refresh_token com Basic auth; persistir rotação se houver novo token.

### Canva
- OAuth Authorization Code + PKCE S256, app public/private user-scoped.
- Authorization: `https://www.canva.com/api/oauth/authorize`.
- Token/refresh: `https://api.canva.com/rest/v1/oauth/token`, Basic auth e form-urlencoded.
- Scopes iniciais read-only: `profile:read asset:read design:meta:read folder:read`. Não solicitar design/asset write neste primeiro release.
- Probe: `GET https://api.canva.com/rest/v1/users/me`; persistir `team_user.user_id` como provider account id e team id como metadado sanitizado. Pode consultar perfil para display name se escopo concedido.
- Refresh: usar grant refresh_token, Basic auth, e sempre rotacionar refresh token quando a resposta trouxer um novo. Se o endpoint não devolver refresh token, tratar como reautorização necessária e não inventar refresh.

## Segurança e dados

- Secrets de cliente: `WEBFLOW_CLIENT_ID/WEBFLOW_CLIENT_SECRET`, `KLAVIYO_CLIENT_ID/KLAVIYO_CLIENT_SECRET`, `CANVA_CLIENT_ID/CANVA_CLIENT_SECRET`, somente no servidor.
- PKCE verifier criptografado no registro de estado; state permanece hash SHA-256 e expira/consome uma única vez.
- Não registrar authorization code, access token, refresh token, client secret ou verifier em logs.
- Sanitizar erros e persistir apenas provider account id, nome público opcional, scopes, status, expiração e metadados não sensíveis.
- `connected` somente depois do probe oficial bem-sucedido.
- Não criar migration SQL se o schema atual suportar provider_id text e os campos já existentes; confirmar tipos gerados e schema antes de qualquer migration.
- Escopos devem ser mínimos e overrides não podem ampliar permissões sem testes e documentação.

## Critérios de aceite

- Testes provam challenge S256, verifier persistido criptografado, ausência de secrets na URL, token exchange Basic para Klaviyo/Canva, body conforme Webflow, refresh/rotação e probe fail-closed.
- Testes provam que erro, payload inválido, conta vazia, HTTP 401/403/429/5xx não cria conexão `connected`.
- Testes provam que conexões ficam isoladas por project_id e provider_id.
- Central mostra os três providers como não conectados/configuração pendente até OAuth + probe real.
- Nenhuma escrita externa é executada no release inicial.
- CI, typecheck, lint e testes relevantes passam em ambiente executável antes de considerar pronto.

## Dependências externas e bloqueios

O proprietário precisa criar/registrar os três apps nos respectivos portais, incluir exatamente o callback do NINJA PROMAX, selecionar os scopes read-only e adicionar os client IDs/secrets nos secrets do ambiente de hospedagem. Não enviar segredos pelo chat nem gravá-los no GitHub.

Enquanto GitHub Actions estiver bloqueado por faturamento/limite, não declarar testes aprovados. A implementação de código deve aguardar ambiente local/runner confiável para cumprir TDD (teste RED antes do código e GREEN depois).
