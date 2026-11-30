# NINJA PROMAX — Verificação read-only do destino independente

**29/11/2026 · consulta direta ao projeto Supabase independente · sem escrita**

## Identificação e saúde

- Projeto: NINJA PROMAX
- Ref: `piyqajwbrhewxisgkzgg`
- Região: `sa-east-1`
- Estado informado pela API: `ACTIVE_HEALTHY`
- PostgreSQL: `17.6.1.166` (engine 17)

## Catálogo público observado nesta consulta

Consulta direta ao projeto, em 29/11/2026:

| Objeto | Contagem |
|---|---:|
| Tabelas base em `public` | 82 |
| Funções em `public` | 18 |
| Policies em `public` | 129 |
| Triggers não internos em `public` | 5 |
| Tabelas públicas com RLS desabilitada | 0 |
| Buckets de Storage | 0 |
| Objetos de Storage | 0 |

A listagem de tabelas retornou 82 tabelas, todas com RLS habilitada. Há 1.345 linhas em `ninja_cleanup_runs`, 5 em `ninja_retention_policies` e 5 em `ninja_api_endpoint_registry`; perfis, organização, workspace, projeto e onboarding retornaram uma linha cada. A maioria das tabelas funcionais retornou zero linhas. Não foram consultados valores de registros pessoais.

## Migrações, extensões e funções de borda

- O histórico de migrações retornou 38 entradas.
- A lista de extensões mostra `pgcrypto`, `uuid-ossp`, `pg_cron`, `pg_stat_statements` e `supabase_vault` instaladas. Muitas outras aparecem apenas como disponíveis, não instaladas.
- Uma Edge Function listada: `payment-webhook`, status ACTIVE, versão 4, `verify_jwt=false`. O estado ACTIVE não substitui teste funcional e a função exige revisão de autenticação própria antes de qualquer migração.
- Advisor de segurança: um aviso WARN — proteção de senha comprometida do Auth desabilitada. Não alterado.
- Advisor de saúde: nenhum finding retornado.

## Interpretação importante

O destino está saudável como projeto Supabase, mas **não está pronto para substituir a origem**. A ausência de buckets e objetos é um bloqueador concreto para mídia privada do usuário, até que os binários e políticas sejam transferidos e testados. A diferença entre 82 tabelas / 18 funções / 129 policies / 5 triggers no destino e os números históricos da origem não permite inferir objetos específicos ausentes sem uma leitura atual e comparável da origem.

O destino tem conteúdo próprio e deve ser preservado. Não executar restauração integral, reaplicar pacote de funções, substituir tabelas, importar Auth ou trocar o backend por simples diferença de contagem.

## Ações realizadas e não realizadas

**Realizadas:** leituras do estado do projeto, catálogo de tabelas, extensões, migrações, Edge Functions e advisors; consulta agregada de catálogo e Storage.

**Não realizadas:** INSERT/UPDATE/DELETE, DDL, migrações, importação/exportação de dados, alteração de Auth, Storage, secrets, OAuth, cron, domínio, billing, deploy ou cutover.

## Próximos passos

1. Obter inventário contemporâneo e sanitizado da origem Lovable Cloud, sem exportar dados pessoais.
2. Acessar privadamente os arquivos originais `database_export` e `Criador Mídia`; validar formato, tamanho, checksum, conteúdo e compatibilidade sem colocá-los no GitHub.
3. Mapear os 3 objetos de mídia informados no inventário histórico para os arquivos reais e o bucket privado `creator-media`.
4. Revisar políticas RLS e a Edge Function `payment-webhook`; não alterar nesta etapa.
5. Confirmar variáveis e host usados pelo build publicado, sem revelar valores secretos.
6. Criar plano de restauração incremental e ensaiá-lo em ambiente isolado antes de qualquer cutover.

**Conclusão:** destino independente acessível e saudável; migração ainda incompleta; Storage vazio; produção original não foi tocada.
