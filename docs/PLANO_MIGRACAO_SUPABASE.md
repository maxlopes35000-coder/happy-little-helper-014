# NINJA PROMAX — Plano de migração para infraestrutura independente

**27/11/2026 UTC · PLANEJADO · Não autorizado para transferência/cutover.** A origem Cloud continua servindo desenvolvimento; o destino independente é outro ambiente e não uma cópia validada.

## Backup oficial: procedimento do proprietário

Fonte oficial consultada nesta data: [Back up, restore, and export your project's database](https://docs.lovable.dev/features/database-backups).

1. Na Lovable: **Mais → Banco de dados → Gerenciar → Configurações**.
2. Em **Export project data**, clicar **Export data**.
3. No cartão **Database**, clicar **Export**, depois **Start export**.
4. Baixar o arquivo pelo link enviado por e-mail ou por **Mais → Storage**. Guardar fora do Storage do projeto, em local privado e protegido.
5. Baixar também cada arquivo que precisa preservar em **Mais → Storage**, mantendo bucket/caminho original em manifesto privado. Conteúdo de Storage NÃO está no export do banco.

O banco está ativo nesta auditoria; a exportação só funciona enquanto ativo. Limites da referência Cloud: banco até 200 GiB, arquivo até 100 GiB, uma exportação por 24 horas; a página pública consultada usa GB na apresentação. Não foi medido o tamanho atual nem iniciado export. Se a opção não aparecer, enviar captura sem credenciais; não confundir Backups com Exportação.

**Inclui:** estrutura e dados completos do banco, contas Auth com hashes de senha. **Não inclui:** binários Storage, código Edge Functions, segredos, chaves API ou configuração de provedores de login. O arquivo é arquivo PostgreSQL comprimido para restauração com `pg_restore` no destino isolado. Não presumir que baixar o arquivo já valida a recuperação.

**Backups diários:** um snapshot diário, até aproximadamente 14 dias; restaura somente o mesmo banco in-place. Sem PITR, sem restauração parcial garantida e sem clonagem de dados por Remix. Nenhum timestamp ou quantidade de snapshots foi consultado — somente o dono vê a lista. Restaurar é permanente: dados posteriores se perdem, schema também volta; exportar estado atual antes.

Não há ferramenta nesta sessão que inicie/baixe o export completo. Não foi executado nem oferecido dump por psql/CLI; o caminho de export do produto é o mecanismo utilizado no plano. A senha administrativa Cloud não é fornecida ao dono; não pedir chave service-role Cloud.

## Validação da cópia restaurável (ainda NÃO realizada)

- Registrar timestamp UTC, origem, tamanho do arquivo recebido e checksum do ARQUIVO (nunca checksum de senha/chave). Manifesto privado fora do GitHub.
- Validar arquivo legível e restaurar em projeto descartável **distinto** do destino existente e da produção. Revisar extensões e versões antes; não usar PostgreSQL vanilla como prova de compatibilidade dos schemas gerenciados.
- Conferir schema, contagens exatas, chaves únicas, FKs e constraints validadas; contagem igual não garante conteúdo igual.
- Testar conta Auth preservada sem imprimir hash/senha; reconfigurar redirect/provider/segredos no destino isolado.
- Restaurar arquivos em buckets equivalentes e testar upload/download autorizado e recusa anônima. Manifesto de arquivo independente do export PostgreSQL.
- Rotinas devem permanecer desativadas no staging até validação explícita para não duplicar envios, gastos, webhooks ou coletas.
- Registrar resultado real com data; se falhar, permanecer bloqueado. Não editar diretamente tabelas de auth/storage para contornar compatibilidade.

O workflow legado `.github/workflows/c16-database-backup.yml` existe, mas não é evidência de export Cloud nem recuperação: depende de credenciais não confirmadas, usa dump genérico, e a etapa de restauração não declara a variável de cifra como a etapa anterior. Não executado, removido ou alterado; não reutilizar cegamente. Verificar histórico real dos runs/artefatos em fase autorizada.

## Matriz comparativa obrigatória

| Categoria | Origem verificada | Destino | Critério antes de transferir |
|---|---|---|---|
| Tabelas, RLS, PK/FK | 131/131/131/250; detalhes por tabela | Não verificado | Objetos equivalentes + escopo tenant |
| Colunas/tipos | 1.566; ordem, nulabilidade, tipo, identidade | Não verificado | Defaults, generated e casts sem perda |
| Índices/constraints | 287/782; uma CHECK não validada | Não verificado | Expressões, unicidade e validade |
| Políticas | 269 públicas; nomes/roles/comandos lidos | Não verificado | USING/WITH CHECK e grants semânticos |
| Triggers | 92 no escopo public/auth/storage | Não verificado | Ordem, eventos, argumentos e função |
| Funções | 72 públicas; assinatura/fingerprint/search_path | Histórico: 18 | Comparar definição completa, owner/grants/dependências private |
| Extensões/enums | Sete extensões, quatro enums | Não verificado | Disponibilidade/versão/ordem de valores |
| Migrações | 68 Drizzle; 90+23 SQL no repo | Não verificado | Reconciliar hash e objeto, não quantidade apenas |
| Dados | Contagens Radar e subset negócio exatas | Não verificado | Todas as tabelas, conteúdo e integridade |
| Auth | Um usuário | Histórico: um | Identidade/UUID/senha/redirect/claims preservados |
| Storage | Um bucket privado, três objetos | Histórico: zero | Conteúdo, caminho, MIME, RLS e download |
| Edge Functions | Fonte legada payment-webhook no repo | Não verificado | Lista efetivamente implantada; preservar endpoints legados |
| Server/API routes | Rotas TanStack modernas no repo | Não verificado | Runtime Vercel + auth + segredo + assinatura |
| Cron | Seis jobs Cloud, dois Vercel declarados | Histórico: um | Escolher um executor por tarefa, sem duplicação |
| Logs/backup | Catálogo e linter lidos | Não verificado | Recuperação comprovada e alarmes reais |

Não copiar funções internas de schemas gerenciados por SQL artesanal. Auth, Storage e extensões usam mecanismos suportados do provedor. Funções públicas que dependem de `private` precisam ter essas dependências inventariadas antes de restaurar. Catálogo preliminar não contém expressões completas: exige comparação semântica adicional.

## Fases e aprovação

### A — Preparação (atual, parcial)
Inventário origem/código documentado; alvos observados parcialmente; destino privado/backup não disponíveis. Não há transferência aprovada.

### B — Staging (bloqueado)
Criar/usar terceiro ambiente explicitamente isolado, após escolha/acesso do dono. Preview da branch não serve de prova de isolamento. Declarar `NINJA_DEPLOYMENT_ENV=staging` e rótulo `NINJA_EXPECTED_BACKEND`; browser e server precisam apontar ao mesmo alvo, incluindo issuer MCP. A ferramenta local só verifica declaração, não altera valores. Configurações geradas serão mantidas conforme regras da plataforma; não editar client/config auto-gerados.

### C — Transferência (bloqueado)
Somente com backup restaurado, inventário destino e aprovação de escopo. Schema compatível → dados → relações/índices → funções/triggers → políticas/grants → Storage → Auth suportado → segredos/rotas → jobs. Não aplicar 113 arquivos SQL em sequência: classificar já aplicado, equivalente, conflitante, ausente e legado. Edge Functions modernas NÃO substituem automaticamente server functions TanStack; preservar stack e planejar portabilidade por capacidade.

### D — Validação (bloqueado)
Login, logout, reset (envio externo exige consentimento), RLS com contas isoladas de teste, CRUD por módulo com releitura, upload/download, APIs protegidas, assinaturas webhooks, idempotência, jobs controlados, Radar/globo, CRM/campanhas/vendas/AI Factory/Creator/SEO/fábrica/PROMAX. Sem gerar campanha, compra ou IA paga sem autorização. Anexar evidência com URL, UTC e resultado sem token.

### E — Cutover (NÃO autorizado)
Apresentar comparativo completo e plano de janela: breve congelamento de escritas, última reconciliação, endpoints/redirects/Storage URLs/MCP/webhooks e jobs com executor único. Pedir autorização **específica**, manter origem e release anterior disponíveis. Reversão de código não reverte dados escritos no destino: planejar reconciliação/replay antes de alternar de volta. Não apagar origem depois da troca automática.

## Bloqueios atuais
Sem export/restauração, sem acesso ao destino privado, sem configuração server da Vercel, sem staging confirmado. A ferramenta pura retorna bloqueios; nenhum resultado de ferramenta autoriza execução sozinho. Tudo de transferência permanece planejado.
