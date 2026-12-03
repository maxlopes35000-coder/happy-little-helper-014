# C16 — Testes, Deploy e Lançamento

## Objetivo

C16 é o portão final de produção. Nenhuma publicação "para valer" pode ser marcada como liberada enquanto existir qualquer item 🟡/🔴 em C1–C16 ou no cross-check dos 210 itens.

## 1. Testes

### Gate automatizado

Workflow: `.github/workflows/c16-production-gate.yml`

Ordem:
1. `bun install --frozen-lockfile`
2. TypeScript
3. ESLint
4. suíte crítica C16
5. build de produção
6. orçamento de tamanho do build

Suíte: `tests/c16/release-gates.test.ts`

Cobertura mínima:
- Tracking: validação, chave de replay e atribuição.
- Compra/checkout: persistência/idempotência e confirmação por webhook como contrato.
- Webhook: event-id, HMAC, deduplicação e não exposição de segredo.
- Segurança: API key, escopo, revogação/expiração e redaction.
- Responsivo/PWA: reduced-motion e manifest.
- E2E policy: os fluxos críticos de checkout, tracking e API security precisam aparecer no inventário.

**Limite honesto:** esses testes são testes de contrato/integração local. Eles não substituem sandbox E2E real de pagamento, navegador móvel ou provider OAuth.

## 2. Performance

`scripts/c16-performance-budget.ts` (regras puras em `src/services/c16-budget-policy.ts`) roda após o build sobre `.output`, `.vercel/output` ou `dist` com teto padrão de **150 MiB** (ajustável via `C16_MAX_BUNDLE_MB`), aviso antecipado em 85% do teto e detalhamento por pasta/maiores arquivos. Nenhum arquivo ou recurso da plataforma é removido para reduzir MB.

Isso é um guard de regressão de artefato, não uma medição de RUM/LCP/INP. Performance física em Android e produção continua sendo evidência externa.

## 3. Backup

Workflow: `.github/workflows/c16-database-backup.yml`

- execução diária às 03:30 UTC;
- execução manual disponível;
- usa `SUPABASE_DB_URL` + `BACKUP_ENCRYPTION_KEY` como secrets;
- `pg_dump` em formato custom;
- SHA-256 do dump;
- dump criptografado com AES-256-CBC/PBKDF2, SHA-256 e artifact do GitHub com retenção de 30 dias.

### Critério

O projeto atual está no plano Supabase Free. Portanto, **não declarar backup gerenciado/PITR como confirmado**.

O backup C16 só fica 🟢 depois de:
1. configurar o secret `SUPABASE_DB_URL`;
2. executar manualmente o workflow;
3. observar o artifact;
4. verificar o SHA-256;
5. realizar um teste de restauração controlado fora da produção.

## 4. Portabilidade / restauração

Backup custom pode ser restaurado com `pg_restore` em um banco de recuperação compatível.

Nunca restaurar diretamente sobre produção como primeira tentativa. Primeiro:
- restaurar em ambiente isolado;
- verificar schema;
- verificar contagens e constraints;
- verificar migrations;
- registrar evidência;
- só então planejar recuperação.

## 5. Migration Safety — módulo 190

Regra operacional:
- migrations são versionadas e aplicadas em ordem;
- alteração destrutiva exige backup prévio;
- preferir padrão expand → migrate → contract;
- não apagar coluna/tabela usada por versão anterior no mesmo release que introduz a nova versão;
- rollback de schema é feito por migration compensatória, não por edição de migration já aplicada;
- mudanças de dados precisam de script reversível ou plano de reconstrução;
- toda migration de produção precisa ter um plano de contingência documentado.

A lista de migrations observada no Supabase deve ser comparada com o diretório versionado antes de cada release.

## 6. API Versioning — módulo 191

A API pública permanece em `/api/v1/*`.

Regras:
- mudanças aditivas não quebram V1;
- breaking change recebe nova versão;
- envelope, erros, scopes e idempotência são parte do contrato;
- depreciações precisam de aviso/documentação antes da remoção;
- nenhuma rota antiga deve ser removida silenciosamente.

Fonte: `API.md`.

## 7. Deployment — módulo 161

Fluxo:
1. PR/commit na branch protegida;
2. C16 Production Gate verde;
3. build de produção;
4. deploy para Vercel;
5. smoke check das rotas críticas;
6. verificar logs/erros;
7. observar checkout, tracking, webhook e autenticação;
8. manter release identificável por commit SHA.

Não publicar se o gate estiver vermelho ou se existir qualquer blocker crítico.

## 8. Rollback — módulo 160

### Aplicação

Reverter para o último commit/deployment conhecido como saudável.

### Banco

Não fazer rollback cego do banco. Se a versão nova já executou migration:
- interromper novas escritas perigosas;
- identificar migration afetada;
- restaurar backup/ambiente de recuperação se necessário;
- aplicar migration compensatória;
- validar integridade;
- só depois reverter aplicação.

### Provider externo

Ações externas nunca são "desfeitas" automaticamente por um rollback de código. Devem ser tratadas por reconciliação/idempotência e revisão humana quando envolver dinheiro.

## 9. Release Checklist — módulo 162

### Código
- [ ] C1–C15 sem 🟡/🔴
- [ ] C16 Gate verde
- [ ] TypeScript verde
- [ ] lint verde
- [ ] testes verdes
- [ ] build verde

### Banco
- [ ] migrations revisadas
- [ ] plano de contingência
- [ ] backup observado
- [ ] restauração testada
- [ ] advisors revisados

### Segurança
- [ ] sem secrets no client
- [ ] webhook assinado
- [ ] idempotência
- [ ] RLS/policies
- [ ] headers/CORS
- [ ] auditoria

### Produto
- [ ] checkout
- [ ] tracking
- [ ] webhook
- [ ] autenticação
- [ ] estados loading/empty/error
- [ ] mobile
- [ ] performance

### Deploy
- [ ] commit SHA registrado
- [ ] deployment saudável
- [ ] smoke test
- [ ] logs sem erro crítico
- [ ] rollback conhecido

### Documentação
- [ ] API.md
- [ ] documentação técnica
- [ ] assets
- [ ] design
- [ ] produto
- [ ] PROGRESS.md
- [ ] cross-check dos 210 itens

## 10. Critério final

O selo correto é:

`READY_TO_LAUNCH = C1ldots C16;todos;🟢 + 210;itens;🟢 + backup;observado + CI;verde + E2E;real`

Qualquer outro estado significa **NÃO LIBERAR**.
