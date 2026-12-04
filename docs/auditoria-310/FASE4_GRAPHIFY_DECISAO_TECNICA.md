# Fase 4 — decisão técnica: Graphify no NINJA PROMAX

Data da auditoria: 04/12/2026  
Base verificada: `main` em `9c55ff06ea8f2d03c34a2a4be35422ba31cfe1da`.

## Resultado da verificação

- O repositório está indexado no workspace Graphify: 7.872 nós, 18.589 relações, 469 comunidades.
- O índice consultado foi construído para o commit `9c55ff06ea8f2d03c34a2a4be35422ba31cfe1da`.
- O app NINJA PROMAX ainda não possui cliente Graphify: `src/lib/developer-ecosystem.functions.ts` só verifica presença de nomes de secrets; `src/services/developer-ecosystem.ts` classifica Graphify como ausente/assistido.
- O catálogo atual descreve Graphify, mas isso não é autenticação nem chamada real.
- Graphify já está conectado a este agente de desenvolvimento; essa conexão não pertence ao runtime do NINJA PROMAX.

## Fato oficial de autenticação

A documentação oficial atual do Graphify descreve o endpoint hospedado:

- URL: `https://api.graphify.com/mcp`
- Transporte: MCP Streamable HTTP.
- Autenticação: OAuth pelo navegador, com PKCE; não há API key para colar no app.
- O endpoint anuncia metadados OAuth e registro dinâmico de clientes públicos.
- O escopo anunciado é `graphify:query`.
- O acesso é de leitura ao código indexado e ao workspace autorizado. Graphify não altera arquivos-fonte.
- O repositório precisa estar conectado e indexado no Graphify para consultas úteis.

Fontes oficiais consultadas:
- https://graphify.com/mcp
- https://graphify.com/blog/mcp-server-discovery
- https://github.com/Graphify-Labs/graphify-mcp

## Decisão de arquitetura

Não implementar um campo `GRAPHIFY_API_KEY` nem aceitar token colado manualmente como se fosse o fluxo oficial hospedado. O caminho correto é um cliente MCP remoto com OAuth 2.1/PKCE, sujeito a validação de compatibilidade e autorização.

### Fluxo proposto

1. Usuário Owner/Manager inicia “Conectar Graphify” dentro do projeto selecionado.
2. Backend cria estado OAuth aleatório, PKCE verifier/challenge e transação curta, vinculada a usuário + organização + projeto.
3. Descobrir metadados protegidos do recurso e servidor de autorização a partir dos endpoints oficiais publicados pelo Graphify; não codificar endpoints não verificados.
4. Registrar cliente público dinamicamente, quando exigido pelo metadata; nunca inventar client secret.
5. Redirecionar o navegador para autorização do Graphify.
6. Callback valida state, issuer, redirect URI, expiração e PKCE; troca o code por token no backend.
7. Tokens ficam cifrados em armazenamento server-only, com RLS por projeto e acesso restrito a Owner/Manager. Nunca retorná-los ao browser ou logs.
8. Cliente MCP Streamable HTTP executa handshake `initialize`, negociação de versão/capabilities e `tools/list`; só então registra conexão verificada.
9. Permitir inicialmente apenas ferramentas de leitura aprovadas: estatísticas, consulta de grafo, impacto, testes relacionados e memória somente se o escopo/permissão permitir.
10. Registrar auditoria sem payload sensível: usuário, projeto, ferramenta, horário, resultado, latência e erro sanitizado.
11. Implementar desconexão/revogação, renovação segura, timeout, rate limit e estados de token expirado.
12. A tela mostra SHA indexado, data do índice, nós/arestas/comunidades, ferramentas disponíveis e última consulta bem-sucedida. Se o SHA do Graphify divergir do HEAD GitHub, mostrar “índice desatualizado”, não VERDE completo.

## Estados honestos

- VERMELHO: cliente/fluxo ainda não implementado.
- AMARELO: fluxo implementado, aguardando OAuth do usuário, repositório não indexado, ou conexão sem handshake completo.
- VERDE: OAuth válido + handshake MCP + tools/list + chamada real de leitura bem-sucedida + testes automatizados + escopo correto.
- CINZA: estado não verificável por falha de permissão/serviço.

A presença de uma variável de ambiente, o login Graphify deste agente, ou um item no catálogo nunca é suficiente para VERDE.

## Critérios de aceite

- [ ] OAuth 2.1/PKCE com state anti-CSRF e callback validado.
- [ ] DCR e metadados OAuth descobertos conforme RFCs e documentação publicada.
- [ ] Tokens cifrados server-side, isolados por projeto/organização e nunca expostos.
- [ ] MCP Streamable HTTP handshake + tools/list + chamada real de leitura.
- [ ] Allowlist de ferramentas e validação Zod de parâmetros/saídas.
- [ ] Timeout, retry limitado, rate limit, sanitização de erros e auditoria.
- [ ] Desconectar/revogar e lidar com expiração.
- [ ] Testes unitários, integração mockada, segurança e UI.
- [ ] Teste E2E de OAuth só após usuário configurar o callback/ambiente necessário.
- [ ] Verificar Graphify commit SHA versus GitHub HEAD.
- [ ] CI verde; sem deploy de produção ou migração aplicada sem autorização.

## Limites e riscos

- Não assumir que um token emitido para outro cliente/agente pode ser reutilizado pelo NINJA PROMAX.
- Não usar credenciais OAuth do ChatGPT, Codex ou deste agente no app.
- Não criar endpoint de proxy aberto: toda chamada deve exigir sessão válida, autorização no projeto e rate limit.
- Não enviar código do usuário para outro modelo; Graphify fornece contexto de leitura.
- Não declarar integração concluída enquanto o teste real não for executado com a conta do usuário.
- Não alterar banco de produção nesta fase sem migração revisada, backup verificado e autorização explícita.

## Achados de cobertura que devem ser corrigidos junto da integração

O grafo atual não encontrou testes diretos para `DeveloperEcosystemHub.tsx` nem para `src/routes/dev-ecosistema.tsx`. A Fase 4 deve adicionar testes de componente/rota ou testes equivalentes de integração, cobrindo carregamento, falha de permissão, OAuth pendente, conexão verificada, token expirado, índice desatualizado e falha MCP.
