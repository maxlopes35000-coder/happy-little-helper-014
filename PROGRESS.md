# NINJA PROMAX — Progresso
## Última atualização: 2026-09-26
## Fase atual: Fase 14 — Auditoria final / Release Gate

## Feito nesta sessão:
- Criado `/PROGRESS.md` como estado persistente oficial do projeto.
- Confirmado o workflow CI oficial em `.github/workflows/ci.yml`: build, TypeScript, Vitest, gates das etapas 5–14 e lint.
- Verificada a execução CI #713: o build passou, mas o TypeScript falhou em 3 pontos reais.
- Corrigido `src/lib/ninja-data.ts`: a consulta de `orders` não referencia mais a coluna inexistente `payment_status`; a leitura passa a usar o campo observado `status`.
- Corrigido `src/routes/crm.tsx`: propriedades opcionais de tracking/UTM e `source` da automação agora só são enviadas quando realmente existem, respeitando `exactOptionalPropertyTypes`.
- As correções geraram novas execuções CI #715 e #716, ainda aguardando resultado. Nenhuma foi declarada verde.
- O build da execução #713 já demonstrou que as páginas `alerts`, `privacy` e `terms` entram no bundle gerado; a ausência anterior no arquivo gerado de rotas precisa continuar sendo tratada pelo gerador oficial, sem edição manual.

## Status por módulo tocado:
- Estado persistente: 🟢 — `PROGRESS.md` criado e atualizado.
- CI / Release Gate: 🟡 — build anterior passou; TypeScript corrigido; execuções #715/#716 ainda sem conclusão.
- Live Metrics: 🟡 — erro de schema observado corrigido; ainda depende do CI para confirmação.
- CRM + Tracking/UTM: 🟡 — erro de tipagem corrigido; persistência/RLS/automação já implementadas anteriormente; CI pendente.
- Automação: 🟡 — engine, persistência, idempotência e adapters explícitos existem; execução externa real continua dependente de adapters/conexões verificadas.
- Alertas: 🟡 — avaliação, persistência e deduplicação existem; scheduler/background ainda não verificado.
- Pagamentos/Checkout: 🟡 — roteamento por disponibilidade verificada existe; sandbox, credenciais e webhooks reais ainda não verificados.
- Globe 3D: 🟡 — WebGL real existe; ainda falta validar/implementar Three.js/R3F + geometria geográfica real conforme blueprint.
- Integrações externas: 🟡 — contratos/UI existem; conexões reais ainda não verificadas.
- IA: 🟡 — gateway fail-closed existe; provedor LLM real ainda não verificado.
- Rotas legais: 🟡 — build já inclui `privacy` e `terms`; rota fonte deve permanecer sob geração automática e ser validada no release.

## Próximo passo exato:
- Verificar o resultado das execuções CI #715 e #716. Se TypeScript ainda falhar, buscar o log do job e corrigir somente o primeiro erro real; repetir até TypeScript avançar para testes. Quando CI estiver avançando, atacar os failures de testes/lint na ordem do workflow. Só depois do CI verde iniciar o próximo bloco de implementação: runtime de alertas/scheduler e integrações/checkout, seguido do Globe R3F.
