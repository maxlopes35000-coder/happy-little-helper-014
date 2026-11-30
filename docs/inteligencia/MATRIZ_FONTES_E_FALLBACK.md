# NINJA PROMAX — matriz de fontes e fallback multi-fonte

Data: 30/11/2026

## Objetivo

Evitar que a falha de um provedor interrompa toda a leitura de mercado. O Radar deve separar:
- fallback pronto: coletor com execução real, linhas observadas e atualização dentro da cadência;
- alternativa conectável: fonte identificada, mas ainda sem credencial, autorização ou correção;
- coletor pendente: API conhecida, mas integração ainda não implementada;
- bloqueio externo: aprovação, contrato ou permissão do provedor ainda necessária.

A seleção de alternativas é por família de sinal. Fontes de famílias diferentes são complementares, nunca equivalentes a vendas, faturamento ou margem.

## Fontes já verificadas no catálogo do Radar

- Google Trends RSS — tendência de buscas em alta; feed público, sem chave.
- Google Ads Keyword Planner — estimativas oficiais de palavras-chave; exige acesso Google Ads/API.
- YouTube Data API — atenção em vídeos; exige chave e respeita cota.
- Wikimedia Pageviews — atenção por leitura; atraso e limites próprios.
- Banco Mundial — contexto macroeconômico, não demanda por produto.
- Nager.Date — calendário de feriados/sazonalidade.

A existência no catálogo não significa que cada integração esteja ativa. O estado operacional depende de coleta real, dados válidos e frescor.

## Fontes adicionais catalogadas

| Fonte | Família | Acesso / condição | Situação no código |
|---|---|---|---|
| GDELT DOC 2.0 | Notícias/atenção | API pública sem chave; uso comercial permitido com atribuição e link ao projeto | Catalogada; coletor pendente |
| Reddit Data API | Notícias/atenção | OAuth; uso comercial em produto monetizado exige permissão/contrato do Reddit | Bloqueada até aprovação; sem coletor |
| eBay Browse API | Ofertas de marketplace | Conta de desenvolvedor e chaves; respeitar limites e licença do eBay | Catalogada; coletor pendente |

Referências oficiais:
- GDELT: https://www.gdeltproject.org/about.html e https://www.gdeltproject.org/data.html
- Reddit Developer Platform: https://support.reddithelp.com/hc/en-us/articles/14945211791892-Developer-Platform-Accessing-Reddit-Data
- eBay Browse API: https://developer.ebay.com/api-docs/buy/browse/overview.html

## Famílias de fallback

- Busca: Google Trends RSS, Google Trends API (alpha), Google Ads Keyword Planner e Search Console.
- Atenção em vídeo: YouTube, TikTok Creative Center e vidIQ (quando aplicável, modo assistido).
- Ofertas de marketplace: Mercado Livre, Amazon Associados, Shopee Afiliados, eBay Browse e Hotmart (limites específicos).
- Visibilidade competitiva: Semrush, Ahrefs, Similarweb e OpenSEO.
- Notícias/atenção: GDELT, Reddit (após autorização) e Wikimedia.
- Contexto macro/sazonal: Banco Mundial e Nager.Date.

## Regra de confiabilidade

1. Uma fonte só é considerada pronta com coleta bem-sucedida, linhas observadas e dados frescos.
2. Uma falha não autoriza preencher dados ausentes com outra métrica sem rotular a diferença.
3. Provedores do mesmo grupo empresarial não contam como evidências independentes entre si.
4. Busca, notícias, visualizações, anúncios ativos, preços anunciados e vendas próprias são dimensões distintas.
5. Cotas, erros, atraso, licença, autorização e custo são registrados por provedor.
6. Nenhuma chave deve ser colocada no GitHub ou enviada no chat; usar apenas o cofre/variáveis seguras do ambiente, após aprovação do dono.

## Entrega desta rodada

- Catálogo universal ampliado com GDELT, Reddit e eBay.
- Plano puro de fallback que separa alternativas prontas, conectáveis, pendentes de coletor e bloqueadas.
- Testes para classificação e seleção de alternativas.
- Correção de auditoria: coleta bem-sucedida com zero linhas não pode ser convertida artificialmente em uma linha observada.

## Limite atual

Esta entrega prepara o catálogo e o plano de roteamento; não executa ainda failover de rede automático nem implementa os três novos coletores. A execução automática será liberada fonte por fonte, após validar API, licença, esquema, deduplicação, cota e testes com respostas gravadas.
