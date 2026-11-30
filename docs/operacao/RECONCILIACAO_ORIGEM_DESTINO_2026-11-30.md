# Reconciliação origem Cloud × destino Supabase — próxima execução segura

**Atualizado em 30/11/2026 · branch isolada · sem alterações no runtime ou nos bancos**

## Evidência nova da origem

Auditoria somente leitura da origem Lovable Cloud, com evidências de 30/11/2026 aproximadamente 02:22–02:26 UTC:

| Objeto | Origem Cloud observada |
|---|---:|
| Tabelas públicas | 131 |
| Views públicas | 1 |
| Funções públicas | 72 |
| Funções privadas | 5 |
| Triggers públicos não internos | 80 |
| Triggers Auth não internos | 1 |
| Policies públicas | 269 |
| Policies Storage | 4 |
| Foreign keys públicas | 250 |
| Usuários Auth | 1 |
| Buckets | 2 |
| Objetos Storage | 4 |

Buckets observados: creator-media (privado, 3 objetos, 2.009.538 bytes) e database_export_27_11_26 (privado, 1 objeto .backup, 4.353.066 bytes). Metadados não provam integridade ou capacidade de restauração.

## Evidência conhecida do destino independente

Consulta anterior ao projeto piyqajwbrhewxisgkzgg: 82 tabelas, 18 funções, 129 policies, 5 triggers, 0 tabelas públicas com RLS desabilitada, 0 buckets e 0 objetos Storage. Projeto ACTIVE_HEALTHY na região sa-east-1.

**As medições não foram feitas na mesma janela.** Reexecutar origem e destino antes da reconciliação final. Contagens não provam equivalência.

## Dependências que impedem a virada imediata

1. O build injeta o host Lovable Cloud como fallback quando faltam variáveis VITE.
2. O ambiente auditado tinha variáveis VITE e server-side apontando para a origem.
3. Login Google usa @lovable.dev/cloud-auth-js.
4. Seis cron jobs dependem de LOVABLE_CRON_SECRET; histórico de execução não foi consultado.
5. Google Ads e Search Console usam gateway de conectores gerenciado.
6. MCP depende de issuer/token e bibliotecas Lovable.
7. Pacote offline contém 77 CREATE OR REPLACE FUNCTION; não aplicar cegamente.
8. A mídia privada da origem não está presente no Storage do destino, segundo consulta anterior.

## Próxima sequência técnica

### A. Inventário sincronizado — somente leitura
- Capturar origem e destino na mesma janela.
- Comparar nomes, tipos, nullability, defaults, constraints, índices, funções e corpos, triggers, policies completas, grants, views e FKs.
- Identificar objetos exclusivos do destino e preservá-los.
- Comparar Auth por UUID e relações sem exportar senhas, hashes ou PII.
- Comparar buckets e objetos por caminho, MIME, tamanho e metadados, sem baixar conteúdo pessoal nesta etapa.

### B. Recuperação de backup e mídia — sem upload ainda
- Confirmar que o arquivo .backup local existe, tamanho e SHA-256.
- Inspecionar cabeçalho/listagem de objetos e compatibilidade PostgreSQL sem executar restore.
- Confirmar os três objetos de creator-media, caminhos e checksums.
- Manter backups fora do GitHub e não compartilhar credenciais no chat.
- Produzir backup do destino antes de qualquer restauração.

### C. Preparação de código em branch
- Preservar fallback atual da origem enquanto a produção depender dela.
- Adicionar configuração explícita por ambiente e validação fail-fast somente em branch de migração, com testes de origem e destino.
- Separar OAuth social do wrapper Lovable após mapear callbacks e provar login em staging.
- Reconciliar cron schedules, método HTTP e segredos; garantir apenas um scheduler ativo por job.
- Mapear gateway Google, MCP, mídia e integrações antes de remover pacotes Lovable.
- Construir e executar smoke tests isolados sem chaves reais em artefatos ou logs.

### D. Critérios para qualquer cutover
- Restore completo demonstrado em ambiente isolado.
- UUID de Auth e ownership preservados.
- RLS e Storage policies equivalentes e testados com papéis distintos.
- Login e refresh de sessão por senha/Google funcionais.
- Upload/leitura privada e arquivos existentes conferidos.
- Seis jobs com execução observada, logs e sem duplicidade.
- Webhooks de pagamento com assinatura válida e teste controlado.
- Build/deploy independente reproduzível, com rollback executável.
- Aprovação explícita do proprietário para janela de virada.

## Limites desta branch

Esta entrega é documentação de engenharia. Nenhum código de produção, banco, Auth, Storage, secrets, OAuth, cron, domínio, billing, deploy ou tráfego foi modificado. Nenhum backup foi restaurado. A origem deve permanecer ativa até os critérios acima serem comprovados.