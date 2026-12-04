# Graphify hosted MCP — implementação incremental

## Fonte oficial e contrato observado
- Endpoint hospedado: `https://api.graphify.com/mcp`.
- Transporte: MCP Streamable HTTP.
- Autenticação oficial: OAuth no navegador; não solicitar API key nem colar token no frontend.
- A documentação publica as ferramentas reais e explica que o servidor lê o grafo indexado; não altera arquivos-fonte.
- O OAuth server anuncia protected-resource metadata em `/.well-known/oauth-protected-resource/mcp`, authorization-server metadata em `/.well-known/oauth-authorization-server`, PKCE S256, clientes públicos e Dynamic Client Registration. Escopo documentado: `graphify:query`.

## O que esta branch entrega
- Primitivas OAuth para discovery de metadata, validação do issuer/endpoints no domínio oficial, Dynamic Client Registration de cliente público, PKCE S256, escopo mínimo `graphify:query`, resource audience fixo e troca de authorization code.
- Validação de redirect URI para callback esperado, resposta OAuth limitada a 64 KB em streaming e erros sem conteúdo sensível.
- Cliente MCP exclusivamente server-side, endpoint fixado ao domínio oficial e TLS obrigatório.
- Inicialização MCP, notificação initialized, captura de MCP-Session-Id, tools/list e tools/call.
- Timeout limitado, tamanho máximo de resposta, validação de envelope/ID JSON-RPC e tratamento explícito de 401/403.
- Allowlist de ferramentas de leitura; ferramentas de memória mutável, troca de workspace e nomes desconhecidos são recusados mesmo que anunciados pelo servidor.
- Nenhum token é logado, persistido ou retornado por este módulo. O chamador deverá obter token OAuth cifrado e isolado por projeto.

## O que NÃO está concluído
- Orquestração de ponta a ponta do OAuth no app: persistência de state/PKCE, callback, armazenamento cifrado por projeto e renovação/revogação.
- UI para iniciar/desconectar OAuth, seleção de workspace/repositório e prova de identidade.
- Handshake real com conta Graphify do proprietário, porque ainda não existe credencial OAuth autorizada no app.
- Teste de integração real com o Graphify hospedado e validação de quotas/plano.
- Painel de impacto, callers, testes relacionados e review status com proveniência e freshness.

## Política de status
- Catálogo ou ferramenta anunciada não é conexão.
- Só mostrar conectado depois de OAuth concluído, tools/list verificado e ao menos uma consulta read-only autenticada bem-sucedida.
- Falha/expiração retorna não verificado ou reconexão necessária; nunca converter erro em lista vazia.
- Não usar `remember`, `set_workspace` ou qualquer ferramenta com efeito persistente nesta primeira integração.

## Segurança
- O access token deve ficar cifrado com AES-256-GCM no servidor, vinculado a project_id e provider_id; RLS e autorização Owner/Admin/Manager são obrigatórias.
- OAuth state de uso único, curto prazo, PKCE S256, callback URI allowlisted, validação de issuer/endpoints em domínio Graphify e proteção SSRF.
- Nenhum segredo em browser storage, HTML, query string, logs, telemetry ou mensagens de erro.
- Desconectar deve revogar token quando suportado, apagar ciphertext e marcar a conexão revogada.
- O grafo é evidência estática do commit indexado; impacto e testes vinculados não provam runtime nem cobertura real.
