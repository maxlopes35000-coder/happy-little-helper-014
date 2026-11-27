# Preparação da migração — pacote operacional

27/11/2026 UTC. Preparação autorizada; restauração e troca de produção NÃO autorizadas. Nenhuma auditoria da origem repetida nesta rodada.

## Artefatos preparados

- Inventário-base já concluído: `docs/auditoria-elite/` (catálogo, não backup).
- Plano existente: `docs/PLANO_MIGRACAO_SUPABASE.md`.
- Resultado nominal dos testes existentes: `docs/migracao/RESULTADOS_30_TESTES.md`.
- Manifesto de prontidão: `docs/migracao/prontidao.json`; estados desconhecidos ficam null, nunca verdadeiro presumido.
- Este roteiro fixa a sequência e critérios de parada, sem comandos que escrevam no banco.

## Ferramenta de verificação do arquivo (adicionada nesta rodada)

- `scripts/verify-dump.sh` — SOMENTE LEITURA, sem rede: identifica o arquivo (formato, tamanho, sha256), lê o índice interno com `pg_restore --list`, conta objetos por tipo e compara as tabelas do schema `public` com `docs/auditoria-elite/origem-tabelas.txt`. Uso: `bash scripts/verify-dump.sh <arquivo-export>`.
- `docs/migracao/validacao-pos-restauracao.sql` — consultas somente leitura para rodar no destino depois de restaurar (tabelas, RLS, políticas, triggers, funções, migrações, contagens de referência, número de contas de login).

**Evidência do teste da ferramenta (27/11/2026 UTC):** foi gerado neste ambiente um arquivo somente estrutura do schema `public` e lido pelo verificador — 131 tabelas, 269 políticas, 250 chaves estrangeiras, 131 marcas de RLS, 112 índices, 80 triggers, 72 funções. A comparação fechou com 131 tabelas na origem, 131 no arquivo, 0 faltando, 0 extras e 0 linhas não reconhecidas. Isso prova o verificador, **não** o backup oficial.

**Limitação descoberta no teste:** um dump completo deste ambiente falha com `permission denied for schema auth`. A conexão desta sessão não lê as contas de login, então a cópia completa com Auth só vem da exportação oficial da Lovable; o verificador servirá para conferir esse arquivo quando ele existir.

## Acesso exato necessário

**Origem:** ferramentas Lovable Cloud existentes, já usadas. Não pedir senha administrativa nem chave service-role Cloud; elas não são disponibilizadas ao proprietário. Export completo pelo produto, não dump artesanal.

**Destino, primeira etapa:** conexão autenticada de leitura ao PostgreSQL, escopo mínimo para catálogo dos schemas public/private da aplicação e agregados de dados; acesso de leitura a metadados/counts Auth e Storage por mecanismo suportado. Não precisa senha dos usuários, hash, token de sessão ou admin key browser. Uma anon/publishable key NÃO basta para comparar catálogo, Auth e objetos privados.

As ferramentas Cloud desta sessão estão vinculadas à origem, não ao destino. Uma permissão verbal ou URL não concede acesso técnico ao destino. Não trocar o banco conectado da Lovable apenas para auditá-lo. Se não houver conexão segura suportada, o proprietário pode fornecer resultados de inventário sem segredos, gerados no destino; isso não permite executar restauração.

**Destino, fase de restauração:** administrador do projeto isolado, com acesso suportado para importar o arquivo PostgreSQL, administrar buckets/arquivos e configurar Auth. Privilegio de escrita só nesse projeto, depois de autorização específica. Configurações de deploy requerem acesso ao projeto Vercel correspondente, não ao banco de origem. Não conceder acesso amplo a conta/organização por conveniência.

Credenciais entram somente por formulário seguro/conexão autorizada compatível; não enviar senha, URL com senha ou service account no chat. Nenhuma credencial de destino foi solicitada ou recebida nesta rodada.

## Dependências do proprietário

1. Exportar e baixar o arquivo completo da origem pelo produto; guardar fora do projeto/GitHub. O arquivo contém Auth/hashes, é sensível: não anexar ao chat como documento comum.
2. Baixar os três arquivos Storage observados e preservar bucket/caminho/MIME; esse número é da auditoria às 03:18–03:24 UTC, não garantia de contagem futura.
3. **Respondido às 03:32 UTC: ainda não existe projeto de restauração isolado.** Criar um projeto separado na conta própria, após escolha e avaliação do custo pelo dono; nenhuma criação com custo será presumida.
4. Disponibilizar acesso seguro de leitura ao destino, ou inventário sanitizado; acesso de restauração separado na etapa aprovada.
5. Autorizar explicitamente restaurar no projeto isolado identificado — não no destino que já tenha dados. O novo ambiente também pode cobrar recursos; não criar/cambiar plano automaticamente.
6. Na fase de deploy, autorizar acesso/configuração Vercel e provedores Auth; chaves externas por canal seguro. Não é necessário fornecer tudo agora.
7. Aprovação final da troca só após recuperação comprovada e testes. A autorização atual é somente preparação.

Captura solicitada anteriormente = **imagem da tela** Mais → Banco de dados → Gerenciar → Configurações, sem credenciais. Não é backup. É opcional se a exportação já estiver visível e você conseguir iniciá-la; não bloqueia preparação.

## Sequência executável quando desbloqueada

| Etapa | Ação | Entrada necessária | Evidência para avançar |
|---|---|---|---|
| P0 | Preparar roteiro/manifesto/mapa/testes | Repo e auditoria existente | Feito nesta rodada; sem leitura repetida do banco |
| P1 | Comparar destino com origem-base | Acesso de leitura ao destino | Divergências por objeto; nenhuma equivalência por contagem apenas |
| P2 | Validar arquivo exportado em ambiente seguro | Arquivo oficial disponível privadamente | Tipo/formato, timestamp e arquivo legível; nenhuma senha/hash nos logs |
| P3 | Validar alvo da restauração | Projeto isolado, acesso e consentimento | Alvo distinto de origem/produção; backup do alvo se já houver qualquer dado |
| P4 | Restaurar pelo mecanismo suportado do provedor | P2/P3 completos | Relatório de import sem conflitos ignorados, comparação estrutural e de dados |
| P5 | Transferir Storage/configurações separadamente | Binários, acesso buckets/Auth/segredos | Conteúdo legível/autorizado, caminhos e identidade preservados |
| P6 | Testes funcionais no isolado | Aplicação apontando só ao isolado | Login/RLS/CRUD/Storage/rotas/jobs; ações externas desativadas ou aprovadas |
| P7 | Preparar janela e reconciliação final | Todos os critérios de recuperação/testes | Consentimento específico para troca; plano de dados escritos depois |

Não gerar comando genérico de pg_restore antes de inspecionar o arquivo e a compatibilidade do alvo. Guia de dump SQL do Supabase CLI não é automaticamente o procedimento para arquivo comprimido exportado pela Lovable. Não usar --clean/DROP/replay cego de migrações nem sobrescrever schemas gerenciados para forçar import.

## Cobertura de uma cópia integral

| Elemento | Fonte e tratamento |
|---|---|
| Schema e dados, Auth incluindo hashes | Export oficial Cloud; validar import em projeto independente isolado |
| Funções SQL/triggers/políticas/índices/enums | Estrutura do export + comparação semântica posterior; dependências private/extensões precisam compatibilidade |
| Binários Storage | Download separado pelo proprietário; reenvio via fluxo suportado de Storage e teste |
| Server functions e rotas TanStack | Código GitHub, deploy compatível; não estão no banco e não são Edge Functions |
| Edge Functions legadas | Código e configuração de implantação separados; export do banco não inclui código |
| Secrets/API keys/config Auth/redirects | Reconfiguração segura separada; export não as contém |
| Schedules e integração de publicação | Declarar/reativar um executor por job após validação; não duplicar origin/destino |

Uma restauração da origem por Backups reverte a origem: NÃO é o método deste plano. Backups/export não contêm os arquivos Storage. Nenhum procedimento é garantia de recuperação antes do teste real.

## Critérios de parada

Parar se alvo for origem/produção; backup ilegível; discrepância Auth/Storage; incompatibilidade de extensão/schema gerenciado; configuração mista; permissões falhas; job duplicado; operação externa não autorizada. Preservar tudo e registrar o bloqueio. Reversão de código não desfaz novas gravações em outro banco.

## Referências oficiais

- https://docs.lovable.dev/features/database-backups — caminho de export, escopo e migração.
- https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore — orientações do destino; não executar seus passos de dump contra Cloud.
