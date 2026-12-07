# Diagnóstico do projeto original — o que é acessível e o que não é

Data: 07/12/2026
Projeto Lovable informado: `87600a91-e101-4e0f-88e5-48641df5d25b`

## 1. Acesso ao código-fonte original: INDISPONÍVEL

Não existe caminho público, sem autenticação, para ler o código-fonte de um projeto Lovable a partir do ID. O ID informado (`87600a91-...`) não abre nada sem sessão na conta que é dona do projeto.

Também não há token da Lovable disponível nesta operação, e a própria instrução da missão proíbe consumir créditos da Lovable.

**Consequência:** nenhuma comparação de arquivo, componente, hook, serviço ou migration contra o código original foi feita. Não há como afirmar "este componente existia e foi removido" com base em código que não foi lido.

Isso não é uma limitação contornável por engenharia. É falta de acesso.

## 2. O que É acessível: o build publicado

O domínio `https://happy-little-helper-014.lovable.app` continua no ar e serve um build real da aplicação.

Evidência coletada:

```
GET https://happy-little-helper-014.lovable.app/            -> HTTP 200
título                                                       -> NINJA PROMAX — Entrar no centro de comando
entry bundle                                                 -> /assets/index-BieMLp6Z.js  (422.631 bytes)
chunk da navegação                                           -> /assets/AppShell-CfXm1GWt.js (220.731 bytes)
```

Esse build contém, em `AppShell`, o array de navegação da aplicação (mesma estrutura de `navigation-registry`), com **81 destinos `to:` únicos**.

Isso é evidência de **interface publicada**, não de código-fonte. Serve para comparar rotas e módulos visíveis. Não serve para provar que uma função interna existe, que uma query é igual ou que uma tabela foi criada.

## 3. O que esse build mostra sobre o estado do projeto

Duas conclusões diretas, tiradas do bundle:

1. A navegação do build da Lovable é **praticamente idêntica** à do repositório independente atual, e **menor** em número de abas.
2. O build da Lovable já contém abas criadas durante a fase de evolução (`/ninja-organica`, `/postador-automatico`, `/campaigns?aba=publicacao-gratuita`). Ou seja: **não é um build antigo anterior ao trabalho de migração** — é um build próximo do estado atual.

Isso contradiz a premissa de "a versão independente perdeu funcionalidades da versão original". Pelo que é observável, a versão independente é **superconjunto** do build da Lovable.

## 4. O que permanece sem resposta

Estas perguntas exigem acesso ao código original e **não podem ser respondidas hoje**:

- Algum componente interno foi substituído por versão mais simples?
- Alguma query, RPC ou policy do banco original foi alterada na migração?
- Alguma fonte de dados foi removida do backend (não da interface)?
- Existe algum módulo do projeto `87600a91-...` que nunca chegou a ser publicado no domínio acima e, portanto, não aparece no bundle?

Para responder isso é necessário **um** destes acessos:

| Acesso | O que destrava |
| --- | --- |
| Export ZIP do projeto Lovable (Dev Mode → Download codebase) | Comparação arquivo a arquivo |
| Repositório GitHub original conectado ao projeto Lovable | `git log` e diff real |
| Token/sessão de conta com acesso ao projeto | Leitura direta do código |
| Dump do banco original (schema + contagens) | Comparação de tabelas, policies e migrations |

Sem um desses, qualquer "matriz de diferenças" no nível de arquivo seria invenção.

## 5. Método usado nesta auditoria

Tudo o que está documentado em `MATRIZ_LOVABLE_VS_INDEPENDENTE.md` foi obtido por:

1. Leitura do bundle publicado da Lovable (rotas da navegação).
2. Inventário completo do repositório independente (rotas, módulos, serviços).
3. Diferença entre os dois conjuntos.

Onde a evidência não existe, o documento diz **NÃO VERIFICÁVEL**, em vez de supor.
