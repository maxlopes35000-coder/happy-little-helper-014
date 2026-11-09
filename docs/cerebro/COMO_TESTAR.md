# Como testar

- Testes automáticos: `bunx vitest run` (todos) ou `bunx vitest run src/services/project-brain.test.ts` (um arquivo). Cada regra nova ganha um teste ao lado (`*.test.ts`).
- Checagem de tipos: `bunx tsgo --noEmit`.
- Tela: abrir no navegador logado, clicar, e conferir no banco que gravou (sucesso só depois de reler).
- Agendamentos (`/api/public/cron/*`) só rodam no site publicado e recusam chamadas sem o segredo do agendador (401).

## Cérebro do Projeto — roteiro
1. Ninja AI › Cérebro do Projeto → colar a chave → "Guardar e testar" → deve mostrar "Conectado" e a prova de escrita (Nível 1: 403 recusado).
2. Reindexar → "Ver ignorados" deve listar `.env`, chaves e binários, nunca o conteúdo.
3. Perguntar "Onde fica o Radar?" → resposta cita `caminho:linhas`; pergunta sobre algo inexistente → "Não encontrei no repositório."
4. Sem chaves Groq/Cloudflare → "indisponível agora".
5. Revogar → registro mostra "chave apagada do cofre"; revogar também no GitHub.
