# Expansão multifonte — fontes oficiais abertas (rodada 1)

Data: 07/12/2026  
Escopo: catálogo e planejamento técnico. **Nenhum coletor novo é considerado ativo nesta rodada.** A inclusão no catálogo não significa conexão, autorização, coleta ou cobertura validada.

## Objetivo

Ampliar o Radar com fontes oficiais complementares para contexto macroeconômico, consumo, varejo, comércio exterior e velocidade de temas/notícias. Cruzar sinais de atenção e busca com contexto de mercado sem confundir indicadores macroeconômicos com demanda por um produto, intenção de compra ou vendas.

## Fontes adicionadas ao catálogo universal

| Fonte | Cobertura e utilidade | Acesso | Estado nesta rodada |
|---|---|---|---|
| IBGE SIDRA | Brasil: inflação, varejo, indústria, população, renda e trabalho | API pública, sem chave | Catálogo; coletor pendente |
| Banco Central SGS | Brasil: séries de câmbio, juros, crédito e indicadores macro | API pública; confirmar limites por série | Catálogo; coletor pendente |
| Eurostat | União Europeia: consumo, varejo, preços e indicadores econômicos | REST/SDMX público e gratuito | Catálogo; coletor pendente |
| OECD SDMX | Comparação internacional de consumo, e-commerce, renda e economia | API gratuita; termos e rate limits | Catálogo; coletor pendente |
| UN Comtrade | Comércio internacional por país, parceiro e código de produto | Conta/chave gratuita; limites do plano gratuito | Catálogo; aguardando chave e coletor |
| GDELT | Notícias e eventos globais para detectar temas emergentes | Dados/API públicos; validar termos e limites por endpoint | Catálogo; coletor pendente |
| U.S. Census Bureau | EUA: população, renda, comércio e indicadores de varejo | Chave gratuita para acesso regular | Catálogo; aguardando chave e coletor |
| U.S. Bureau of Labor Statistics | EUA: preços, inflação, emprego e salários | API v1 pública sem chave; v2 requer registro | Catálogo; coletor pendente |

## Fontes oficiais e documentação consultada

- IBGE — API de dados: https://servicodados.ibge.gov.br/api/docs/
- Banco Central — Portal de Dados Abertos: https://dadosabertos.bcb.gov.br/
- Eurostat — acesso REST/SDMX gratuito: https://ec.europa.eu/eurostat/en/web/user-guides/data-browser/api-data-access/api-introduction
- OECD — acesso por API gratuito, com termos e limitação de tráfego: https://www.oecd.org/en/data/insights/data-explainers/2024/09/api.html
- UN Comtrade — limites do plano gratuito: https://comtrade.un.org/en/subscriptions
- GDELT — portal oficial: https://www.gdeltproject.org/
- U.S. Census — guia oficial da API e chave gratuita: https://www.census.gov/data/developers/guidance/api-user-guide.html
- BLS — API v1 pública e API v2 com registro: https://www.bls.gov/developers/

## Guardrails obrigatórios

1. Nenhum dado de comércio exterior, inflação, população, notícia ou renda pode ser apresentado como volume de busca, demanda por produto ou vendas.
2. Cada observação deve carregar fonte, URL, país/geografia, período de referência, data de coleta, unidade e metodologia.
3. Ausência de valor permanece nula; nunca preencher com zero ou interpolar silenciosamente.
4. Indicadores com periodicidade mensal/anual não recebem selo AO VIVO.
5. Consultas devem ser pequenas, cacheadas, paginadas e respeitar limites, termos e atribuição de cada provedor.
6. Uma fonte falhar não bloqueia outras. Falha, rate limit, indisponibilidade e dados parciais devem ser registrados por fonte.
7. Chaves gratuitas ficam somente no servidor, nunca no navegador, logs, Git ou chat.
8. Não ativar automaticamente credenciais, OAuth, cobrança, publicação ou qualquer ação externa.

## Ordem recomendada de implementação

- **Grupo A — Brasil sem chave:** IBGE SIDRA e BCB SGS. Prioridade máxima para o mercado brasileiro.
- **Grupo B — Europa e comparabilidade:** Eurostat e OECD SDMX.
- **Grupo C — comércio por produto:** UN Comtrade (depende de chave e limites do plano gratuito).
- **Grupo D — sinais editoriais:** GDELT, como contexto de notícias e não proxy de vendas.
- **Grupo E — EUA:** Census e BLS.

## Próximos critérios de aceite

- Parsers puros com fixtures documentadas e testes de respostas vazias, malformadas, agregados, unidades e datas.
- Coleta com orçamento de chamadas, backoff para 429/5xx, timeout e isolamento de falhas.
- Idempotência por chave natural e deduplicação entre fontes sem apagar a proveniência original.
- Testes de que nenhuma fonte vira conectada sem coleta bem-sucedida e linhas válidas persistidas.
- Integração ao orquestrador e cadastro operacional só depois de validar o contrato atual de persistência e a cadência de execução.

## Trabalho técnico iniciado nesta rodada

- Catálogo universal ampliado com oito fontes.
- Parsers puros criados para IBGE SIDRA e BCB SGS em `src/services/radar/open-data-parsers.ts`.
- Testes offline para parser e regras de catálogo criados; aguardam CI.
- **Não conectado ao worker, não executa chamadas HTTP, não grava no Supabase e não altera o estado operacional das fontes.** Esta separação é intencional até validar o contrato do orquestrador e a migration de registro.


## Implementação efetiva do primeiro par de coletores

Em 07/12/2026, IBGE SIDRA e BCB SGS avançaram de catálogo para **coletores implementados em código**:

- IBGE SIDRA: IPCA mensal nacional, tabela 1737/variável 63, últimos 12 períodos.
- BCB SGS: séries oficiais 1 (dólar venda), 432 (meta Selic) e 11 (Selic efetiva), janela limitada aos últimos 30 dias.
- Ambos estão conectados ao dispatcher `COLLECTORS`, usam o runner existente, timeout/retry central, etapas curtas, upsert idempotente por `natural_key` e log de coleta.
- Migration de cadastro: `drizzle/migrations/0069_radar_ibge_bcb_collectors.sql`; journal Drizzle atualizado.
- Testes offline cobrem URL, parser, datas, janela, dados vazios, falhas parciais e cursor de execução.

**Estado operacional ainda pendente:** migration não aplicada ao Supabase remoto, primeira coleta real não executada, persistência e freshness não verificadas. Portanto não apresentar os dois provedores como conectados/funcionando até evidência de execução bem-sucedida.

