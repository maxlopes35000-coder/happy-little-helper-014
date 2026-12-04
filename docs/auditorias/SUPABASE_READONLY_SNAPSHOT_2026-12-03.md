# NINJA PROMAX — Snapshot de auditoria Supabase
Data da consulta: 2026-12-03
Projeto: NINJA PROMAX
Escopo: somente leitura; nenhuma tabela, migration, policy, segredo ou configuração foi alterada.

## Estado observado
- Projeto Supabase `piyqajwbrhewxisgkzgg`: ACTIVE_HEALTHY, região sa-east-1, PostgreSQL 17.6.
- Schema public: 82 tabelas listadas; RLS habilitado nas 82 tabelas listadas.
- Migrações registradas pelo painel: histórico presente até 2026-10-05 na listagem retornada; isso não prova equivalência completa com o histórico Git.
- Health checks: consulta completada sem findings de health.

## Avisos de segurança
- Auth Leaked Password Protection Disabled: proteção contra senhas comprometidas está desabilitada. Revisar e habilitar pelo painel oficial, após avaliar impacto de autenticação.

## Avisos de performance
- Auth RLS Initialization Plan: 30 ocorrências; políticas reavaliam auth/current_setting por linha. Recomenda-se revisar uso de `(select auth.uid())`/funções equivalentes, preservando semântica e cobertura de testes.
- Duplicate Index: 1 ocorrência em payment_webhook_events; revisar índice duplicado antes de qualquer remoção.
- Multiple Permissive Policies: 32 ocorrências; revisar sobreposição e lógica OR das políticas antes de consolidar.

## Próximos passos seguros
1. Comparar schema remoto, migrations Git e tipos gerados antes de propor DDL.
2. Mapear cada policy afetada, função helper, tabela, testes e dependentes com Graphify e Supabase.
3. Propor correções em branch/PR e validar em ambiente isolado; não alterar produção diretamente.
4. Para leaked password protection, apresentar a configuração e possíveis efeitos no login e solicitar aprovação antes de ativar.
5. Nunca remover índice ou consolidar RLS apenas para zerar warnings; comprovar equivalência de acesso primeiro.

## Limitações
Este snapshot é uma fotografia da resposta das ferramentas no momento da consulta. Os warnings são recomendações de revisão/performance e não prova automática de falha explorável. A listagem de tabelas não certifica ausência de tabelas em outros schemas nem a qualidade semântica de cada policy.