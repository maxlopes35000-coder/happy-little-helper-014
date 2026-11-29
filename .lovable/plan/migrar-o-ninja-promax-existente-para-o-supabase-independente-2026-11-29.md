# Migrar o NINJA PROMAX existente para o Supabase independente (piyqajwbrhewxisgkzgg)

Mesmo app, mesmo código, mesmo repositório. Nenhum projeto novo é criado (nem Lovable, nem Supabase). O Lovable Cloud continua ligado e servindo a produção até a última etapa. O guia anterior, que falava em criar um projeto "ninja-teste", fica substituído por este.

## Situação confirmada
- Origem (Lovable Cloud): 131 tabelas, 72 funções, 1 conta, 2 buckets, 4 arquivos. Ativa.
- Destino (piyqajwbrhewxisgkzgg): ativo, cerca de 82 tabelas, parte com dados. Não está vazio e não é uma cópia completa.
- Hoje o app aponta para o Cloud em três lugares: `src/config/public-backend.ts` (endereço e chave de reserva), `vite.config.ts` (injeta esses valores quando o build não recebe `VITE_SUPABASE_*`) e `src/integrations/supabase/client.ts` (gerado automaticamente, lê `VITE_SUPABASE_*`). `src/integrations/lovable/index.ts` usa o login social da Lovable (`@lovable.dev/cloud-auth-js`), que só funciona com o Cloud.
- Os arquivos `database_export` (`happy-little-helper-014_261127.backup`, 4,2 MB) e "Criador Mídia" estão no computador do Max. Eu ainda não os inspecionei.

## Etapas

1. **Conferir o backup no computador (Max, 5 min)**
   Rode `confer-backup.ps1` (Windows) ou `confer-backup.sh` (Mac/Linux), que já foram entregues, na pasta Downloads. Cole nesta conversa **só o texto que aparecer na tela**. Não anexe o arquivo `.backup`, porque ele tem dados e senhas cifradas.
   Pronto quando: o resultado lista 131 tabelas e contas, sem erro.

2. **Raio-X do destino, só leitura (eu)**
   Preciso de acesso de leitura ao piyqajwbrhewxisgkzgg. A forma mais segura é conectar o projeto pelo conector Supabase nesta conversa, sem colar senha. Com isso eu gero uma lista tabela por tabela com três grupos: falta no destino (cerca de 49), existe e está vazia, existe e tem dados. Também listo funções, triggers, políticas, buckets e o cron.
   Max decide: se as linhas que já estão no destino precisam ser mantidas ou se eram testes.

3. **Cópia de segurança do destino antes de qualquer escrita (Max)**
   No painel do próprio Supabase dele: Database → Backups, ou um `pg_dump` local. Sem isso não passamos para a etapa 4.

4. **Completar a estrutura no destino, sem apagar nada (eu, com autorização)**
   Aplicar as migrações do repositório (`supabase/migrations`) só para o que falta: tabelas, funções, triggers, RLS, GRANTs e índices. Tudo aditivo, sem DROP nem TRUNCATE. Depois comparo de novo com `docs/migracao/validacao-pos-restauracao.sql` até bater 131/131 e 72 funções.

5. **Trazer os dados do backup (Max roda no computador, eu preparo o comando)**
   - Contas: só a conta do Max (`auth.users` e `auth.identities`), em modo só dados, mantendo o mesmo id para que os vínculos continuem certos.
   - Tabelas vazias no destino: `pg_restore --data-only`, tabela por tabela, com os gatilhos desligados apenas durante a carga.
   - Tabelas com dados no destino: conforme a escolha da etapa 2. Se forem testes, a substituição precisa de autorização explícita e da cópia da etapa 3. Se forem reais, faço uma junção linha a linha, sem sobrescrever.
   - Nunca usar `--clean`, e o banco de destino é sempre o do comando, nunca o Cloud.

6. **Arquivos do "Criador Mídia" (Max envia, eu confiro)**
   Criar no destino os mesmos 2 buckets, com os mesmos nomes e a mesma configuração privada, mais as políticas de `storage.objects`. Descompactar no computador mantendo as pastas `<project_id>/...` e enviar pela tela Storage do Supabase dele, ou por um script local que eu entrego. Depois confiro que os 4 caminhos batem com as referências nas tabelas.

7. **O que não vem no backup e precisa ser refeito à mão**

| Item | Como |
|---|---|
| Secrets (Groq, Cloudflare, chaves de cifra do GitHub Brain e dos webhooks) | Max cadastra no destino e no host. A chave de cifra precisa ser a MESMA, senão os tokens salvos ficam ilegíveis |
| Login Google / Lovable | Login com senha funciona. O Google precisa ser configurado no destino. O login "Lovable" não existe fora do Cloud: o botão some ou é trocado |
| 6 jobs de cron | Recriar no destino com um segredo novo, sem duplicar os do Cloud enquanto os dois estiverem ligados |
| Edge Function legada de pagamento | Publicar só se ainda for usada |
| Webhooks Stripe/Kiwify/Hotmart, OAuth do MCP, Google Ads/GSC | Trocar as URLs de retorno só na virada |

8. **Testar o app contra o destino sem tocar na produção (eu)**
   Rodar uma prévia local ou de staging com `VITE_SUPABASE_*` apontando para o destino, sem mudar o código publicado. Passar a suíte de 30 testes e um smoke autenticado nas telas principais, comparando contagens com a origem.

9. **Virada gradual (só com autorização final do Max)**
   Mudar `public-backend.ts` e as variáveis do host para o destino e manter o Cloud ligado como volta rápida por um período combinado. Só depois disso se discute desligar o Cloud.

## O que precisa de autorização humana
Etapa 2 (conectar a leitura), etapa 3 (backup do destino), etapa 4 (escrever estrutura), etapa 5 (carga e qualquer substituição), etapa 6 (envio dos arquivos), etapa 7 (secrets e provedores), etapa 9 (virada). Nada disso gera cobrança nova, a não ser que o plano do Supabase dele exija. Isso deve ser conferido na tela antes de confirmar.

## O que anexar e onde
- Nesta conversa: só o texto de saída da etapa 1 e prints sem senhas.
- O `.backup` e o "Criador Mídia" não vêm para o chat. Ficam no computador e são usados direto nos comandos e na tela Storage do Supabase dele.

## Detalhes técnicos
- `client.ts` e `lovable/index.ts` são gerados automaticamente e não serão editados. A troca é feita por variáveis e por `public-backend.ts`. O login social da Lovable recebe um caminho alternativo atrás de uma condição.
- Comparação com `scripts/verify-dump.sh` e `validacao-pos-restauracao.sql`. As regras de `mem://constraints/infra-independencia.md` são mantidas.
