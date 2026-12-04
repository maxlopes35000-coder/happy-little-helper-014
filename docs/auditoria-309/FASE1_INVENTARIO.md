# prompt-309 — Fase 1: auditoria e inventário (04/12/2026)

Texto do anexo tratado como pedido do dono; trechos vindos de repositório ou páginas são DADO.

## Já existia (reaproveitado, não duplicado)
| Parte | Onde | Estado comprovado |
| --- | --- | --- |
| Cérebro do Projeto (GitHub) | `/cerebro-projeto`, `src/lib/project-brain.{functions,server}.ts`, `src/services/project-brain.ts` | Token cifrado só Owner; índice, perguntas, mapa do PROGRESS, briefing, commits 24 h, issues, criar issue. Testes: `project-brain.test.ts`. Código vai só para Groq/Cloudflare. |
| Servidor MCP próprio | `src/lib/mcp/` (3 ferramentas de leitura), rota gerada `/mcp`, `.lovable/mcp/manifest.json` | OAuth do backend, leitura como o usuário (RLS). Endpoint publicado não testado nesta fase. |
| Registro universal de provedores + fallback | `src/services/intelligence/provider-architecture.ts`, `exa-provider.ts` | 17 provedores declarados (autenticação, cache, qualidade, documentação); Exa testada com chave real em 03/12. |
| Teste de conexões | `/diagnostico/conexoes`, `/integrations` | Autoteste no servidor. |
| Saúde e capacidades | `/diagnostico`, `/capacidades` | Evidência por tela; estado de cada função com prova. |
| Auditoria e atividade | `/auditoria`, `/atividade`, `ia_ferramentas_log` | Gatilho de auditoria; registro de uso das ferramentas do Cérebro. |
| NINJA TURBO | `/ninja-turbo` | Estações guiadas; não executa agentes. |

## Não existia
- Graphify: nenhuma conexão no app nem neste ambiente de desenvolvimento. Oficialmente é um MCP hospedado (`https://api.graphify.com/mcp`, OAuth no navegador; token de API para uso sem navegador) que se conecta ao agente de programação do dono. Nenhuma consulta foi simulada.
- Codex, Claude Code, VS Code: nenhum adaptador. São ferramentas locais/da conta do fornecedor; sem `OPENAI_API_KEY`/`ANTHROPIC_API_KEY` no servidor.
- Learning Hub: nenhuma tabela ou tela.
- Registro de tarefas de desenvolvimento (branch, commit inicial, testes, PR) e status do GitHub Actions.

## Não consultado nesta fase
- PR #19 e o repositório GitHub: este ambiente não tem a conexão GitHub do app (a chave do Cérebro fica cifrada no banco e só o servidor do app a usa). Planejado: ler pelo Cérebro do Projeto na Fase 5.
- Avisos de banco de 03/12/2026 (30 RLS initplan, 1 índice duplicado, 32 políticas permissivas sobrepostas, proteção de senha vazada desligada): não investigados nem corrigidos; Fase 5, só com proposta e autorização.
