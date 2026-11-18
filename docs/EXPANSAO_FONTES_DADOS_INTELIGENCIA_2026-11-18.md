# Expansão de fontes e inteligência de mercado — 18/11/2026

## Objetivo

Aumentar a qualidade da inteligência do NINJA PROMAX sem criar dependência desnecessária de planos pagos, sem coletar dados fora das regras dos provedores e sem confundir atenção com intenção de compra. A meta é cruzar sinais independentes para avaliar oportunidade, concorrência, sazonalidade, público e viabilidade comercial.

## Diagnóstico comprovado nesta branch

- O catálogo de Radar definido em `drizzle/migrations/0022_radar_f1_base.sql` contém **23 fontes**.
- O registro de coletores em `src/services/radar/collectors.ts` possui **7 coletores implementados**: Nager.Date, Banco Mundial, Wikimedia Pageviews, YouTube Data API, Mercado Livre Trends, Google Trends RSS e Google Ads Keyword Planner.
- O código do Radar usa `radar_sources`, `radar_collections`, `radar_signals`, `radar_dates`, `radar_countries` e `radar_globe_points`. A coleta é feita no servidor, com cursor, cota, cooldown, retry, idempotência e origem/proveniência.
- O projeto Supabase independente acessível (`piyqajwbrhewxisgkzgg`) está saudável, mas **não é uma cópia comprovada da produção**. Seu inventário contém 82 tabelas públicas e 42 migrações registradas.
- A consulta de metadados ao Supabase independente confirmou que as tabelas centrais do Radar (`radar_sources`, `radar_collections`, `radar_signals`, `radar_dates`, `radar_countries`, `radar_globe_points`) não estão presentes. O grupo de tabelas encontradas para Radar/mercado limita-se a `market_radar_offers`, `market_radar_observations` e `market_radar_settings`.
- A árvore da branch contém **90 arquivos SQL de migração**. A diferença entre 90 arquivos no repositório e 42 migrações registradas no Supabase independente exige comparação e restauração em staging; não se deve aplicar tudo diretamente no banco ativo.
- O inventário de tabelas e migrações foi somente leitura. Nenhuma linha pessoal, segredo, token, credencial ou conteúdo de cliente foi exportado. Nenhuma migração, coleta, escrita, alteração de schema ou deploy foi executado.

## Fontes existentes — prioridade e qualidade do sinal

| Fonte | Estado no código | Valor para o Radar | Limite que deve aparecer na interface |
|---|---|---|---|
| Google Ads Keyword Planner | Coletor implementado; depende de OAuth, Developer Token e conta | Volume histórico, concorrência e faixa de lance por país/idioma | Métricas do Planejador; não é venda realizada. Cache e limites por cota. |
| Google Trends RSS | Coletor implementado; feed público sem chave | Aceleração de interesse por país | Mistura notícias, esporte e produtos; sinal de atenção, não volume absoluto nem compra. |
| Mercado Livre Trends | Coletor implementado; fonte do catálogo ainda requer validação de acesso/credenciais | Tendências comerciais em marketplaces da América Latina | Cobertura por país/categoria e disponibilidade conforme API. |
| YouTube Data API | Coletor implementado; requer API key e cota | Atenção em vídeo, temas, títulos e canais populares | Popularidade não equivale a intenção de compra; respeitar cota e termos. |
| Wikimedia Pageviews | Coletor implementado; público | Interesse por assunto e país | Proxy de atenção, com lacunas de países/volume por privacidade. |
| Banco Mundial | Coletor implementado; público | Poder de compra e contexto macroeconômico | Indicador contextual, geralmente anual/defasado; nunca classificar como demanda de produto. |
| Nager.Date | Coletor implementado; público | Feriados e sazonalidade | Datas nacionais; eventos regionais/comerciais podem exigir outra fonte. |

## Catálogo de 23 fontes já previsto no produto

1. Nager.Date — feriados por país.
2. Banco Mundial — contexto econômico e conectividade.
3. Wikimedia — interesse por assunto.
4. YouTube Data API — vídeos populares.
5. Mercado Livre — mais vendidos.
6. Mercado Livre — tendências de busca.
7. Google Merchant Center — produtos mais vendidos.
8. Google Search Console — buscas que levam aos sites próprios.
9. Google Ads Keyword Planner — volume, concorrência e lances.
10. Meta Ad Library API — cobertura restrita por tipo de anúncio e região.
11. Google Ads Transparency Center via BigQuery — cobertura regional e acesso a BigQuery.
12. Minhas vendas — dados first-party do próprio checkout.
13. Google Trends API alpha — depende de aprovação no programa de acesso antecipado.
14. AliExpress Afiliados — depende de aprovação/conta.
15. Amazon Associados — depende de aprovação e regras do programa.
16. Shopee Afiliados — depende de aprovação e regras do programa.
17. TikTok Creative Center — modo assistido; não presumir API comercial aberta.
18. Meta Ad Library site — modo assistido para pesquisa manual.
19. Google Ads Transparency Center site — modo assistido.
20. Amazon Mais Vendidos — fonte assistida, respeitando termos.
21. Mercado Livre Tendências site — modo assistido.
22. Hotmart Mercado — marketplace e regras de acesso do provedor.
23. ClickBank Marketplace — marketplace e regras de acesso do provedor.

## Expansões recomendadas — sem prometer integração antes de testar

### Prioridade A — alto valor, custo baixo ou acesso público

- **GDELT 2.1 DOC API**: notícias e eventos por tema/país/idioma. Usar para detectar assuntos emergentes e dores públicas; não usar contagem de notícias como prova de venda.
- **Hacker News API oficial**: sinal de interesse em software, ferramentas, produtividade e assuntos técnicos; útil para ideias de infoprodutos digitais, mas enviesado para público de tecnologia.
- **Google Trends API alpha**: solicitar acesso oficial quando possível; oferece séries temporais e recortes geográficos mais consistentes do que o RSS, mas o acesso é limitado e sujeito a aprovação.
- **Google Autocomplete/Suggest**: usar somente quando a rota/termos de uso permitirem; classificar como descoberta de linguagem/intenção, nunca como volume mensal medido.
- **Wikidata/MediaWiki**: expandir entidades, sinônimos, tópicos e contexto semântico a partir de dados públicos; não contar como demanda de compra.

### Prioridade B — sinal comercial mais forte, com credenciais ou aprovação

- **Mercado Livre Trends e mais vendidos**: prioridade para produtos físicos e América Latina; concluir autenticação e testar cobertura real antes de ativar.
- **Google Ads Keyword Planner**: manter como fonte principal de volume e concorrência de busca quando a conta/API estiver autorizada.
- **Google Merchant Center Best Sellers**: validar elegibilidade, acesso e escopo por país/categoria.
- **Search Console**: conectar sites próprios para observar procura orgânica real que já chega às páginas da Ninja Promax.
- **Amazon Associates/Product Advertising** e **Shopee/AliExpress**: usar apenas com aprovação e dentro das regras de cada programa; não copiar catálogo/revender conteúdo sem direitos.
- **Google Ads Transparency Center** e **Meta Ad Library**: usar API somente no escopo permitido; no Brasil, manter Biblioteca Meta em modo assistido quando a API não fornece anúncios comerciais locais.
- **TikTok Creative Center**: pesquisa assistida com registro de URL, data, país, formato e evidência; não automatizar scraping não autorizado.

### Prioridade C — contexto e descoberta complementar

- **OpenAlex/Crossref**: temas emergentes em pesquisa, saúde, educação e ciência; bons para identificar assuntos, não compra.
- **Common Crawl/Wayback Machine**: histórico público de páginas e mudanças de posicionamento de concorrentes; usar apenas para análise agregada e respeitando condições de acesso/robots.
- **OpenStreetMap/Overpass**: contexto geográfico de negócios físicos e densidade local; não é sinal de vendas online.
- **Hacker News/GitHub public API**: descobrir dores e necessidades de software, automação e desenvolvimento; enviesado para público técnico.

## Como o PROMAX deve combinar os sinais

Não somar fontes heterogêneas como se fossem a mesma unidade. Manter cada observação separada e calcular a nota de oportunidade com critérios explícitos:

1. **Procura** — volume histórico do Keyword Planner e tendência relativa do Google Trends.
2. **Sinal comercial** — rankings/tendências de marketplace e, quando houver, vendas first-party.
3. **Concorrência** — anúncios públicos disponíveis, densidade de ofertas e estimativas marcadas como estimadas.
4. **Atenção e dor** — vídeo, páginas vistas, notícias e comunidades; sempre como proxies, nunca como conversão.
5. **Mercado endereçável** — população online, renda, idioma, moeda e cobertura logística.
6. **Sazonalidade** — feriados, calendário comercial e histórico temporal.
7. **Viabilidade** — custo, comissão, frete, taxas, margem, direitos, devoluções e risco.

Cada sinal precisa carregar: fonte, URL/documento, país, idioma, data/hora da coleta, período observado, unidade, método, confiança, licença/termos, cota, estado da fonte e classificação OBSERVADO/MANUAL/ESTIMADO/HIPÓTESE. A nota deve mostrar critérios ausentes e reduzir confiança quando faltarem fontes independentes.

## Arquitetura de coleta exigida

- Adaptador por fonte com contrato comum; credenciais apenas no servidor.
- Coletas pequenas, agendadas, com cursor, retry com backoff, cooldown, cota diária e circuit breaker.
- Cache e deduplicação por chave natural; preservar observações históricas em vez de sobrescrever a série temporal.
- Normalização por país/idioma/categoria sem misturar unidade absoluta com índice relativo.
- Registro de proveniência e metodologia por observação; links de evidência clicáveis.
- Licença, retenção e restrições de redistribuição documentadas antes de persistir dados em massa.
- Estados honestos: conectada só após autenticação + coleta bem-sucedida; AO VIVO só para eventos realmente em tempo real.
- Sem scraping de áreas autenticadas, bypass, rotação para contornar limites, captura de dados pessoais ou reutilização de catálogos sem permissão.

## Bloqueios e próximo passo

1. Recuperar e exportar o backend Lovable Cloud autoritativo, que permanece pausado/inacessível.
2. Comparar a exportação da origem com o Supabase independente e os 90 arquivos SQL da branch.
3. Restaurar em staging isolado e validar schema, RLS, funções, Auth, Storage e dados.
4. Só depois restaurar o núcleo Radar (países, fontes, coletas, sinais, datas e view do globo) e testar os 7 coletores existentes com respostas controladas e depois chamadas reais dentro das cotas.
5. Ativar fontes adicionais uma a uma, com credenciais do próprio usuário e teste de proveniência; priorizar as fontes gratuitas/oficiais antes de qualquer provedor pago.

**Decisão:** a expansão de fontes fica documentada e priorizada, mas nenhuma integração nova será marcada como conectada nem nenhuma migração será aplicada ao Supabase ativo até existir backup verificável e staging. O objetivo é aumentar a qualidade dos dados, não a quantidade de APIs no painel.
