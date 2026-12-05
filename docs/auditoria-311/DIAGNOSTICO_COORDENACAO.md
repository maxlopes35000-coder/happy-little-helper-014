# prompt-311 — diagnóstico e coordenação com a frente GitHub (04/12/2026)

Leitura feita pelo conector GitHub (somente leitura), repositório `maxlopes35000-coder/happy-little-helper-014`.
Principal da Lovable no início: `d0ce39f4`. 21 PRs abertos (19 em rascunho), 29 branches.

## Em andamento no GitHub (não duplicado aqui)
| PR | Branch | Escopo | Arquivos principais |
|---|---|---|---|
| #26 | feat/graphify-mcp-readonly-client | Cliente MCP Graphify somente leitura + OAuth/PKCE/DCR | src/services/graphify-mcp.server.ts, graphify-oauth.server.ts (+ testes) |
| #25 | fix/exa-research-hardening-main | Rota Exa endurecida | src/lib/exa-research.server.ts, src/routes/api/intelligence/exa/search.ts |
| #24 | feat/learning-hub-local-first | Learning Hub, orquestração supervisionada local; consolida #21/#22/#23 | learning-hub.ts, supervised-orchestration.ts, painéis, developer-ecosystem.functions.ts |
| #20 | feat/graphify-oauth-mcp-phase4 | Decisão técnica Graphify (documento) | docs/auditoria-310/FASE4_GRAPHIFY_DECISAO_TECNICA.md |

## Conflitos e duplicações
1. Exa duplicada: a principal já pesquisa na Exa com `EXA_API_KEY` (teste real em 04/12); o PR #25 cria outro adaptador e outra rota. Proposta: o #25 reaproveita ou substitui explicitamente o da principal, nunca os dois.
2. Graphify em dois PRs: #20 (documento) e #26 (código) se complementam; #26 é a referência.
3. #21, #22 e #23 já estão dentro do #24: fechar os três depois do #24.
4. #24 muda `getEcosystemSecretPresence` para exigir projectId; os painéis novos deste ciclo não chamam essa função.
5. PROGRESS.md / DECISOES.md: todos os PRs anexam no fim; conflito só de texto, manter as duas entradas.
6. PRs antigos (#1, #2, #5–#14, #16–#19) parados desde novembro: fechar ou rebasear é decisão do dono.

## Feito neste ciclo, sem tocar arquivos dos PRs
- `src/services/graphify-connection-state.ts`: 9 estados, frescor do índice, evidência x hipótese, bloqueio de `remember`/`set_workspace` — contrato para a interface do #26.
- `src/services/dev-specialists.ts`: 9 especialistas, todos "assistidos" (sem executor real no app).
- Painéis montados em `src/routes/dev-ecosistema.tsx`, sem alterar `DeveloperEcosystemHub.tsx` (que o #24 modifica).

## Não feito
- OAuth real do Graphify, callback e token cifrado: aguardam o #26 e tabela nova com RLS (migração com aprovação).
- Learning Hub e orquestração: no #24. Nenhum PR mesclado.
