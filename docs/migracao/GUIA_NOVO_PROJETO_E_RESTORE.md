# Guia — projeto novo e vazio para testar a cópia

> **Substituído em 29/11/2026 UTC por `docs/migracao/PLANO_MIGRACAO_PIYQAJ.md`.** O dono decidiu migrar diretamente para o projeto independente já existente (`piyqajwbrhewxisgkzgg`), sem criar projeto "ninja-teste". Mantido apenas como histórico.

28/11/2026 23:25 UTC. Max respondeu ao cartão: **"Sim, crio um novo"**.
O projeto de destino de antes (`piyqajwbrhewxisgkzgg`, 82 tabelas e 1 conta de login) **fica intocado**.
Nada aqui foi criado, restaurado ou apagado por mim: as criações e cliques são do dono.

## Por que um projeto novo

Restaurar em cima de um banco que já tem 82 tabelas daria conflito de nomes e mistura de dados.
O teste precisa de um banco **vazio**, separado da produção, para provar que a cópia volta sozinha.

## Quem faz o quê

| Passo | Quem faz | Por quê |
|---|---|---|
| Criar o projeto novo | **Max** | É a conta dele e pode ter custo |
| Rodar o verificador no arquivo | **Max** (o arquivo está no computador dele) | O arquivo não foi enviado ao chat e não deve ser |
| Ler a tela e conferir os números | **Lovable** | Comparar com a lista-base de 131 tabelas |
| Restaurar | **Lovable, só depois de autorização específica** | Escrita em banco |
| Baixar os arquivos de mídia | **Max** | Storage não entra no export do banco |

## Parte 1 — criar o projeto novo e vazio

1. Entre na sua conta independente do banco (a mesma onde está o `piyqajwbrhewxisgkzgg`).
2. Crie um **novo projeto** com nome fácil, por exemplo `ninja-teste`.
3. Na tela de plano, **confira o preço antes de confirmar**. Se aparecer cobrança que você não quer, pare e me avise — eu não escolho plano nem custo por você.
4. Escolha a região que a tela oferecer e **anote qual você escolheu**.
5. Crie uma **senha do banco** agora, no seu computador. Ela só vale para esse projeto novo. **Não mande a senha no chat.**
6. Espere o projeto terminar de criar (a tela avisa quando está pronto).
7. Me mande só o **código curto do projeto novo** (o identificador que aparece na tela, tipo `abcdefghij12`). Isso não é senha.

**Prova de que está vazio:** antes de qualquer restauração, a checagem precisa mostrar `tabelas_no_export` do lado do destino = 0 tabelas de aplicação. Se já houver tabelas, não restauramos ali.

## Parte 2 — conferir o arquivo que está em Downloads

Os arquivos já estão na sua pasta de Files: `confer-backup.ps1`, `confer-backup.sh`, `origem-tabelas.txt` e `COMO_CONFERIR_BACKUP.md`.

Copie os três primeiros para a pasta **Downloads** e rode o que corresponde ao seu computador:

- **Windows:** `powershell -ExecutionPolicy Bypass -File "$env:USERPROFILE\Downloads\confer-backup.ps1"`
- **Mac:** `bash ~/Downloads/confer-backup.sh`

O que a tela precisa mostrar: `cabecalho: PGDMP`, `tabelas_no_export: 131`, `faltando_no_export: 0`, `extras_no_export: 0`.
Me mande a tela inteira. Se aparecer `pg_restore nao foi encontrado`, me avise que eu te passo como instalar — sem isso a parte de dentro do arquivo não é conferida.

## Parte 3 — restaurar (só depois das duas partes acima)

Depois que o verificador passar **e** você autorizar especificamente "restaura no projeto novo", o comando é este:

```bash
pg_restore --no-owner --no-privileges \
  --dbname="a conexão do projeto novo" \
  happy-little-helper-014_261127.backup
```

- **Sem** `--clean` e **sem** dropar schema: o destino está vazio, não precisa apagar nada.
- A conexão do projeto novo entra **só no seu computador**, digitada por você.
- Se aparecer erro de extensão ou schema gerenciado, paramos e registramos — não forçamos o import.

## Parte 4 — depois de restaurar

Rodar `docs/migracao/validacao-pos-restauracao.sql` no projeto novo e comparar com a origem:
tabelas, RLS, políticas, triggers, funções, migrações, contagens de referência e número de contas de login.
Só então a cópia é considerada recuperada.

## Fora do export do banco

- **Arquivos de mídia** (`creator-media`): baixados à parte; o export do banco não leva binários.
- **Chaves, senhas de provedores, configuração de login e redirecionamentos**: reconfigurados à parte.
- **Funções da aplicação e rotas**: estão no código do GitHub, não no banco.

## Critérios de parada

Parar se: o destino não estiver vazio; o verificador falhar; faltar tabela; houver erro de extensão/schema gerenciado; qualquer passo precisar de credencial que você não queira digitar; ou se for mexer na produção.
