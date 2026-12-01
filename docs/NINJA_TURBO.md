# NINJA TURBO — etapa inicial, 01/12/2026 UTC

## Entrega operacional

`/ninja-turbo`, no menu principal como **BETA**, reúne estações de ferramentas existentes, contratos de dez responsabilidades e atividade do projeto. Não é um simulador de agentes trabalhando. O escritório compacto não monta o ambiente WebGL repetido nem o mascote flutuante; demais telas mantêm ambos e as preferências existentes.

Estações: Estratégia, Oportunidades, Pesquisa, Produtos, Criação, Oferta, Campanhas, Vendas, Dados e Operações. Cada uma abre ferramentas reais do registro de navegação, sem executar comandos. Busca tolera acentos. Agentes exibem entradas, saídas, fontes do módulo e restrições.

## Implementação

- Regras puras: `src/services/ninja-turbo.ts`; dez contratos, execução própria sempre bloqueada, filtro e seleção de atividade operacional.
- Tela: `src/routes/ninja-turbo.tsx`; sessão requerida pelo AppShell, leitura somente após sessão conhecida e projeto selecionado, cache de um minuto, atualização manual, sem polling.
- Atividade: reutiliza `src/lib/activity-load.ts` e `activity-feed.ts`, não cria tabela paralela. Janela de 30 dias em UTC, no máximo 60 registros por fonte; limite explícito quando atingido. Origem e horário em cada evento. Falhas parciais não viram ausência de atividade.
- Não apresenta contagem de agentes ativos, tarefas concluídas, ganho ou vendas do escritório. Eventos de módulos não são atribuídos aos agentes.
- Cor: token prata existente da Visão Geral; controles reutilizam Button, Tabs e Input.

## Evidências desta etapa

15/15 testes dirigidos em três arquivos: contratos, bloqueio de execução mesmo com aprovação, links registrados, cobertura parcial/limitada, deduplicação de atividade e busca; regressões de navegação e atividade existentes. Suíte global final: 1.269/1.269 em 221 arquivos. Duas falhas iniciais de integração do registro foram corrigidas adicionando token próprio de seção e evidência de diagnóstico, sem mudar asserções. Lint dirigido aprovado; lint global falha com 81 erros/73 avisos anteriores. Build automático observado OK às 03:05:40 UTC; sem execução manual de build/typecheck.

Chromium com sessão da única conta existente, sem criar usuário: `/ninja-turbo` abriu, busca `criacao` localizou Criação, aba Agentes exibiu PROMAX PRODUCT, Atividade retornou leitura OBSERVADA e atualização foi acionada; estação Fábrica abriu `/fabrica`. Telas verificadas em 1280×800 e 390×844, sem overflow horizontal ou erros JS. Movimento reduzido ativado. Capturas temporárias em `/tmp/browser/turbo` não são artefatos permanentes nem medição de desempenho físico.

## O que NÃO está implementado

Escritório 3D navegável, personagens licenciados, dispatcher de agentes, tarefas/leases próprias, histórico de runs, workflow automático, produção Canva, transferência de contexto entre ferramentas. Os nomes dos agentes são contratos de responsabilidade sobre ferramentas, não dez executores de IA independentes. Orquestração exige uma etapa específica, permissões e auditoria no servidor, persistência revisada e aprovação antes de ações comerciais.

## Plano de expansão incremental

1. **Esta etapa:** inventário local, escritório compacto, responsabilidades, atividade e evidência de navegação. Não certifica auditoria integral de todos os fluxos.
2. **Motor visual:** medir cada cena, revisar budgets/dispose/culling, definir catálogo independente e construir escritório 3D opt-in. Dados/ações nunca esperam pela cena. Terceira imagem citada não veio neste anexo; não afirmar que foi usada.
3. **Operações duráveis:** modelar tasks/runs e workflow com contexto, estados, cancelamento, timeout, idempotência e confirmação por ação; revisão de schema antes de aplicar migration.
4. **Fábrica evergreen:** ampliar candidatos/ideias existentes, evidências e scoring puro, sem nova tabela de ideias duplicada nem demanda presumida.
5. **Canva/multiformato:** provar capacidades oficiais, autorização/scopes/custo, então conectar produção/versionamento privado; modo assistido quando API não cobre o formato.
6. **Multiprovedor:** reutilizar catálogo, health, cache e adapters; equivalência de métricas obrigatória antes de fallback. Nenhuma chave de conector é reutilizada como OAuth próprio.
7. **Página→vendas→analytics:** manter versões privadas, consentimento e gates atuais; testes com dados reais e autorização específica para publicação/gasto.
8. **Migração:** backup restaurável validado + catálogo atual do destino + reconciliação e autorização de virada. Nenhum cutover nesta entrega.

Próxima entrega interna: revisão de desempenho visual e catálogo de cenas; não criar executores comerciais para preencher o cenário.