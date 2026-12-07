# Auditoria do Ninja AI — `/conversa-ia`

Data: 07/12/2026

## 1. Sintoma relatado

Tela do Ninja AI com área central enorme e vazia, mascote isolado e aviso "Sem projeto aberto". Sem ação possível.

## 2. Causa raiz encontrada no código

Arquivo: `src/routes/conversa-ia.tsx`

```tsx
{!projectLoading && !projectId && (
  <Led id="ninja-sem-projeto" estado="aviso" rotulo="Sem projeto aberto" detalhe="crie ou escolha um projeto" />
)}
```

Essa é a **única** coisa renderizada quando não há projeto ativo. O componente `Led` é uma linha de status, não um estado vazio. Resultado:

- a área de conversa não é montada (`ChatWindow` só existe com `projectId`);
- a barra lateral de projetos já existe, mas em telas grandes ela só **lista** projetos — não cria nenhum;
- em mobile essa lista está dentro de uma gaveta fechada;
- se a conta tem zero projetos, a lista fica vazia e o usuário não tem saída.

O aviso mandava "crie ou escolha um projeto" sem oferecer nem criar nem escolher de forma óbvia. Era um beco sem saída.

## 3. Correção implementada

Novo componente `SemProjeto` em `src/routes/conversa-ia.tsx`, renderizado no lugar do `Led`:

1. Emblema do Ninja + explicação curta de por que a conversa depende de um projeto.
2. **Lista de projetos existentes** como botões grandes (toque), que abrem na hora.
3. **Criar projeto** direto na tela: campo de nome + botão.
   - chama a RPC existente `create_ninja_organization`, a mesma que o onboarding usa;
   - cria organização + espaço de trabalho + projeto em uma chamada;
   - ao voltar, seleciona o projeto criado e abre a conversa, sem recarregar a página.
4. Estado de erro explícito se a criação falhar, com o motivo do banco (truncado em 140 caracteres), sem engolir o erro.

Nada de mock: se a RPC falhar, aparece o erro e nada é marcado como criado.

## 4. O que NÃO mudou

- O transporte do chat continua exigindo `projectId`. Isso é correto: histórico, memória e contexto são por projeto. O que mudou é que agora existe caminho de um clique para ter um.
- Nenhuma resposta fictícia foi adicionada.
- Nenhuma rota foi criada ou removida.
- Nada de produção foi alterado nesta rodada; a mudança está em branch + PR.

## 5. Verificação

- `bun run build` → exit 0 com a alteração aplicada.
- Teste manual em produção pendente: a mudança não foi publicada (instrução da missão: sem deploy de produção sem autorização). O PR gera preview da Vercel para validação.

## 6. Pendências conhecidas desta tela (não bloqueiam o uso)

| Item | Estado |
| --- | --- |
| Conversa, streaming, histórico no banco | implementado, depende de provedor de IA com cota |
| Anexos (imagem, arquivo, link) | implementado |
| Voz (microfone, mãos livres, fala) | implementado, depende de permissão do navegador |
| Diagnósticos, recomendações, cérebro do projeto, sala de controle | existem como rotas separadas e continuam na navegação |
| Memória por projeto | implementada via `projectId` na conversa |
