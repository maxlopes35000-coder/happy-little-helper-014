# prompt-307 — Fase 1: mapa atual do ciclo comercial (03/12/2026)

Auditoria só de leitura do código; nenhum dado ou tabela alterado.

| Área pedida | O que existe no código | Situação |
| --- | --- | --- |
| Seção Ofertas | `/ofertas` (antes só Trip Angle embutida) | Reorganizada na Fase 2 |
| Visão Geral | Abas Ninja Produtora, Sazonalidade e Minhas ofertas estavam no menu da Visão Geral | Movidas para Ofertas (mesmas rotas) |
| Ninja Produtora | `/ninja-produtora`: catálogo híbrido (520 modelos + Radar OBSERVADO + ideias), TOP 5, 16 ganchos, 5 etapas (oferta, entregável, criativos, página) | Funciona; lia o Radar e ignorava falha de leitura (corrigido na Fase 3) |
| Sazonalidade | `/sazonalidade` + `seasonal-calendar.ts`, `offer-ideas.ts` | Funciona |
| Minhas Ofertas | `/minhas-ofertas` sobre `offer_plans` (status, versão) | Funciona |
| "Trimp Angel" | No código chama-se **Trip Angle**: site público da equipe parceira em iframe, nada salvo | Preservado em `/ofertas?aba=trip-angle` |
| 40 formatos de imagem | **Não existe no código.** A lista de 40 nomes foi analisada no prompt-302 (proposta de 43 fichas canônicas) e ficou aguardando aprovação | Pendente (Fase 7) |
| 20 formatos adicionais | `src/services/creative-formats-20.ts` (`CREATIVE_FORMATS_20`) | Preservado |
| Geradora de prompts | `creative-offer-engine.ts` + `CreativePromptPanel` (`/inteligencia-criativa`) | Funciona (imagem); vídeo pendente (Fase 8) |
| Geradora de páginas | `sales-page-architect.ts` (8 modelos comerciais) + editor da etapa 5 | Funciona; classificador de 16 tipos pendente (Fase 9) |
| Ganchos/conhecimento | `producer-hooks.ts` (16 ganchos, 12 roteiros de criativo) | Funciona; categorização A–F pendente (Fase 5) |
| Exa AI e fontes | Adaptador Exa no servidor (`EXA_API_KEY` configurada), Radar com coletores próprios | Ativo |
| Radar/Globo | `/radar` | Ativo; no projeto atual há 0 ofertas observadas na tabela `market_radar_offers` |

## Tabela central da oferta
`offer_plans` já é a entidade central (ideia → oferta → kit → criativos → página). Nenhuma tabela nova foi criada.
