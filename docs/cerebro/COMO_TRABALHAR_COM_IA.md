# Como trabalhar com IA neste projeto

A Ninja AI não roda outras IAs. Mas `CLAUDE.md`/`AGENTS.md`, `docs/cerebro/` e os briefings deixam qualquer IA de código trabalhar bem aqui.

## Fluxo
1. **A Ninja escreve o briefing** (Ninja AI › Cérebro do Projeto › "Escrever meu próximo prompt"), citando arquivos reais.
2. **O Max cola na Lovable** (padrão) **ou** entrega a uma IA de código (Claude Code, ChatGPT com conector do GitHub [a confirmar]) que trabalha no repositório **sempre em branch e Pull Request**, com o Max aprovando.
3. **A Ninja reindexa** (sozinha a cada 30 min ou pelo botão) e diz o que mudou.

## Regras para a IA de fora
- Ler `PROGRESS.md` e `docs/cerebro/REGRAS.md` antes de editar.
- Nunca apagar tabela, dado, rota ou menu; nunca inventar número.
- Nunca colocar segredo em código ou commit.
- Ao terminar: atualizar `PROGRESS.md` e `docs/cerebro/DECISOES.md`.

## Planejado (desligado)
"Provedor premium opcional" (ex.: API da Claude) com teto de gasto diário em R$ e aviso "este COBRA por uso". Não implementado.

## IAs grátis que mexem no código (fora da plataforma) — informação, 11/11/2026
Todas [CONFIRMAR] na página oficial antes de usar; nada aqui foi testado pela plataforma.
- **Jules (Google)**: plano grátis citado com 15 tarefas por 24 h; trabalha no GitHub e abre Pull Request.
- **GitHub Copilot Free**: limitado por mês.
- **Gemini CLI**: o login grátis foi informado como encerrado em 18/06/2026.
Regra: toda IA grátis pode usar o código enviado para treinar. Nunca mande segredo, chave, dado de cliente. Mudança vem por branch + Pull Request.
