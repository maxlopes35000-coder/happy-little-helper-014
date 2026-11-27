# Resultado nominal dos 30 testes

Evidência da rodada anterior: Vitest 5.1.2, 27/11/2026 03:27:53 UTC, quatro arquivos, **30 passaram, zero falharam, zero pulados/pendentes na execução**. Não reexecutados nesta rodada, pois não houve mudança nesses testes ou no código que cobrem.

São testes de código/regressão, NÃO testes de restauração, infraestrutura independente ou operação integral dos módulos.

| # | Arquivo | Verificação | Resultado |
|---:|---|---|---|
| 1 | src/services/infrastructure-audit.test.ts | Código sem teste real não fica verde | PASSOU |
| 2 | mesmo | Teste real falho não fica verde | PASSOU |
| 3 | mesmo | Dependência pendente impede verde | PASSOU |
| 4 | mesmo | Evidência válida e completa permite verde | PASSOU |
| 5 | mesmo | Implementação ausente fica vermelha | PASSOU |
| 6 | mesmo | Destino desconhecido é não verificado, não zero | PASSOU |
| 7 | mesmo | 131 versus 82 tabelas é divergência | PASSOU |
| 8 | mesmo | Contagens iguais não afirmam integridade | PASSOU |
| 9 | mesmo | Fallback implícito é sinalizado | PASSOU |
| 10 | mesmo | Browser/server com alvos mistos são sinalizados | PASSOU |
| 11 | mesmo | Declaração explícita do alvo é exigida | PASSOU |
| 12 | mesmo | Backup restaurado é obrigatório | PASSOU |
| 13 | mesmo | Storage verificado separadamente é obrigatório | PASSOU |
| 14 | mesmo | Autorização específica é obrigatória | PASSOU |
| 15 | mesmo | Produção não conta como staging isolado | PASSOU |
| 16 | mesmo | Auth/schema/dados/fluxos bloqueiam individualmente; gates completos liberam apenas prontidão | PASSOU |
| 17 | src/config/public-backend.test.ts | Config ausente recebe três valores públicos de fallback existentes | PASSOU |
| 18 | mesmo | Config já fornecida não é substituída | PASSOU |
| 19 | mesmo | Fallback não referencia o backend vazio antigo | PASSOU |
| 20 | mesmo | Chave do fallback é publishable, não chave privada | PASSOU |
| 21 | src/config/navigation-registry.test.ts | Automação/funis/experimentos/fila/CRM têm destinos próprios | PASSOU |
| 22 | mesmo | Abas ativas não duplicam destino dentro do módulo | PASSOU |
| 23 | mesmo | Rotas listadas como sem tabela ficam Em breve | PASSOU — cobertura limitada* |
| 24 | mesmo | Itens Em breve têm destino e explicação | PASSOU |
| 25 | tests/attached-command-guard.test.ts | Varredura inclui fonte executável e migrações | PASSOU |
| 26 | mesmo | Sem dependência executável de applyAttachedFileSpec | PASSOU |
| 27 | mesmo | Sem dependência executável de applyAttachedRequirements | PASSOU |
| 28 | mesmo | Sem dependência executável de implementAttachedRequirements | PASSOU |
| 29 | mesmo | Sem dependência executável de executeAttachedConfig | PASSOU |
| 30 | mesmo | Sem dependência executável de runAttachedTask | PASSOU |

*O teste 23 usa uma lista BLOCKED_ROUTES vazia no código atual: ele passou, mas não comprova existência real de tabelas no destino. Não alterar esse teste antigo nesta preparação nem apresentá-lo como validação do banco independente. O teste 20 valida apenas o fallback público; não é varredura total de segredos.

## Verificações adicionais da rodada anterior (fora dos 30)

- Script offline testado com endereços fictícios não secretos: alvos distintos → erro; alvo explícito igual → sem achado.
- Quatro telas autenticadas abriram na origem sem erro JS. Não são teste de senha/logout ou CRUD completo.

## Pendências de validação real (não eram testes pulados)

- Legibilidade e recuperação do export oficial.
- Schema/dados/Auth restaurados e comparados.
- Storage restaurado com download autorizado e recusa indevida.
- Login/logout/recuperação no ambiente isolado.
- RLS/CRUD e rotas por módulo no ambiente isolado.
- Config browser/server/issuer e publicação Vercel.
- Jobs controlados sem execução duplicada; webhooks com assinatura/idempotência.

Bloqueios: export disponível privadamente, acesso destino, ambiente isolado e autorização de restauração. Nenhuma dessas verificações foi apresentada como PASSOU.
