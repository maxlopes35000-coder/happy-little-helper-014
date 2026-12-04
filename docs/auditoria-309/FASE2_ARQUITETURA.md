# prompt-309 — Fase 2: arquitetura do NINJA DEVELOPER ECOSYSTEM

```text
/dev-ecosistema (tela)
   │ lê
   ├─ src/services/developer-ecosystem.ts   (regras puras: 10 módulos, agentes, papéis, MCP, fluxo)
   ├─ getEcosystemSecretPresence            (servidor: só NOMES de chaves presentes)
   └─ github_brain_connections (como Owner) (estado real do GitHub)
   │ aponta para telas existentes
   └─ /cerebro-projeto · /integrations · /diagnostico · /capacidades · /auditoria · /atividade
```

## Regras de estado
- VERDE: implementado + teste + conexão verificada quando necessária.
- AMARELO: parcial, assistido ou aguardando conexão (chave presente ≠ conectado).
- VERMELHO: ausente (nada implementado).
- CINZA: sem teste ou leitura que falhou/sem permissão.

## Agentes
- Servidor (o app pode chamar): Groq e Cloudflare, já usados pelo Cérebro; únicos que recebem código.
- Assistido (rodam fora do app): Codex, Claude Code, VS Code, Graphify. Ponte local autorizada = planejada.
- Papéis (Arquiteto…Otimizador) sugerem só agentes com a capacidade; `canClaimFiles` recusa dois agentes nos mesmos caminhos.

## Fases seguintes
4 Graphify (exige conta e token oficial) · 5 GitHub (branches/PR/Actions) e avisos do banco · 6 Codex/Claude · 7 VS Code/MCP de terceiros · 8 Learning Hub (tabelas novas, autorização) · 9 multiagente com registro de tarefas · 10 testes/segurança.
