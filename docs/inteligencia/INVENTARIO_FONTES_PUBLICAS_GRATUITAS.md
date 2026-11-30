# NINJA PROMAX — novas fontes públicas gratuitas (triagem técnica)

Data: 30/11/2026
Status: inventário pesquisado; nenhum provedor novo está conectado ou coletando nesta entrega.

## Objetivo
Expandir a cobertura Brasil + internacional usando fontes públicas oficiais, sem criar dependência de assinaturas. A inclusão no inventário não significa que a fonte mede procura por um produto específico: cada fonte deve permanecer na sua família semântica.

## Candidatas prioritárias

| Fonte | Família correta | Acesso conhecido | Uso possível | Limite / cuidado |
|---|---|---|---|---|
| IBGE SIDRA API | contexto_macro / mercado | API pública; sem chave para consultas usuais | população, renda, consumo e atividade econômica brasileira | séries têm periodicidade e defasagem; não representam buscas nem vendas online |
| IBGE Serviço de Dados / Localidades | geografia | API pública | municípios, estados, regiões e metadados territoriais | dados geográficos não são sinais de demanda |
| Banco Central SGS / Olinda | contexto_macro / financeiro | APIs públicas do BCB | inflação, câmbio, juros e séries econômicas para contexto de preço e margem | não usar como popularidade de produto; respeitar unidades e limites |
| dados.gov.br (API do catálogo) | descoberta_de_dados | API pública do catálogo | localizar datasets oficiais por tema, órgão e palavras-chave | catálogo não é o dado final; validar cada dataset |
| Banco Mundial | contexto_macro | API pública | renda, população, internet e indicadores comparáveis | baixa frequência e atraso; não usar como tendência diária |
| Eurostat | contexto_macro / comércio | APIs e dados abertos | estatísticas de comércio, população, consumo e empresas na UE | cobertura UE; validar metadados, unidades e revisões |
| OECD Data / SDMX | contexto_macro | dados e APIs públicas | comparações econômicas e indicadores de comércio/consumo | séries não equivalem a intenção de compra |
| U.S. Census Bureau API | contexto_macro / comércio | API pública; algumas consultas pedem chave gratuita | população, varejo e comércio dos EUA | cobertura EUA; periodicidade oficial |
| UN Comtrade | comércio_internacional | API pública com limites e modalidades de acesso | fluxos de importação/exportação por código HS e país | não equivale a vendas no varejo nem demanda online |

## Fontes e documentação oficial
- IBGE Serviço de Dados: https://servicodados.ibge.gov.br/api/docs/
- IBGE SIDRA: https://apisidra.ibge.gov.br/
- Catálogo nacional de APIs governamentais: https://www.gov.br/conecta/catalogo/catalogo_api
- API do Portal Brasileiro de Dados Abertos: https://dados.gov.br/swagger-ui/index.html
- Banco Central: https://www.bcb.gov.br/
- Banco Central SGS: https://www3.bcb.gov.br/sgspub/
- Banco Mundial API: https://datahelpdesk.worldbank.org/knowledgebase/articles/889392
- Eurostat API: https://ec.europa.eu/eurostat/web/user-guides/data-browser/api-data-access/api-introduction
- OECD SDMX: https://sdmx.oecd.org/public/swagger/index.html
- U.S. Census API: https://www.census.gov/data/developers/guidance/api-user-guide.html
- UN Comtrade API: https://comtradeapi.un.org/

## Regras antes de implementar qualquer coletor
1. Verificar documentação oficial, endpoint, autenticação, licença, atribuição, limites, CORS e política de uso comercial.
2. Preferir chamadas server-side com timeout, cache, retry limitado e backoff.
3. Registrar source_id, URL, método, collected_at, período de referência, unidade, país/região, metodologia, confiança e frescor.
4. Preservar a data de referência original: collected_at não pode ser confundido com a data do dado.
5. Não transformar ausência de linhas, null, estimativa ou série atrasada em zero.
6. Não misturar contexto macro, comércio exterior, buscas, atenção, anúncios, ofertas e vendas próprias.
7. Só promover para fallback pronto depois de coleta real, amostra válida, teste de frescor e confirmação de licença/limites.
8. Não criar migração remota, secrets, OAuth ou cron ativo nesta etapa.

## Ordem recomendada de implementação
**Lote A — Brasil, sem chave:** IBGE Localidades + SIDRA (começar com 2–3 indicadores documentados) e BCB SGS (câmbio/IPCA/Selic apenas como contexto de preço/margem).
**Lote B — Descoberta:** catálogo dados.gov.br, para indexar datasets candidatos sem coletar indiscriminadamente milhares de arquivos.
**Lote C — Internacional:** Eurostat, OECD e Census, cada um em seu adaptador e com cobertura geográfica explícita.
**Lote D — Comércio físico internacional:** UN Comtrade, somente para contexto de importação/exportação, nunca como ranking de produtos vendidos.

## Custo e validação
- Prioridade: acesso público e gratuito, sem assinatura.
- Uma chave gratuita só será solicitada quando a documentação oficial exigir e o benefício justificar; nenhum segredo será colocado no repositório.
- O GitHub Actions está atualmente bloqueado por faturamento/limite de gastos reportado pelo próprio GitHub. Alterações nesta fase não podem ser declaradas testadas enquanto a execução não for possível.
- Nenhuma fonte será rotulada como ativa antes de uma coleta real validada.
## Progresso de implementação — 30/11/2026

**Lote A iniciado no código (ainda não operacional):**
- Criado `src/services/radar/public-data-adapters.ts` com parsers puros e builders validados para IBGE SIDRA, IBGE Localidades e Banco Central SGS.
- Criados testes unitários em `src/services/radar/public-data-adapters.test.ts` cobrindo payloads válidos/malformados, datas, valores decimais e URLs.
- IBGE SIDRA, IBGE Localidades e BCB SGS registrados no catálogo universal e na matriz de famílias de fallback.
- Os registros deixam explícito que o coletor/persistência ainda estão pendentes; não são marcados como ativos ou fallback pronto.

**Próximas etapas obrigatórias antes de ativar:** ligar os adaptadores ao orquestrador `COLLECTORS`, implementar persistência/telemetria compatível com o esquema existente, criar testes de integração com respostas gravadas, confirmar licenças e limites e observar primeira coleta real. Não aplicar migrações remotas nem ativar cron nesta etapa.

**Validação:** os testes foram escritos, mas não executados porque o GitHub Actions está bloqueado pelo limite/faturamento reportado pelo GitHub. Nenhum resultado verde é alegado.

### Endurecimento de qualidade — BCB SGS (30/11/2026)
- O parser agora rejeita datas impossíveis de calendário (por exemplo, 31/02/2026), além de rejeitar formatos inválidos.
- O período de referência continua separado de `collected_at`; nenhum dado ausente é convertido em zero.
- Foi adicionado teste para datas válidas e impossíveis. Execução ainda pendente em runner; não declarar teste aprovado até execução real.


## Coletores públicos adicionados — IBGE e Banco Central (30/11/2026)

### IBGE SIDRA — população municipal
- Coletor: `ibge_sidra_populacao`.
- Endpoint oficial: API de Agregados SIDRA, tabela 6579, variável 9324, nível municipal N6, todos os municípios, último período publicado.
- Sem chave, sem cadastro e sem custo de API.
- Os valores entram como `ESTIMADO`, unidade pessoas, com município, código territorial, ano de referência, horário de coleta e URL de origem.
- É estimativa populacional (não contagem censitária) e não é interpretada como procura, venda ou intenção de compra.
- Cadência proposta: semanal.

### Banco Central — SGS macroeconômico
- Coletor: `bcb_sgs_contexto`.
- Séries oficiais: SGS 1 (dólar comercial venda diário), 433 (IPCA mensal) e 4447 (IPCA de bens comercializáveis mensal).
- Sem chave, sem cadastro e sem custo de API.
- Cada observação mantém a data de referência original e o instante de coleta, com unidade e metodologia identificadas.
- São indicadores macroeconômicos nacionais, não sinais de demanda ou vendas.
- Cadência proposta: diária; cada execução agendada processa uma série por etapa para respeitar a API.

### Estado de implementação
- Adaptadores, coletores, registro de provedores, guias de conexão e migration de catálogo foram adicionados à branch deste PR.
- A migration apenas cadastra as fontes como prontas para coleta; não foi aplicada em banco remoto.
- Testes novos foram escritos, mas ainda precisam ser executados em runner. Não declarar suíte verde antes da execução real.
