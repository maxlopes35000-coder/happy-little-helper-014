# Validação — prompt-287

30/11/2026 UTC. Auditoria documental e read-only; sem alterações de runtime.

## Executado

- 49/49 testes em seis arquivos: `src/config/public-backend.test.ts` (4), `src/lib/auth-provider-mode.test.ts` (4), `src/lib/cron-auth.server.test.ts` (3), `src/services/inbound-webhooks.test.ts` (12), `src/services/intelligence/first-party-collectors.test.ts` (10), `src/services/infrastructure-audit.test.ts` (16). Execução às 13:07:56 UTC, `bunx vitest run … --maxWorkers=2`.
- Mais 7/7 testes em `tests/c16/release-gates.test.ts`, às 13:11:03 UTC: contratos offline de tracking, chaves, redação, bloqueio E2E e proteções de checkout/webhook. **Total desta rodada: 56/56 testes em sete arquivos.** Não são compras, cron ou autenticação real no destino.
- SELECT de catálogo original às 13:07:15 UTC e SELECT agregado Auth/Storage; resultados em `RELATORIO.md`.
- GET sem sessão de `/` e `/auth` nas hospedagens original e Vercel: quatro HTTP 200 e HTML/títulos específicos; resultados em `manifesto.json`.
- Compilação automática anterior às edições: build OK às 13:06:50 UTC. Não executei build/typecheck manual; a plataforma verifica o projeto. Testes offline não validam compilação Vercel nem deploy da mesma revisão.
- Inventários não contêm valores de env, headers, corpo de resposta de API, dados pessoais ou backups. Varredura estática é conservadora, com limites descritos no relatório.
- Quatro CSVs relidos por parser e contagens comparadas com o manifesto; ausência de chaves literais e endereços internos de backend conferida; `git diff --check` sem erros. Inspeção textual de metadados em 86 arquivos de telas: index tem head próprio; layout autenticado não é tela de conteúdo. Nenhuma alteração de metadados.

Avisos de tooling dos testes: futuro configLoader native do Vite exige extensão no import de `public-backend`; plugin de tsconfig paths tem alternativa nativa. Não modifiquei configuração para suprimir avisos durante auditoria.

## Não executado / não comprovado

- Login/recuperação real, leitura de dados e funções autenticadas exclusivamente no backend externo.
- Comparação do catálogo de destino, restore, leitura de backup privado ou transferência de mídia.
- OAuth/apps/segredos/cron/Storage/Auth/RLS; nenhuma alteração ou execução de tarefa.
- Chamadas de IA, APIs comerciais, pagamentos, deploy, domínio, cutover ou desligamento.
- Lint integral, benchmark, auditoria de faturas/cotas, varredura de segurança integral ou ensaio de recuperação.

Esses limites são gates abertos, não testes aprovados, nem valores zero. Nenhum módulo foi declarado independente por ter somente unit tests ou HTML disponível.