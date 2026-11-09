# NINJA PROMAX — leia primeiro

**O que é:** um centro de comando para negócios digitais (infoprodutos e vitrine de afiliado), em português do Brasil, com alcance global. Junta Radar de mercado, campanhas, vendas, lucro, conteúdo, CRM, automações supervisionadas e uma IA (Ninja AI) que só fala com base em dados reais.

**Para quem:** uso pessoal de um dono (Max), com equipe opcional por papéis (Owner, Admin, Manager, Viewer…). Marca anônima: nunca pede nem mostra CNPJ. Produtos físicos são vitrine de afiliado, não estoque próprio.

**Princípio central:** nenhum número inventado. Todo dado diz de onde veio (OBSERVADO, MANUAL, ESTIMADO, DEMONSTRAÇÃO…). Tela sem tabela ou lógica pronta aparece como EM BREVE no menu.

**Onde está cada coisa:**
- Telas: `src/routes/` (uma por arquivo; menu em `src/config/navigation-registry.ts`).
- Regras puras (cálculos, decisões): `src/services/` — com testes `*.test.ts` ao lado.
- Servidor: `src/lib/*.functions.ts` (funções chamadas pela tela), `src/lib/*.server.ts` (só servidor), `src/routes/api/public/*` (agendamentos e webhooks).
- Banco: `drizzle/migrations/` (atuais) e `supabase/migrations/` (antigas).
- Estado e evidências: `PROGRESS.md`. Fila: `roadmap.md`.

**O que a IA não consegue ver pelo repositório:** dados do banco, segredos, configurações do painel da Lovable e o que está publicado. Para isso é preciso abrir o app.

Status deste arquivo: escrito a partir de auditoria do código em 09/11/2026. Partes "a confirmar" estão marcadas nos outros arquivos.
