# Radar de Mercado — Diagnóstico F0 (por que o globo não mostrava ofertas)

Data: 2026-11-01. Leitura feita no banco real e no código antes de qualquer mudança.

## Causa principal

**Não existia nenhum dado para desenhar.** Todas as tabelas que o globo lia estavam vazias e nada coletava dados de fora:

| Tabela | Linhas antes | Evidência |
|---|---|---|
| market_radar_offers | 0 | `select count(*)` |
| market_radar_observations | 0 | idem |
| market_signals | 0 | idem |
| opportunity_scores | 0 | idem |
| geo_demand_index | 0 | idem |

O motor de hora em hora (`/api/public/cron/global-intelligence`) rodava de verdade — 210 rodadas com sucesso — mas cada uma leu **0 ofertas** (`offers_scanned = 0`). Ele só transforma ofertas que já existem; não busca nada em fonte externa.

## Item por item

| Item | Situação encontrada | Evidência | Correção |
|---|---|---|---|
| a) Tabelas têm linhas? | Não, todas com 0 | contagens acima | Novas tabelas de sinais globais (`radar_signals`, `radar_dates`) alimentadas por coletas reais |
| b) Existe coleta que alimente? | Não. Só o motor que recalcula notas a partir de ofertas cadastradas | 210 rodadas, `offers_scanned = 0` | Coletores de Nager.Date, Banco Mundial e Wikimedia (sem credencial) e YouTube (com chave), agendados de hora em hora |
| c) Existe tabela de países com coordenadas? | Não. Havia ~70 coordenadas fixas no código (`CENTROIDS`) | `src/services/radar-globe.ts` | `radar_countries` com os 250 países ISO 3166-1, nome em português, lat/lng, moedas, idiomas e fusos |
| d) Regra de acesso bloqueava? | Não. Leitura liberada para membros da organização | políticas `*_member_read` | Novas tabelas: leitura para usuário logado (dados públicos de mercado), escrita só pelo servidor |
| e) Filtro ou estado inicial escondia pontos? | Não. Filtros começavam em "Todas" | `MarketGlobe.tsx` | Mantido; agora a tela conta quantos itens os filtros escondem |
| f) O globo lia a fonte certa? | Lia `geo_demand_index` corretamente, mas **ofertas sem sinal nunca viravam ponto** (só entravam depois do motor calcular um índice) | `MarketGlobe.tsx` desenhava só `geo_demand_index` e uma lista fixa vazia (`PUBLIC_MARKET_SNAPSHOT = []`) | Novo globo lê a visão `radar_globe_points` + as ofertas do projeto diretamente |
| g) Cache velho? | Cache de 20 min, sem impacto (não havia dado) | `GLOBE_CACHE_MS` | Mantido; "Coletar agora" limpa o cache na hora |
| h) WebGL detectado errado? | Tentava só `webgl`; sem WebGL mostrava só um aviso, sem mapa | `getContext("webgl")` | Testa `webgl2`, `webgl` e `experimental-webgl`; sem nenhum, mostra mapa plano com os mesmos pontos |
| i) Ofertas sem país ou data? | Não havia ofertas | contagem 0 | Ofertas sem país são contadas e avisadas, nunca posicionadas por palpite |

## Depois da correção (mesmo dia)

- 250 países, 23 fontes catalogadas, 3 conectadas por coleta real.
- 580 sinais (426 de contexto do Banco Mundial, 154 de interesse da Wikimedia) e 449 feriados.
- 80 países com ponto no globo.
- Coletas registradas em `radar_collections` com início, fim, linhas e erro legível (sem segredos).
